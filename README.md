<div align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/hero-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset=".github/assets/hero.svg" />
  <img alt="dsh-readonly-chat" src=".github/assets/hero.svg" width="100%" />
</picture>
<p>
  <a href="LICENSE"><img alt="License MIT" src="https://img.shields.io/badge/license-MIT-3A7BE0?style=flat-square&labelColor=24292F" /></a>
  <a href="package.json"><img alt="DSH 0.2.x" src="https://img.shields.io/badge/dsh-0.2.x-3A7BE0?style=flat-square&labelColor=24292F" /></a>
  <a href="client.js"><img alt="Protocol readonlychat://" src="https://img.shields.io/badge/protocol-readonlychat%3A%2F%2F-3A7BE0?style=flat-square&labelColor=24292F" /></a>
  <a href="package.json"><img alt="Zero Dependencies" src="https://img.shields.io/badge/dependencies-0-3A7BE0?style=flat-square&labelColor=24292F" /></a>
</p>
<p>
  <img alt="DeepSeek Harness" src=".github/assets/logo-dsh.png" width="22" height="22" align="absmiddle" />
  &nbsp;<strong>DeepSeek Harness</strong>
  &nbsp;&nbsp;·&nbsp;&nbsp;
  <img alt="词元工坊" src=".github/assets/logo-tokenworks.png" width="22" height="22" align="absmiddle" />
  &nbsp;<strong>词元工坊（TokenWorks）</strong>
</p>
<p>
  <a href="#设计概览">01 设计概览</a> &nbsp;&nbsp;
  <a href="#安装与使用">02 安装与使用</a> &nbsp;&nbsp;
  <a href="#协议与桥接">03 协议与桥接</a> &nbsp;&nbsp;
  <a href="#与工作流联动">04 与工作流联动</a> &nbsp;&nbsp;
  <a href="#仓库结构">05 仓库结构</a>
</p>
</div>

面向 **DeepSeek Harness (DSH)** 与 **词元工坊（TokenWorks）** 的**轻量级右侧栏原生只读会话查看器插件**。可在右侧栏新标签页中直接复用主对话的原生会话渲染器查看任意会话或子智能体历史，界面排版、思考过程、工具调用与代码块均与主对话完全一致，同时自动隐藏底部输入框，专注只读查阅。

