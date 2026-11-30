window.__ModuleLoader__.load({
  id: 'dsh-readonly-chat',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const Fragment = React.Fragment;

    const PLUGIN_ID = 'dsh-readonly-chat';
    const TAB_KIND = 'dshReadonlyChat';
    const RESOURCE_PROTOCOL = 'readonlychat';
    const ADDRESS_PREFIX = 'dsh-resource://readonlychat/session/';
    const CONVERSATION_SLOT = 'dsh-readonly-chat.conversation';
    const NS = 'dsh-readonly-chat';
    const STYLE_TAG_ID = 'dsh-readonly-chat/styles';

    const CSS = [
      '.drc-root{width:100%;min-width:0;height:100%;min-height:0;display:flex;position:relative;}',
      '.drc-root [data-composer-seat]{display:none !important;}',
      '.drc-root [data-conversation-region="composer"]{display:none !important;}',
      '.drc-root [data-conversation-scroll]{padding-bottom:16px;}',
      '.drc-empty{display:flex;align-items:center;justify-content:center;width:100%;height:100%;padding:24px;color:var(--dsw-alias-label-secondary,#888);font-size:13px;text-align:center;}',
    ].join('\n');

    const LOCALES = {
      zh: {
        'tab.fallback': '对话记录',
        'state.loading': '正在加载对话…',
        'state.error': '无法加载该会话',
      },
      en: {
        'tab.fallback': 'Conversation',
        'state.loading': 'Loading conversation…',
        'state.error': 'Unable to load this session',
      },
      ja: {
        'tab.fallback': '会話履歴',
        'state.loading': '会話を読み込み中…',
        'state.error': 'このセッションを読み込めませんでした',
      },
      de: {
        'tab.fallback': 'Unterhaltung',
        'state.loading': 'Unterhaltung wird geladen…',
        'state.error': 'Diese Sitzung konnte nicht geladen werden',
      },
      es: {
        'tab.fallback': 'Conversación',
        'state.loading': 'Cargando conversación…',
        'state.error': 'No se pudo cargar esta sesión',
      },
      fr: {
        'tab.fallback': 'Conversation',
        'state.loading': 'Chargement de la conversation…',
        'state.error': 'Impossible de charger cette session',
      },
      pt: {
        'tab.fallback': 'Conversa',
        'state.loading': 'Carregando conversa…',
        'state.error': 'Não foi possível carregar esta sessão',
      },
      ru: {
        'tab.fallback': 'Диалог',
        'state.loading': 'Загрузка диалога…',
        'state.error': 'Не удалось загрузить эту сессию',
      },
    };

    const VALID_MODES = new Set(['one-shot', 'continuable', 'unknown']);

    function buildReadonlyChatAddress(options) {
      const sessionId = typeof options?.sessionId === 'string' ? options.sessionId.trim() : '';
      if (!sessionId) throw new Error('dsh-readonly-chat: sessionId is required');
      const query = new URLSearchParams();
      if (typeof options.parentSessionId === 'string' && options.parentSessionId.trim()) {
        query.set('parent', options.parentSessionId.trim());
        const mode = VALID_MODES.has(options.mode) ? options.mode : 'unknown';
        query.set('mode', mode);
      }
      if (typeof options.title === 'string' && options.title.trim()) {
        query.set('title', options.title.trim());
      }
      const qs = query.toString();
      return `${ADDRESS_PREFIX}${encodeURIComponent(sessionId)}${qs ? `?${qs}` : ''}`;
    }

    function parseReadonlyChatAddress(value) {
      if (typeof value !== 'string' || !value) return undefined;
      let url;
      try {
        url = new URL(value);
      } catch {
        return undefined;
      }
      if (url.protocol !== 'dsh-resource:' || url.hostname.toLowerCase() !== RESOURCE_PROTOCOL) {
        return undefined;
      }
      const parts = url.pathname.split('/').filter(Boolean);
      if (parts.length !== 2 || parts[0] !== 'session') return undefined;
      let sessionId;
      try {
        sessionId = decodeURIComponent(parts[1]);
      } catch {
        return undefined;
      }
      if (!sessionId) return undefined;
      const parentSessionId = url.searchParams.get('parent') || undefined;
      const rawMode = url.searchParams.get('mode') || 'unknown';
      const mode = VALID_MODES.has(rawMode) ? rawMode : 'unknown';
      const title = url.searchParams.get('title') || undefined;
      return {
        sessionId,
        ...(parentSessionId ? { parentSessionId, mode } : {}),
        ...(title ? { title } : {}),
      };
    }

    function waitForAbort(signal) {
      if (!signal || signal.aborted) return Promise.resolve();
      return new Promise((resolve) => {
        signal.addEventListener('abort', () => resolve(), { once: true });
      });
    }

    function createResourceProvider(sessions) {
      return {
        protocol: RESOURCE_PROTOCOL,
        async *open(resourceAddress, { signal }) {
          const parsed = parseReadonlyChatAddress(resourceAddress);
          if (!parsed) {
            throw new Error(`dsh-readonly-chat: invalid resource address "${resourceAddress}"`);
          }
          if (signal?.aborted) return;
          const target = parsed.parentSessionId
            ? {
                parentSessionId: parsed.parentSessionId,
                childSessionId: parsed.sessionId,
                mode: parsed.mode || 'unknown',
              }
            : parsed.sessionId;
          const reference = sessions.retain(target, {
            source: 'readonlyChat',
            signal,
          });
          try {
            yield {
              ok: true,
              value: {
                parsed,
                reference,
              },
            };
            await waitForAbort(signal);
          } finally {
            reference.release();
          }
        },
      };
    }

    function FixedChatConversationView(props) {
      return h(Fragment, null, props.renderSlot('conversation.session', { view: 'chat' }));
    }

    function ReadonlyConversationPanel(props) {
      const { sessionId, useSession, useConversation, useSessions, renderFactorySlot } = props;
      const session = useSession((value) => value);
      const conversation = useConversation((value) => value);
      const summaryBlank = useSessions((state) => state.byId[sessionId]?.blank);
      const activeCount = conversation?.activeTargets?.size ?? 0;
      const shellPhase =
        activeCount > 0 || (!session?.blank && !session?.awaitingFirstTurn) || session?.running
          ? 'active'
          : session?.promptAttempted
            ? 'engaging'
            : 'blank';
      const settling =
        shellPhase === 'blank' && session?.openState === 'loading' && summaryBlank !== true;
      const hero =
        shellPhase === 'blank' && (session?.openState === 'open' || summaryBlank === true);
      return renderFactorySlot(
        'conversation.content',
        {
          variant: 'embedded',
          phase: settling ? 'settling' : hero ? 'hero' : 'active',
          hero,
        },
        {
          slots: { views: FixedChatConversationView },
        },
      );
    }

    function ReadonlyChatTab(props) {
      const { useResource, useTabInfo, SessionProvider, renderSlot, t } = props;
      const { tab } = useTabInfo();
      const resource = useResource(tab.contentId);
      const value = resource?.value;
      if (resource?.error) {
        const message =
          typeof resource.error === 'string'
            ? resource.error
            : resource.error?.message || t('state.error');
        return h('div', { className: 'drc-root', 'data-readonly-chat': '' },
          h('div', { className: 'drc-empty' }, message));
      }
      return h(
        'div',
        { className: 'drc-root', 'data-readonly-chat': '' },
        value === undefined
          ? h('div', { className: 'drc-empty' }, t('state.loading'))
          : h(
              SessionProvider,
              { session: value.reference },
              renderSlot(CONVERSATION_SLOT, {}),
            ),
      );
    }

    const inject = ['sessions', 'slots', 'locale', 'sidebarRight', 'resources', 'sidebarRightTabs'];

    function apply(ctx) {
      ctx.effect(() => {
        if (typeof document === 'undefined') return undefined;
        let tag = document.querySelector(`style[data-plugin-css=${JSON.stringify(STYLE_TAG_ID)}]`);
        if (tag) return undefined;
        tag = document.createElement('style');
        tag.dataset.plugin = PLUGIN_ID;
        tag.dataset.pluginCss = STYLE_TAG_ID;
        tag.textContent = CSS;
        document.head.appendChild(tag);
        return () => tag.remove();
      }, 'dsh-readonly-chat: styles');

      ctx.effect(() => ctx.locale.register(NS, LOCALES), 'dsh-readonly-chat: locale');
      const t = ctx.locale.bind(NS);

      ctx.effect(
        () => ctx.resources.register(createResourceProvider(ctx.sessions)),
        'dsh-readonly-chat: resource provider',
      );

      ctx.effect(
        () =>
          ctx.sidebarRightTabs.register({
            id: PLUGIN_ID,
            kind: TAB_KIND,
            patterns: [`${ADDRESS_PREFIX}**`],
            priority: 'extension',
            canOpen: (address) => parseReadonlyChatAddress(address) !== undefined,
            title: (address) => {
              const parsed = parseReadonlyChatAddress(address);
              if (!parsed) return t('tab.fallback');
              if (parsed.title) return parsed.title;
              const summary = ctx.sessions?.list?.getSnapshot?.()?.byId?.[parsed.sessionId];
              return (
                summary?.projectionValues?.subagent?.label ||
                summary?.title ||
                parsed.sessionId
              );
            },
          }),
        'dsh-readonly-chat: sidebar tab type',
      );

      ctx.effect(
        () =>
          ctx.slots.inject('sidebar.right.pane.tab', () =>
            ctx.slots.register(
              {
                name: 'sidebar.right.pane.tab',
                key: PLUGIN_ID,
                locale: NS,
                inject: () => ({ t }),
                children: {
                  [CONVERSATION_SLOT]: {
                    kind: 'single',
                    scope: 'session',
                  },
                },
              },
              ReadonlyChatTab,
            ),
          ),
        'dsh-readonly-chat: sidebar tab body',
      );

      ctx.effect(
        () =>
          ctx.slots.inject(CONVERSATION_SLOT, () =>
            ctx.slots.register({ name: CONVERSATION_SLOT }, ReadonlyConversationPanel),
          ),
        'dsh-readonly-chat: embedded conversation panel',
      );

      const api = {
        kind: TAB_KIND,
        protocol: RESOURCE_PROTOCOL,
        buildAddress: buildReadonlyChatAddress,
        parseAddress: parseReadonlyChatAddress,
        openSession(options) {
          const address = buildReadonlyChatAddress(options);
          ctx.sidebarRight.openResource(address, {
            kind: TAB_KIND,
            preferNewPane: options?.preferNewPane === true,
          });
          return address;
        },
      };

      ctx.effect(() => {
        if (typeof globalThis !== 'undefined') {
          globalThis.__DSH_READONLY_CHAT__ = api;
        }
        return () => {
          if (typeof globalThis !== 'undefined' && globalThis.__DSH_READONLY_CHAT__ === api) {
            delete globalThis.__DSH_READONLY_CHAT__;
          }
        };
      }, 'dsh-readonly-chat: bridge');
    }

    return {
      inject,
      apply,
      TAB_KIND,
      RESOURCE_PROTOCOL,
      ADDRESS_PREFIX,
      buildReadonlyChatAddress,
      parseReadonlyChatAddress,
    };
  },
});
