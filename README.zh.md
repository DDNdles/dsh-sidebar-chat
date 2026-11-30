---
description: "在 DeepSeek Harness 右侧栏新标签页中以原生界面只读查看任意会话或子智能体历史。"
kind: "package-bundle"
---

# dsh-readonly-chat（只读会话查看器）

[English](README.md) | 中文

## 概述

`dsh-readonly-chat` 是一款轻量、单一职责的 DeepSeek Harness（`dsh`）插件（`>=0.2.2-rc.1 <0.3.0`）。它可在右侧栏新标签页中以主对话完全一致的原生渲染器打开任意会话或子智能体历史，并自动隐藏底部输入框，专注只读查阅。

## 安装

先打包 `.tgz`，再安装到目标 profile：

```sh
npm pack --pack-destination ~/.dsh/plugin-cache
dsh plugin --profile web add ~/.dsh/plugin-cache/dsh-readonly-chat-0.1.0.tgz
```

Desktop 客户端可通过 **插件 → 从文件安装** 或 Desktop 自带 CLI 安装：

```powershell
& "$env:LOCALAPPDATA\Programs\DeepSeek Harness\resources\runtime\cli\bin\dsh.cmd" plugin --profile desktop add "$env:USERPROFILE\.dsh\plugin-cache\dsh-readonly-chat-0.1.0.tgz"
```

## 协议与跨插件联动

其他插件（例如 [`dsh-workflow`](https://github.com/DDNdles/dsh-workflow)）无需硬依赖即可与之联动：

1. **通过 `ctx.sidebarRight.openResource` 打开资源地址**：
   ```ts
   const address = `dsh-resource://readonlychat/session/${encodeURIComponent(sessionId)}?parent=${encodeURIComponent(parentSessionId)}&mode=unknown&title=${encodeURIComponent(label)}`;
   ctx.sidebarRight.openResource(address, { kind: 'dshReadonlyChat', preferNewPane: false });
   ```
2. **调用全局桥接方法**：
   ```ts
   globalThis.__DSH_READONLY_CHAT__?.openSession({
     sessionId,
     parentSessionId,
     title: label,
     mode: 'unknown',
     preferNewPane: false,
   });
   ```

## 测试

```sh
npm test
```
