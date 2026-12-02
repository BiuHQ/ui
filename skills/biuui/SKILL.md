---
name: biuui
description: Build slop-free, zero-Tailwind React 19 interfaces with BIU UI (48 MIT primitives + 6 starter blocks on Base UI 1.9, deterministic 4-layer CSS, Light/Dark appearance, DESIGN.md & AGENTS.md, and @biudev/mcp).
---

# BIU UI Agent Skill

Use this skill whenever building or refactoring React 19 / Next.js / Vite interfaces with **BIU UI**.

## Core Invariants
- **Zero Tailwind runtime**: Every component ships self-contained 4-layer CSS (`@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme`). Never fight BIU UI geometry with chains of Tailwind utility classes.
- **Root tokens & appearance**: Mount `<BiuTokens />` (and `<BiuAppearance dark={isDark} />` for Dark mode) once near your application root. For SSR zero-FOUC dark mode, set `data-appearance="dark"` on `<html>`.
- **Exact prop verification**: Always consult `https://ui.biu.dev/docs/components/<slug>/llms.txt` or `@biudev/mcp` (`get_component_docs`) instead of guessing Radix/shadcn prop names (for example, BIU `Button` uses `variant="primary" | "secondary" | "ghost" | "destructive"`).

## Installation (MIT Open Source)

### 1. shadcn Registry (Recommended for editable TSX source)
Add to `components.json`:
```json
{
  "registries": {
    "@biudev": "https://ui.biu.dev/r/0.1.0/{name}.json"
  }
}
```
Install primitives or starter blocks:
```bash
pnpm dlx shadcn add @biudev/button @biudev/dialog @biudev/chat-composer
pnpm dlx shadcn add @biudev/app-shell-flat @biudev/auth-screen
```

### 2. BIU CLI (`biu` / `@biudev/cli`)
```bash
npx @biudev/cli init
npx @biudev/cli add button sidebar thinking-state --install
```

### 3. npm (`@biudev/ui`, 48 MIT primitives)
```bash
pnpm add @biudev/ui @base-ui/react
```

## Machine-Readable Specs & Themes
- Visual specification & anti-slop rules: `https://ui.biu.dev/DESIGN.md`
- Operating guide & complete MIT catalog: `https://ui.biu.dev/AGENTS.md`
- Full API index: `https://ui.biu.dev/llms.txt` & `https://ui.biu.dev/llms-full.txt`
- Multi-theme packs (`<BiuTheme />` + 5-file `DESIGN.md` bundles): `https://ui.biu.dev/designs`
- MCP server setup: `https://ui.biu.dev/mcp` (`claude mcp add biuui -- npx -y @biudev/mcp`)

## Strict Guardrails
- Never import BIU UI Pro slugs (`ai-chat-screen`, `agent-inbox-workspace`, `run-inspector`, `ai-evals-screen`, `knowledge-base-screen`, `crm-pipeline-screen`, `kanban-board`, `tool-call-card`, `approval-card`, `decision-card`, `agent-fleet`, `agent-graph`, `diff-card`, `agent-handoff`, `agent-lanes`, `agent-ledger`, `context-window`, `stat-card`, `area-chart`, `bar-chart`, `usage-meter`, etc.) from `@biudev/ui` or `@biudev/*`. Compose from the 48 MIT primitives when no `@biudev-pro` license is configured.
- Pass `headingAs="h2"` when embedding full-page blocks (such as `AuthScreen`) inside pages that already render an `<h1>`.
- Always provide `label` on `IconButton` and preserve `--biu-shadow-focus-ring` keyboard focus states.
