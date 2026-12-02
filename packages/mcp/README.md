# @biudev/mcp

Zero-dependency Model Context Protocol (MCP) server for **BIU UI**. Gives Claude Code, Cursor, Codex, and Windsurf direct access to:

- Canonical `DESIGN.md` (Sculpted Tactile Monochrome tokens, anti-slop rules, 4-layer CSS)
- Canonical `AGENTS.md` (48 MIT primitives + 6 starter blocks, Base UI 1.9 rules, verification checklist)
- Exact per-component TypeScript props and usage TSX (`/docs/components/<slug>/llms.txt`)
- All 10 dual-mode BIU Themes & AI Design Systems (`/designs`)
- Verified MIT vs. Pro installation commands (prevents hallucinated Pro imports)

## Quick Setup

### Claude Code
```bash
claude mcp add biuui -- npx -y @biudev/mcp
```

### Cursor (`.cursor/mcp.json`)
```json
{
  "mcpServers": {
    "biuui": {
      "command": "npx",
      "args": ["-y", "@biudev/mcp"]
    }
  }
}
```

### Codex CLI (`~/.codex/config.toml`)
```toml
[mcp_servers.biuui]
command = "npx"
args = ["-y", "@biudev/mcp"]
```

## License

MIT © BiuHQ
