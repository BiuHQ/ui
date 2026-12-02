# BIU UI

Self-contained React 19 UI primitives and starter blocks built on Base UI with zero Tailwind dependency and 4-layer scoped CSS.

- **Docs & Live Previews**: https://ui.biu.dev
- **AI Coding Agent Specs**: [`DESIGN.md`](https://ui.biu.dev/DESIGN.md) · [`AGENTS.md`](https://ui.biu.dev/AGENTS.md) · [`/llms.txt`](https://ui.biu.dev/llms.txt)
- **Open Source Core (MIT)**: **48 UI primitives** (npm + shadcn Registry) & **6 starter blocks** (shadcn Registry / CLI)

## Install via shadcn CLI (Recommended)

Add the `@biudev` registry to your `components.json`:

```json
{
  "registries": {
    "@biudev": "https://ui.biu.dev/r/0.1.0/{name}.json"
  }
}
```

Install UI primitives or starter blocks directly as source:

```bash
npx shadcn@latest add @biudev/button @biudev/sidebar @biudev/chat-composer
npx shadcn@latest add @biudev/auth-screen @biudev/app-shell-flat
```

## Install UI Primitives via npm

Run this command when the package is available on the public npm Registry.

```bash
pnpm add @biudev/ui
```

```tsx
import { BiuTokens, Button, Sidebar } from '@biudev/ui';
```

*(Starter blocks `app-shell-flat`, `auth-screen`, `pricing-table-block`, `ai-start-block`, `bento-hero-block`, `changelog-block` are delivered as editable source via shadcn Registry or `@biudev/cli`.)*

## Install via BIU CLI

Run these commands when the CLI is available on the public npm Registry.

```bash
npx @biudev/cli init
npx @biudev/cli add button sidebar chat-composer
```

## Included UI Primitives (48)

- `scroll-area`
- `radio-group`
- `chip-group`
- `calendar`
- `pagination`
- `dropdown-menu`
- `badge`
- `card`
- `button`
- `input`
- `text-area`
- `tag-input`
- `select`
- `checkbox`
- `switch`
- `tabs`
- `dialog`
- `popover`
- `tooltip`
- `toaster`
- `command-menu`
- `button-group`
- `icon-button`
- `combobox`
- `data-table`
- `avatar`
- `breadcrumb`
- `drawer`
- `context-menu`
- `sidebar`
- `resizable`
- `separator`
- `spinner`
- `skeleton`
- `empty-state`
- `chat-composer`
- `ai-message`
- `thinking-loader`
- `thinking-state`
- `otp-input`
- `hover-card`
- `accordion`
- `slider`
- `date-range-picker`
- `model-picker`
- `progress`
- `file-upload`
- `color-picker`

## Included Starter Blocks (6 · Registry / CLI)

- `app-shell-flat`
- `auth-screen`
- `pricing-table-block`
- `ai-start-block`
- `bento-hero-block`
- `changelog-block`

## BIU UI Pro

Advanced production workspaces (Kanban Board, Spreadsheet Grid, Event & Social Calendars, AI Chat Screen, Agent Inbox Workspace, Run Inspector, Settings Workspace, Charts, and Decision/Approval/Tool Cards) are part of **BIU UI Pro** — preview them live at https://ui.biu.dev/pricing.

## Release verification

The public repository’s **Publish OSS to npm** workflow builds and packs a tagged snapshot in dry-run mode by default. Publishing requires npm trusted publishing configured for this repository’s `publish.yml` workflow for each package. The workflow skips versions that are already present on npm.

## License

MIT © BiuHQ
