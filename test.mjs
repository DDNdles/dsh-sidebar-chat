import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const clientCode = fs.readFileSync(new URL('./client.js', import.meta.url), 'utf8');
let loadedModule = null;

const fakeReact = {
  Fragment: Symbol('Fragment'),
  createElement(type, props, ...children) {
    return { type, props: props ?? {}, children };
  },
};

const sandbox = {
  URL,
  URLSearchParams,
  Promise,
  Set,
  Symbol,
  Error,
  encodeURIComponent,
  decodeURIComponent,
  JSON,
  window: {
    __ModuleLoader__: {
      load(def) {
        loadedModule = def;
      },
    },
  },
  globalThis: {},
};
sandbox.globalThis = sandbox;

vm.runInNewContext(clientCode, sandbox);
assert.ok(loadedModule, 'client.js should register via window.__ModuleLoader__.load');
assert.equal(loadedModule.id, 'dsh-sidebar-chat');

const mod = loadedModule.factory((id) => {
  if (id === 'react') return fakeReact;
  throw new Error(`unexpected require(${id})`);
});

// 1. Address build/parse roundtrip (subagent + root session)
const subAddr = mod.buildSidebarChatAddress({
  sessionId: 'dwfa-1234',
  parentSessionId: 'sess-root',
  title: '搜索员·校史沿革',
});
assert.equal(
  subAddr,
  'dsh-resource://sidebarchat/session/dwfa-1234?parent=sess-root&mode=unknown&title=%E6%90%9C%E7%B4%A2%E5%91%98%C2%B7%E6%A0%A1%E5%8F%B2%E6%B2%BF%E9%9D%A9',
);
assert.deepEqual({ ...mod.parseSidebarChatAddress(subAddr) }, {
  sessionId: 'dwfa-1234',
  parentSessionId: 'sess-root',
  mode: 'unknown',
  title: '搜索员·校史沿革',
});

const rootAddr = mod.buildSidebarChatAddress({ sessionId: 'sess-main', title: 'Main' });
assert.deepEqual({ ...mod.parseSidebarChatAddress(rootAddr) }, {
  sessionId: 'sess-main',
  title: 'Main',
});
assert.equal(mod.parseSidebarChatAddress('dsh-resource://subagentchat/session/x?parent=p&mode=one-shot'), undefined);

// 2. Plugin registration & resource provider lifecycle
const cleanups = [];
let provider = null;
let tabDef = null;
const slotRegistrations = [];
const opened = [];
let released = 0;

const registeredLocales = {};
const ctx = {
  effect(fn) {
    const cleanup = fn();
    if (typeof cleanup === 'function') cleanups.push(cleanup);
  },
  locale: {
    register(_ns, dict) {
      Object.assign(registeredLocales, dict);
      return () => {};
    },
    bind() { return (key) => key; },
  },
  resources: {
    register(p) {
      provider = p;
      return () => { provider = null; };
    },
  },
  sidebarRightTabs: {
    register(def) {
      tabDef = def;
      return () => { tabDef = null; };
    },
  },
  sidebarRight: {
    openResource(address, options) {
      opened.push({ address, options });
    },
  },
  slots: {
    inject(_name, fn) { return fn(); },
    register(meta, component) {
      slotRegistrations.push({ meta, component });
      return () => {};
    },
  },
  sessions: {
    list: { getSnapshot: () => ({ byId: {} }) },
    retain(target, options) {
      return {
        target,
        source: options.source,
        release() { released += 1; },
      };
    },
  },
};

mod.apply(ctx);
assert.ok(provider, 'resource provider registered');
assert.equal(provider.protocol, 'sidebarchat');
assert.ok(tabDef, 'sidebarRightTabs registered');
assert.equal(tabDef.kind, 'dshSidebarChat');
assert.equal(tabDef.canOpen(subAddr), true);
assert.equal(tabDef.title(subAddr), '搜索员·校史沿革');
assert.equal(slotRegistrations.length, 2);

// 3. Global bridge openSession (+ legacy alias)
assert.ok(sandbox.__DSH_SIDEBAR_CHAT__, 'primary global bridge registered');
assert.equal(sandbox.__DSH_READONLY_CHAT__, sandbox.__DSH_SIDEBAR_CHAT__, 'legacy global bridge alias matches');
sandbox.__DSH_SIDEBAR_CHAT__.openSession({
  sessionId: 'dwfa-99',
  parentSessionId: 'sess-1',
  title: '审计员',
});
assert.equal(opened.length, 1);
assert.equal(opened[0].options.kind, 'dshSidebarChat');
assert.equal(opened[0].options.preferNewPane, false);

// 4. Resource stream retains & releases on abort
const ac = new AbortController();
const iter = provider.open(subAddr, { signal: ac.signal });
const first = await iter.next();
assert.equal(first.done, false);
assert.equal(first.value.ok, true);
assert.deepEqual({ ...first.value.value.reference.target }, {
  parentSessionId: 'sess-root',
  childSessionId: 'dwfa-1234',
  mode: 'unknown',
});
ac.abort();
const end = await iter.next();
assert.equal(end.done, true);
assert.equal(released, 1);

for (const fn of cleanups) fn();
assert.equal(sandbox.__DSH_SIDEBAR_CHAT__, undefined);
assert.equal(sandbox.__DSH_READONLY_CHAT__, undefined);

// 5. Official plugin manifest, icon, locale, and detail assets
const pkg = JSON.parse(fs.readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
assert.equal(pkg.name, 'dsh-sidebar-chat');
assert.equal(pkg.version, '0.1.1');
assert.equal(pkg.icon, './icon.svg');
assert.equal(pkg.exports['./icon'], './icon.svg');
assert.equal(pkg.exports['./locale/*.json'], './locale/*.json');
assert.ok(fs.existsSync(new URL('./icon.svg', import.meta.url)), 'icon.svg exists');
const iconSvg = fs.readFileSync(new URL('./icon.svg', import.meta.url), 'utf8');
assert.ok(iconSvg.includes('viewBox="0 0 64 64"'), 'icon.svg follows crisp 64x64 minimalist style');

const ALL_LOCALES = ['zh', 'en', 'ja', 'de', 'es', 'fr', 'pt', 'ru'];
assert.deepEqual(Object.keys(registeredLocales).sort(), [...ALL_LOCALES].sort(), 'all 8 runtime locales registered');
for (const loc of ALL_LOCALES) {
  assert.ok(registeredLocales[loc]['tab.fallback'], `${loc} runtime tab.fallback`);
  assert.ok(registeredLocales[loc]['state.loading'], `${loc} runtime state.loading`);
  assert.ok(registeredLocales[loc]['state.error'], `${loc} runtime state.error`);
  const dict = JSON.parse(fs.readFileSync(new URL(`./locale/${loc}.json`, import.meta.url), 'utf8'));
  assert.ok(dict.meta?.title, `${loc} meta.title present`);
  assert.ok(dict.meta?.description, `${loc} meta.description present`);
  assert.ok(dict.meta?.detail, `${loc} meta.detail present`);
  assert.ok(fs.existsSync(new URL(`./${dict.meta.detail}`, import.meta.url)), `${loc} detail doc exists`);
}
assert.ok(fs.existsSync(new URL('./docs/preview.zh.svg', import.meta.url)), 'preview.zh.svg exists');
assert.ok(fs.existsSync(new URL('./docs/preview.svg', import.meta.url)), 'preview.svg exists');

console.log('dsh-sidebar-chat: all tests passed');