> **单一职责边界**：插件采用 [MIT License](LICENSE)，**零外部依赖、零后端状态、零侵入修改主对话**。既可单独安装供任意插件按协议调用，也是 [`dsh-workflow`](https://github.com/DDNdles/dsh-workflow) 查看子智能体对话轨迹的推荐搭档。

<img alt="01" src=".github/assets/route-01.svg" width="100%" />

## 设计概览

| 对比维度 | 普通转录抽屉 | 主对话页 | `dsh-readonly-chat` |
| --- | --- | --- | --- |
| **渲染引擎** | 简陋文本列表 | DSH 原生对话视图 | **1:1 复用 DSH 原生对话视图** |
| **工具调用 / 思考折叠 / Diff** | 简略或缺失 | 完整支持 | **完整支持** |
| **底部输入框** | 无 | 有（易误操作） | **自动隐藏（纯净只读）** |
| **位置与多标签** | 浮层遮挡 | 切换主视图 | **右侧栏独立 Tab，对照主对话查阅** |

- 注册 `dsh-resource://readonlychat/session/<sessionId>` 资源协议与 `dshReadonlyChat` 右侧栏标签类型。
- 打开标签时自动 `sessions.retain(...)` 保活会话引用，标签关闭或中止时立即 `reference.release()` 释放资源。
- 子智能体会话默认以 `mode=unknown` 向控制器发起保活请求，由服务端按持久化身份自动识别 `continuable` 与 `one-shot`，避免模式不匹配错误。

<img alt="02" src=".github/assets/route-02.svg" width="100%" />

## 安装与使用

### 运行要求

| 依赖 | 要求 | 说明 |
| --- | --- | --- |
| <img alt="DSH" src=".github/assets/logo-dsh.png" width="16" height="16" align="absmiddle" /> DeepSeek Harness / <img alt="词元工坊" src=".github/assets/logo-tokenworks.png" width="16" height="16" align="absmiddle" /> 词元工坊 | `>= 0.2.2-rc.1 < 0.3.0` | 同时兼容 Web 与 Desktop 客户端 |
| 运行时依赖 | 无 | 纯客户端 ESM 模块，开箱即用 |

### 安装插件

可直接从 [Releases](https://github.com/DDNdles/dsh-readonly-chat/releases) 下载最新 `dsh-readonly-chat-0.1.0.tgz`，或从源码打包：

```bash
git clone https://github.com/DDNdles/dsh-readonly-chat.git
cd dsh-readonly-chat
npm test
npm pack --pack-destination ~/.dsh/plugin-cache
```

**方式一：CLI / Web profile 安装**

```bash
dsh plugin --profile web add ~/.dsh/plugin-cache/dsh-readonly-chat-0.1.0.tgz
```

**方式二：Desktop / 词元工坊客户端安装**

在客户端 **设置 → 插件 → 从文件安装** 中选择 `.tgz` 包，或在客户端退出后通过内置 CLI 安装并重启：

```powershell
& "$env:LOCALAPPDATA\Programs\DeepSeek Harness\resources\runtime\cli\bin\dsh.cmd" plugin --profile desktop add "$env:USERPROFILE\.dsh\plugin-cache\dsh-readonly-chat-0.1.0.tgz"
```

<img alt="03" src=".github/assets/route-03.svg" width="100%" />

## 协议与桥接

任何客户端插件都可通过以下两种方式免依赖调用 `dsh-readonly-chat`：

### 方式一：资源 URI（`ctx.sidebarRight.openResource`）

```ts
const address =
  `dsh-resource://readonlychat/session/${encodeURIComponent(sessionId)}` +
  `?parent=${encodeURIComponent(parentSessionId)}&mode=unknown&title=${encodeURIComponent(label)}`;

ctx.sidebarRight.openResource(address, {
  kind: 'dshReadonlyChat',
  preferNewPane: false,
});
```

| 参数 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `<sessionId>` | 是 | — | 目标会话 ID（或子智能体 `childSessionId`） |
| `parent` | 否 | — | 若为子智能体会话，传入父会话 `parentSessionId` |
| `mode` | 否 | `unknown` | 子智能体模式：`unknown`（推荐，自动适配）/ `continuable` / `one-shot` |
| `title` | 否 | 会话标题 | 自定义右侧栏标签页显示标题 |

### 方式二：全局桥接对象（`globalThis.__DSH_READONLY_CHAT__`）

```ts
globalThis.__DSH_READONLY_CHAT__?.openSession({
  sessionId,
  parentSessionId,
  title: label,
  mode: 'unknown',
  preferNewPane: false,
});
```

<img alt="04" src=".github/assets/route-04.svg" width="100%" />

## 与工作流联动

本插件与 [`dsh-workflow`](https://github.com/DDNdles/dsh-workflow) 原生配合：

1. 同时在 DSH 客户端启用 **动态工作流**（`dsh-workflow`）与 **只读会话查看器**（`dsh-readonly-chat`）。
2. 在工作流运行中或完成后，点击聊天卡片、停靠栏或运行详情中的任意子智能体（如 `复核员·权威来源核查`）。
3. 右侧栏即刻以完整原生对话视图打开该子智能体的全部提示、推理与工具调用历史，且无底部输入框干扰。

<img alt="05" src=".github/assets/route-05.svg" width="100%" />

## 仓库结构

```text
dsh-readonly-chat/
├── client.js                 # 客户端核心：readonlychat:// 资源提供者、右侧栏 Tab、原生对话插槽与全局桥接
├── index.js                  # Cordis 宿主入口占位（用于加载器发现并下发 client 出口）
├── cordis.patch.yml          # Cordis bundle 声明
├── icon.svg                  # 官方 36×36 风格蓝绿渐变插件图标
├── locale/                   # 插件管理器中英文标题、简介与详情页映射（zh.json / en.json）
├── docs/                     # 插件详情页文档与矢量预览图（DETAIL.zh.md / DETAIL.md）
├── test.mjs                  # 零依赖 Node 单元测试（URI 编解码、引用保活释放、清单校验）
└── package.json              # DSH bundle 元数据与客户端注入声明
```

运行本地测试：

```bash
npm test
```

---

## 联系方式

- **GitHub**：[@DDNdles](https://github.com/DDNdles)
- **中科大邮箱**：[zzl_stella05@mail.ustc.edu.cn](mailto:zzl_stella05@mail.ustc.edu.cn)
- **英文说明**：另见 [docs/DETAIL.md](docs/DETAIL.md)
