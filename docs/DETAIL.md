![Clicking a subagent in the main conversation opens its full message and tool-call history in a native read-only right-sidebar tab without a composer](preview.svg)

## Highlights

- **Native chat renderer**: Reuses DeepSeek Harness's main conversation UI for full reasoning, tool calls, diffs, and Markdown formatting.
- **Clean read-only view**: Hides the bottom composer so inspecting subagents or archived sessions stays distraction-free.
- **Cross-plugin bridge**: Other plugins (such as `dsh-workflow`) can open any session via `dsh-resource://readonlychat/session/<id>` or `globalThis.__DSH_READONLY_CHAT__.openSession(...)`.
