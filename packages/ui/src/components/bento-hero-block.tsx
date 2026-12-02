'use client';
import React, { useState, type CSSProperties } from 'react';

export type BentoFeatureTile = {
  /** Unique identifier for this Bento grid tile. */
  id: string;
  /** Short category eyebrow shown above the tile title. */
  eyebrow: string;
  /** Primary feature title. */
  title: string;
  /** Concise value proposition explaining the feature. */
  description: string;
  /** Prominent tabular metric or badge readout displayed inside the tile. */
  metric: string;
  /** Caption accompanying the metric readout. */
  metricLabel: string;
  /** Spans two columns on desktop when `true`. */
  wide?: boolean;
};

export type BentoHeroBlockProps = {
  /** Compact eyebrow pill rendered above the headline. */
  badge?: string;
  /** Primary hero headline. */
  title?: string;
  /** Supporting subheadline explaining the product value. */
  subtitle?: string;
  /** Label for the primary call-to-action button. */
  primaryCta?: string;
  /** Label for the secondary call-to-action button. */
  secondaryCta?: string;
  /** Ordered list of asymmetric Bento showcase tiles. */
  tiles?: readonly BentoFeatureTile[];
  /** Fired when the user clicks the primary CTA button. */
  onPrimaryAction?: () => void;
  /** Fired when the user clicks the secondary CTA button. */
  onSecondaryAction?: () => void;
  /** Heading tag level (`'h1'`, `'h2'`, or `'h3'`). Defaults to `'h2'`. */
  headingAs?: 'h1' | 'h2' | 'h3';
  /** Additional CSS class name applied to the section root. */
  className?: string;
  /** Inline style overrides applied to the section root. */
  style?: CSSProperties;
};

export const DEFAULT_BENTO_TILES: readonly BentoFeatureTile[] = [
  {
    id: 'css-layers',
    eyebrow: 'Architecture',
    title: 'Zero-Tailwind 4-Layer CSS',
    description: 'Every primitive hoists deterministic @layer stylesheets with React 19 precedence—zero utility bloat or specificity wars.',
    metric: '0 KB',
    metricLabel: 'Tailwind runtime required',
    wide: true,
  },
  {
    id: 'contrast',
    eyebrow: 'Accessibility',
    title: 'Verified Light & Dark AA',
    description: 'Warm paper light surfaces and sculpted charcoal dark surfaces calibrated for long studio sessions.',
    metric: '13.2:1',
    metricLabel: 'Primary ink contrast',
  },
  {
    id: 'a11y',
    eyebrow: 'Headless Core',
    title: 'Base UI 1.9 Primitives',
    description: 'Focus trapping, keyboard roving, collision flipping, and screen-reader announcements out of the box.',
    metric: '66+',
    metricLabel: 'Production components',
  },
  {
    id: 'mcp',
    eyebrow: 'AI-Native Distribution',
    title: 'DESIGN.md + @biudev/mcp',
    description: 'Give Claude Code, Cursor, and Codex exact TypeScript props, visual anti-slop rules, and zero hallucinated imports.',
    metric: '1 cmd',
    metricLabel: 'MCP & Registry setup',
    wide: true,
  },
];

