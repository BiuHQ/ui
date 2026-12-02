# DESIGN.md — BIU UI Design System ("Sculpted Tactile Monochrome")

> Drop this file into your repository root alongside `AGENTS.md` so Claude Code, Cursor, Codex, and other AI coding agents build crisp, tactile, slop-free interfaces using BIU UI's deterministic 4-layer CSS tokens.
>
> Live Reference: https://ui.biu.dev/docs/design-system · Machine Index: https://ui.biu.dev/llms.txt

---

## 1. Visual Thesis & Anti-Slop Rules

BIU UI is a **Sculpted Tactile Monochrome** interface system designed for high-craft developer tools, SaaS workspaces, and AI Agent products.

### What makes BIU UI feel crafted
- **Achromatic precision**: Warm paper neutrals in Light mode (`#f8f8f7` canvas, `#ffffff` surfaces) and sculpted charcoal in Dark mode (`#141416` canvas, `#1d1d20` surface, `#242428` elevated).
- **Physical keycap depth**: Primary and secondary controls use subtle top highlights, hairline bottom rims, and tight contact shadows instead of flat border boxes or muddy blur clouds.
- **Friendly geometry**: Soft rounded corners (`8px / 11px / 16px / 20px`) paired with geometric **Nunito** headings and crisp **Inter** body typography.
- **Semantic restraint**: Color is reserved strictly for status signals (`info`, `success`, `warning`, `danger`, `purple`), live indicators, and data visualizations—never decorative chrome.

### Strict Anti-Slop Rules (Never Do This)
1. **No neon purple/cyan hero gradients or glowing glass blobs** behind ordinary SaaS cards or buttons.
2. **No Tailwind utility class injection** inside BIU UI primitives or wrappers—style with semantic CSS custom properties (`--biu-*`) and `@layer components.biu-theme`.
3. **No low-contrast gray-on-gray ink**: Always use `--biu-color-text`, `--biu-color-supporting`, or `--biu-color-muted` (all calibrated for WCAG AA readability in both Light and Dark).
4. **No mismatched nested corners**: Always follow concentric geometry (`outerRadius - insetPadding = innerRadius`, e.g., `16px` panel with `5px` inset padding holds `11px` controls).
5. **No competing focal points**: Only one primary keycap button (`variant="primary"`) per local toolbar, card footer, or modal action bar.

---

## 2. Deterministic 4-Layer CSS Architecture

Every BIU UI stylesheet declares and respects this exact cascade order:

```css
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
```

1. **`components.biu-tokens`** (`<BiuTokens />`): Canonical `:root` Light tokens and `html[data-appearance="dark"]` Dark token overrides.
2. **`components.biu-base`**: Self-contained component geometry, layout, focus rings, and Light appearance rules (hoisted automatically by React 19 `<style href="..." precedence="default">`).
3. **`components.biu-appearance`** (`<BiuAppearance dark />`): Scoped dark-mode surface, border, and contrast refinements keyed on `html[data-appearance="dark"]`.
4. **`components.biu-theme`**: **Your safe customization layer.** Place brand overrides, surface palettes, or product-specific tweaks here—they cleanly override base & appearance rules without `!important` or specificity wars.

---

## 3. Canonical Design Tokens

### Typography
| Token | Value | Usage |
| --- | --- | --- |
| `--biu-font-heading` | `var(--font-biu-heading, "Nunito", Inter, system-ui, sans-serif)` | Page headings (`h1`–`h3`), modal titles, section titles |
| `--biu-font-sans` | `Inter, InterVariable, ui-sans-serif, system-ui, sans-serif` | UI copy, form labels, tables, buttons |
| `--biu-font-mono` | `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace` | Code blocks, CLI commands, keyboard shortcuts, trace IDs |

- Use tight negative tracking (`-0.03em` to `-0.04em`) on display headings and `font-variant-numeric: tabular-nums` on KPIs, latencies, counters, and tables.

