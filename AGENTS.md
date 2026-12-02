# AGENTS.md — Operating Guide for AI Coding Agents Using BIU UI

> Instructions for Claude Code, Cursor, Codex, Windsurf, v0, and automated coding agents building React 19 interfaces with **BIU UI**.
>
> Companion Visual Spec: `DESIGN.md` (https://ui.biu.dev/DESIGN.md)
> Machine Catalog Index: https://ui.biu.dev/llms.txt
> Full API & Props Reference: https://ui.biu.dev/llms-full.txt
> Per-Component Markdown Docs: `https://ui.biu.dev/docs/components/<slug>/llms.txt`

---

## 1. Stack & Architectural Invariants

- **React 19** (`react@^19.2.0`) with native `<style href="..." precedence="default">` hoisting.
- **Base UI 1.9** (`@base-ui/react@1.9.0`) for accessible overlays, popovers, dialogs, menus, tabs, and keyboard navigation.
- **Zero Tailwind runtime**: Components ship self-contained 4-layer CSS (`@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme`). They work in plain CSS, CSS Modules, Next.js App Router, Vite, or alongside existing Tailwind projects without collisions.
- **Appearances**: Light (default) and Dark (`html[data-appearance="dark"]` via `<BiuAppearance dark />`).

---

## 2. How to Install Open-Source Components (MIT)

Use the **public shadcn Registry** for editable single-file source today. The npm and BIU CLI examples below apply after the public packages are published.

### Option A — shadcn CLI (Recommended)
Ensure `components.json` contains:
```json
{
  "registries": {
    "@biudev": "https://ui.biu.dev/r/0.1.0/{name}.json"
  }
}
```
Then install any open-source primitive or starter block:
```bash
pnpm dlx shadcn add @biudev/button @biudev/dialog @biudev/chat-composer
pnpm dlx shadcn add @biudev/auth-screen @biudev/app-shell-flat
```

### Option B — BIU CLI (`biu` / `@biudev/cli`)
```bash
npx @biudev/cli init
npx @biudev/cli add button sidebar thinking-state --install
```

### Option C — npm (`@biudev/ui`, 48 MIT primitives)
```bash
pnpm add @biudev/ui
```
```tsx
import { BiuTokens, BiuAppearance, Button, Dialog, ChatComposer } from '@biudev/ui';
```

Mount `BiuTokens` from the package root. The npm package installs `@base-ui/react` as a dependency.
*(Note: Starter blocks `app-shell-flat`, `auth-screen`, `pricing-table-block`, `ai-start-block`, `bento-hero-block`, and `changelog-block` are delivered as editable source via shadcn Registry / CLI rather than the npm barrel export.)*

---

## 3. Open-Source Component & Block Catalog (MIT)

### AI Agent Primitives (5 MIT)
- `chat-composer` (`@base-ui/react`) — Auto-growing prompt bar with attachments, model/approval pickers, voice waveform, and stop button.
- `ai-message` (`@base-ui/react`) — Streaming user/assistant turns with hoverable inline citations, Sources drawer, branches, copy, retry, and feedback.
- `thinking-loader` (React-only) — Compact shimmering reasoning pill with spinner and completion check.
- `thinking-state` (React-only) — Animated pixel-matrix reasoning timeline with live timer and searched source chips.
- `model-picker` (`@base-ui/react`) — Searchable AI model selector grouped by provider with context window, speed profile, and cost tier badges.

### Core UI Primitives (43 MIT)
- **Actions**: `button`, `button-group`, `icon-button` *(all React-only)*
- **Forms & Inputs**:
  - React-only: `input`, `text-area`, `otp-input`, `checkbox`, `switch`, `chip-group`, `calendar`, `file-upload`
  - Base UI 1.9: `tag-input`, `select`, `combobox`, `radio-group`, `slider`, `date-range-picker`, `color-picker`
- **Overlays & Menus** *(all Base UI 1.9)*: `dialog`, `drawer`, `popover`, `hover-card`, `tooltip`, `dropdown-menu`, `context-menu`
- **Navigation**: `tabs` (Base UI), `breadcrumb` (Base UI), `pagination` (React-only), `sidebar` (Base UI), `command-menu` (Base UI)
- **Data Display**: `avatar` (Base UI), `badge` (React-only), `data-table` (Base UI)
- **Feedback & Status**: `toaster` (Base UI), `spinner` (React-only), `progress` (React-only), `skeleton` (React-only), `empty-state` (React-only)
- **Layout & Surfaces**: `accordion` (Base UI), `card` (React-only), `separator` (Base UI), `scroll-area` (Base UI), `resizable` (React-only)
- **Foundations**: `tokens`, `theme-dark`, `theme`

### Starter Workspace & Section Blocks (6 MIT · Registry / CLI Source)
- `app-shell-flat` — Edge-to-edge 3-pane workspace with icon rail, `⌘K` CommandMenu, and multi-tab area.
- `auth-screen` — Split & centered sign-in, sign-up, password reset, and 6-digit OTP verification flow.
- `pricing-table-block` — Composable 3-tier pricing section with Solo/Team one-time toggle and featured ring.
- `ai-start-block` — Zero-state AI workspace canvas with context chips, `ModelPicker`, `ChatComposer`, and starter templates.
- `bento-hero-block` — Composable SaaS marketing hero paired with an interactive 4-tile asymmetric Bento grid.
- `changelog-block` — Filterable versioned release timeline paired with customer builder testimonials.

### BIU UI Pro (Live Previews Only — Do Not Hallucinate Imports)
The following 18 components and 14 blocks are part of **BIU UI Pro** (`@biudev-pro/*`, private authenticated registry):
- Pro components: `message-scroller`, `tool-call-card`, `approval-card`, `decision-card`, `agent-activity`, `agent-fleet`, `agent-graph`, `diff-card`, `agent-handoff`, `agent-lanes`, `agent-ledger`, `context-window`, `stat-card`, `area-chart`, `bar-chart`, `usage-meter`, `filter-menu`, `stepper-form`.
- Pro blocks: `app-shell-inset`, `ai-chat-screen`, `agent-inbox-workspace`, `run-inspector`, `ai-evals-screen`, `knowledge-base-screen`, `data-table-01`, `data-table-02`, `kanban-board`, `crm-pipeline-screen`, `settings-workspace`, `event-calendar-01`, `event-calendar-02`, `event-calendar-03`.
- **Rule**: Never import Pro slugs from `@biudev/ui` or `@biudev/*`. If the user does not have a `@biudev-pro` license configured, compose equivalent screens from the 48 MIT primitives instead.

---

## 4. Mandatory Coding Rules for Agents

1. **Always check exact props before writing code**: Fetch `https://ui.biu.dev/docs/components/<slug>/llms.txt` instead of guessing prop names from shadcn/Radix conventions (for example, BIU UI uses `variant="primary" | "secondary" | "ghost" | "destructive"`, not `"default" | "outline"`).
2. **Mount root tokens once**: Always include `<BiuTokens />` (and `<BiuAppearance dark={isDark} />` when supporting Dark mode) near the application root layout.
3. **Zero Tailwind pollution**: Never wrap BIU UI primitives in long chains of Tailwind classes to fight their built-in geometry or shadows. Override design tokens cleanly in `@layer components.biu-theme` (see `DESIGN.md`).
4. **Prevent duplicate `<h1>` headings**: When embedding full-page blocks (such as `AuthScreen`) inside a page that already renders an `<h1>`, pass `headingAs="h2"`.
5. **Preserve accessibility semantics**: Always provide `label` on `IconButton` (used for `aria-label` and tooltip), associate labels with form inputs (`TextField` / `Select`), and preserve keyboard focus halos (`--biu-shadow-focus-ring`).
6. **Follow `DESIGN.md` anti-slop rules**: Keep surfaces warm-paper Light (`#f8f8f7` / `#ffffff`) or sculpted-charcoal Dark (`#141416` / `#1d1d20`), respect the `28px / 32px / 36px` control height scale, and avoid decorative purple/neon gradients.

---

## 5. Pre-Ship Verification Checklist

Before finishing any UI task built with BIU UI:
- [ ] For copied Registry components built on Base UI, verify `@base-ui/react` (`>= 1.9.0`) is declared in `package.json`.
- [ ] Verify `<BiuTokens />` is mounted and Dark mode toggles cleanly via `html[data-appearance="dark"]` with AA contrast.
- [ ] Verify zero TypeScript errors (`tsc --noEmit`) and clean production build (`next build` / `vite build`).
- [ ] Check desktop (`1440px`), tablet (`768px`), and mobile (`390px`) layouts for horizontal overflow or clipped controls.
