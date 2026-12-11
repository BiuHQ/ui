# @biudev/mcp

[![Version](https://img.shields.io/badge/version-0.1.0-0969DA?style=flat&logo=semver&logoColor=white)](https://ui.biu.dev/mcp)
[![License: MIT](https://img.shields.io/badge/license-MIT-2EA44F?style=flat&logo=opensourceinitiative&logoColor=white)](https://github.com/BiuHQ/ui/blob/main/LICENSE)
[![Node.js >=20](https://img.shields.io/badge/Node.js-%3E%3D20-339933?style=flat&logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![MCP](https://img.shields.io/badge/MCP-stdio-2563EB?style=flat&logo=modelcontextprotocol&logoColor=white)](https://modelcontextprotocol.io)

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