### Surfaces & Ink (Light vs. Dark)
| Token | Light (`:root`) | Dark (`html[data-appearance="dark"]`) | Role |
| --- | --- | --- | --- |
| `--biu-color-canvas` | `#f8f8f7` | `#141416` | Page / app canvas background |
| `--biu-color-surface` | `#ffffff` | `#1d1d20` | Primary cards, panels, inputs |
| `--biu-color-surface-elevated` | `#ffffff` | `#242428` | Elevated popovers, dialogs, command palettes |
| `--biu-color-subtle` | `rgba(20, 20, 22, .045)` | `rgba(255, 255, 255, .055)` | Secondary trays, table headers, subtle pills |
| `--biu-color-hover` | `rgba(20, 20, 22, .05)` | `rgba(255, 255, 255, .07)` | Interactive row & menu item hover |
| `--biu-color-active` | `rgba(20, 20, 22, .09)` | `rgba(255, 255, 255, .11)` | Pressed / active selection surface |
| `--biu-color-text` | `rgba(20, 20, 22, .92)` | `rgba(255, 255, 255, .93)` | Primary readable ink |
| `--biu-color-supporting` | `rgba(20, 20, 22, .62)` | `rgba(255, 255, 255, .64)` | Secondary labels & subtitles |
| `--biu-color-muted` | `rgba(20, 20, 22, .60)` | `rgba(255, 255, 255, .60)` | Hints, timestamps, captions (AA-safe floor) |
| `--biu-color-primary` | `#18181b` | `#f4f4f6` | High-contrast primary accent |
| `--biu-color-on-primary` | `#fcfcfc` | `#141416` | Ink placed on primary surfaces |
| `--biu-color-border` | `rgba(20, 20, 22, .09)` | `rgba(255, 255, 255, .11)` | Default hairline dividers & borders |
| `--biu-color-border-strong` | `rgba(20, 20, 22, .16)` | `rgba(255, 255, 255, .20)` | Emphasized borders & hovered frames |
| `--biu-shadow-focus-ring` | `0 0 0 4px rgba(20, 20, 22, .09)` | `0 0 0 4px rgba(255, 255, 255, .13)` | Keyboard focus halo |

### Keycap Surfaces & Physical Shadows
- Primary keycap background: `--biu-bg-primary` / `--biu-bg-primary-hover` paired with `--biu-shadow-primary-rim`, `--biu-shadow-primary-hover`, `--biu-shadow-primary-active`.
- Secondary control surface: `--biu-bg-secondary` / `--biu-bg-secondary-hover` paired with `--biu-shadow-control`, `--biu-shadow-control-hover`, `--biu-shadow-control-active`.
- Elevation stack: `--biu-shadow-card` → `--biu-shadow-card-hover` → `--biu-shadow-popup` → `--biu-shadow-dialog`.

### Semantic Status Tones
Use `--biu-tone-<name>-bg`, `--biu-tone-<name>-fg`, and `--biu-tone-<name>-accent` for:
- `neutral` · `info` (`#0077ff` / `#60a5fa`) · `success` (`#109451` / `#34d399`) · `warning` (`#d97706` / `#fbbf24`) · `danger` (`#dc2626` / `#fb7185`) · `purple` (`#7c3aed` / `#a78bfa`).

### Geometry, Control Heights & Spacing
- **Radius ladder**: `--biu-radius-xs: 8px` · `--biu-radius-control: 11px` · `--biu-radius-panel: 16px` · `--biu-radius-dialog: 20px` · `--biu-radius-pill: 999px`.
- **Standardized control heights**: `--biu-control-sm: 28px` · `--biu-control-md: 32px` (default across Button, Input, Select, Tabs, Pagination) · `--biu-control-lg: 36px`.
- **Spacing scale**: `--biu-space-4` (`4px`), `6`, `8`, `12`, `16`, `20`, `24`, `32`.

### Pure-CSS Motion
- **Durations**: `--biu-duration-instant: 120ms` · `--biu-duration-quick: 170ms` · `--biu-duration-base: 200ms` · `--biu-duration-standard: 230ms` · `--biu-duration-slow: 260ms`.
- **Curves**: `--biu-ease-out: cubic-bezier(.22, 1, .36, 1)` (entrances/sliding indicators) · `--biu-ease-in-out: cubic-bezier(.65, 0, .35, 1)` · `--biu-ease-pop: cubic-bezier(.2, 1.35, .4, 1)` (micro toggles).
- Always respect `@media (prefers-reduced-motion: reduce)` and disable transitions during theme switches (`html[data-theme-switching] * { transition: none !important; }`).

---

## 4. Light & Dark Appearance Setup (Zero FOUC)

Install `@biudev/tokens` and `@biudev/theme-dark` from the public shadcn Registry. Mount `<BiuTokens />` and `<BiuAppearance dark={isDark} />` once near the root of your React 19 app. For SSR frameworks such as Next.js App Router, apply `data-appearance="dark"` to `<html>` via an inline bootstrap script before paint. Adjust these imports to your installation directory. After the npm package is published, import both components from `@biudev/ui`.

```tsx
import { BiuTokens } from '@/components/ui/biu/tokens';
import { BiuAppearance } from '@/components/ui/biu/appearance';

export function AppTheme({ dark, children }: { dark: boolean; children: React.ReactNode }) {
  return (
    <>
      <BiuTokens />
      <BiuAppearance dark={dark} />
      {children}
    </>
  );
}
```

---

## 5. Safe Customization Pattern

Customize brand colors, radii, or font families exclusively inside `@layer components.biu-theme`:

```css
@layer components.biu-theme {
  :root {
    --biu-radius-control: 9px;
    --biu-radius-panel: 14px;
    --biu-color-primary: #111827;
  }

  html[data-appearance="dark"] {
    --biu-color-canvas: #0f1013;
    --biu-color-surface: #18191e;
  }
}
```
