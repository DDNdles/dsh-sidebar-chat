![在主会话点击子智能体后，右侧栏以原生只读对话页打开完整消息与工具调用历史，不含底部输入框](preview.zh.svg)

## 功能亮点

- **原生对话渲染**：复用 DeepSeek Harness 主对话视图，完整呈现思考过程、工具调用、代码块与 Markdown 排版。
- **纯净只读体验**：自动隐藏底部输入框，避免误向只读历史或子智能体发送消息。
- **即插即用联动**：支持通过资源协议 `dsh-resource://readonlychat/session/<id>` 或全局桥接 `globalThis.__DSH_READONLY_CHAT__.openSession(...)` 与 `dsh-workflow` 等插件无缝联动。