const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
@layer components.biu-base {
  [data-biu="bento-hero"] {
    --biu-bh-bg: var(--biu-color-canvas, #f8f8f7);
    --biu-bh-card: var(--biu-color-surface, #ffffff);
    --biu-bh-border: var(--biu-color-border, rgba(20, 20, 22, 0.1));
    --biu-bh-text: var(--biu-color-text, rgba(20, 20, 22, 0.92));
    --biu-bh-muted: var(--biu-color-supporting, rgba(20, 20, 22, 0.58));
    width: 100%;
    padding: 44px 24px;
    background: var(--biu-bh-bg);
    color: var(--biu-bh-text);
    font-family: var(--biu-font-sans, Inter, InterVariable, ui-sans-serif, system-ui, sans-serif);
    box-sizing: border-box;
  }
  [data-biu="bento-hero"] * { box-sizing: border-box; }
  [data-biu="bento-hero-inner"] {
    max-width: 1040px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 32px;
  }
  [data-biu="bento-hero-head"] {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 12px;
  }
  [data-biu="bento-hero-badge"] {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 4px 11px;
    border-radius: 999px;
    border: 1px solid var(--biu-bh-border);
    background: var(--biu-bh-card);
    font-size: 11.5px;
    font-weight: 580;
    color: var(--biu-bh-muted);
  }
  [data-biu="bento-hero-title"] {
    margin: 0;
    max-width: 720px;
    font-size: clamp(28px, 4vw, 44px);
    line-height: 1.08;
    font-weight: 740;
    letter-spacing: -0.035em;
  }
  [data-biu="bento-hero-sub"] {
    margin: 0;
    max-width: 580px;
    font-size: 15px;
    line-height: 1.55;
    color: var(--biu-bh-muted);
  }
  [data-biu="bento-hero-actions"] {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 10px;
    margin-top: 4px;
  }
  [data-biu="bento-hero-btn"] {
    height: 38px;
    padding: 0 16px;
    border-radius: var(--biu-radius-control, 11px);
    border: 1px solid var(--biu-bh-border);
    background: var(--biu-bh-card);
    color: var(--biu-bh-text);
    font-family: inherit;
    font-weight: 580;
    font-size: 13px;
    line-height: 1;
    cursor: pointer;
    transition: transform 120ms ease, border-color 140ms ease;
  }
  [data-biu="bento-hero-btn"][data-primary] {
    background: #18181b;
    border-color: #18181b;
    color: #ffffff;
  }
  [data-biu="bento-hero-btn"]:hover { transform: translateY(-1px); }
  [data-biu="bento-hero-grid"] {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 14px;
  }
  @media (max-width: 820px) {
    [data-biu="bento-hero-grid"] {
      grid-template-columns: minmax(0, 1fr);
    }
  }
  [data-biu="bento-hero-tile"] {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 18px;
    padding: 22px;
    border-radius: var(--biu-radius-panel, 16px);
    border: 1px solid var(--biu-bh-border);
    background: var(--biu-bh-card);
    text-align: left;
    cursor: pointer;
    color: inherit;
    transition: border-color 140ms ease, box-shadow 140ms ease;
  }
  [data-biu="bento-hero-tile"][data-wide] {
    grid-column: span 2;
  }
  @media (max-width: 820px) {
    [data-biu="bento-hero-tile"][data-wide] {
      grid-column: span 1;
    }
  }
  [data-biu="bento-hero-tile"][data-active] {
    border-color: #18181b;
    box-shadow: 0 0 0 1px #18181b;
  }
  [data-biu="bento-hero-eyebrow"] {
    font-size: 11px;
    font-weight: 650;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: var(--biu-bh-muted);
  }
  [data-biu="bento-hero-tile-title"] {
    margin: 5px 0 0;
    font-size: 17px;
    font-weight: 660;
    letter-spacing: -0.015em;
  }
  [data-biu="bento-hero-tile-desc"] {
    margin: 6px 0 0;
    font-size: 13px;
    line-height: 1.5;
    color: var(--biu-bh-muted);
  }
  [data-biu="bento-hero-metric-row"] {
    display: flex;
    align-items: baseline;
    gap: 8px;
    padding-top: 12px;
    border-top: 1px solid var(--biu-bh-border);
  }
  [data-biu="bento-hero-metric"] {
    font-size: 24px;
    font-weight: 740;
    letter-spacing: -0.03em;
    font-variant-numeric: tabular-nums;
  }
  [data-biu="bento-hero-metric-label"] {
    font-size: 12px;
    color: var(--biu-bh-muted);
  }
  html[data-appearance="dark"] [data-biu="bento-hero"] {
    --biu-bh-bg: #141416;
    --biu-bh-card: #1d1d20;
    --biu-bh-border: rgba(255, 255, 255, 0.11);
    --biu-bh-text: rgba(255, 255, 255, 0.92);
    --biu-bh-muted: rgba(255, 255, 255, 0.58);
  }
  html[data-appearance="dark"] [data-biu="bento-hero-btn"][data-primary] {
    background: #f4f4f5;
    border-color: #f4f4f5;
    color: #141416;
  }
  html[data-appearance="dark"] [data-biu="bento-hero-tile"][data-active] {
    border-color: #f4f4f5;
    box-shadow: 0 0 0 1px #f4f4f5;
  }
}
`;

export function BentoHeroBlock({
  badge = 'Zero-Tailwind · React 19 · Base UI 1.9',
  title = 'Ship high-craft SaaS & AI interfaces without CSS bloat.',
  subtitle = 'Composable open-source primitives, multi-theme Design Packs, and live workspace screens engineered for human founders and AI coding agents.',
  primaryCta = 'Start building free',
  secondaryCta = 'Explore live blocks',
  tiles = DEFAULT_BENTO_TILES,
  onPrimaryAction,
  onSecondaryAction,
  headingAs = 'h2',
  className,
  style,
}: BentoHeroBlockProps) {
  const [activeId, setActiveId] = useState<string>(tiles[0]?.id ?? '');
  const [feedback, setFeedback] = useState<string | null>(null);
  const HeadingTag = headingAs;
  const SubheadingTag = headingAs === 'h1' ? 'h2' : headingAs === 'h2' ? 'h3' : 'h4';

  return (
    <>
      <style href="biu-bento-hero-block-v1" precedence="default">
        {css}
      </style>
      <section data-biu="bento-hero" className={className} style={style}>
        <div data-biu="bento-hero-inner">
          <header data-biu="bento-hero-head">
            {badge && <span data-biu="bento-hero-badge">{badge}</span>}
            <HeadingTag data-biu="bento-hero-title">{title}</HeadingTag>
            {subtitle && <p data-biu="bento-hero-sub">{subtitle}</p>}
            <div data-biu="bento-hero-actions">
              <button
                type="button"
                data-biu="bento-hero-btn"
                data-primary=""
                onClick={() => {
                  setFeedback(`Triggered: ${primaryCta}`);
                  onPrimaryAction?.();
                }}
              >
                {primaryCta}
              </button>
              <button
                type="button"
                data-biu="bento-hero-btn"
                onClick={() => {
                  setFeedback(`Triggered: ${secondaryCta}`);
                  onSecondaryAction?.();
                }}
              >
                {secondaryCta}
              </button>
            </div>
            {feedback && (
              <span role="status" style={{ fontSize: 12, color: 'var(--biu-bh-muted)' }}>
                {feedback}
              </span>
            )}
          </header>

          <div data-biu="bento-hero-grid">
            {tiles.map((tile) => (
              <button
                key={tile.id}
                type="button"
                data-biu="bento-hero-tile"
                data-wide={tile.wide || undefined}
                aria-pressed={activeId === tile.id}
                data-active={activeId === tile.id || undefined}
                onClick={() => setActiveId(tile.id)}
              >
                <div>
                  <span data-biu="bento-hero-eyebrow">{tile.eyebrow}</span>
                  <SubheadingTag data-biu="bento-hero-tile-title">{tile.title}</SubheadingTag>
                  <p data-biu="bento-hero-tile-desc">{tile.description}</p>
                </div>
                <div data-biu="bento-hero-metric-row">
                  <span data-biu="bento-hero-metric">{tile.metric}</span>
                  <span data-biu="bento-hero-metric-label">{tile.metricLabel}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
