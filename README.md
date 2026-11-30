---
description: "Read-only native conversation viewer tab in the right sidebar for DeepSeek Harness."
kind: "package-bundle"
---

# dsh-readonly-chat

English | [中文](README.zh.md)

## Summary

`dsh-readonly-chat` is a focused DeepSeek Harness (`dsh`) plugin (`>=0.2.2-rc.1 <0.3.0`) that opens any conversation or subagent session in a right-sidebar tab using DSH's native main-chat renderer — identical to the primary conversation surface, without the bottom composer box.

## Install

Pack a tarball and install it into your DSH profile:

```sh
npm pack --pack-destination ~/.dsh/plugin-cache
dsh plugin --profile web add ~/.dsh/plugin-cache/dsh-readonly-chat-0.1.0.tgz
```

For DeepSeek Harness Desktop, install via **Plugins → Install from file** or the Desktop-bundled CLI:

```powershell
& "$env:LOCALAPPDATA\Programs\DeepSeek Harness\resources\runtime\cli\bin\dsh.cmd" plugin --profile desktop add "$env:USERPROFILE\.dsh\plugin-cache\dsh-readonly-chat-0.1.0.tgz"
```

## Protocol & Cross-Plugin Integration

Any plugin (such as [`dsh-workflow`](https://github.com/DDNdles/dsh-workflow)) can open a read-only conversation tab without a hard boot dependency:

1. **Resource URI via `ctx.sidebarRight.openResource`**:
   ```ts
   const address = `dsh-resource://readonlychat/session/${encodeURIComponent(sessionId)}?parent=${encodeURIComponent(parentSessionId)}&mode=unknown&title=${encodeURIComponent(label)}`;
   ctx.sidebarRight.openResource(address, { kind: 'dshReadonlyChat', preferNewPane: false });
   ```
2. **Global bridge helper**:
   ```ts
   globalThis.__DSH_READONLY_CHAT__?.openSession({
     sessionId,
     parentSessionId,
     title: label,
     mode: 'unknown',
     preferNewPane: false,
   });
   ```

## Test

```sh
npm test
```
