'use client';
import React, { useId, useState, type CSSProperties } from 'react';

export type PricingBillingPeriod = {
  /** Period identifier matched against tier prices (e.g. `'one-time'`, `'team'`). */
  id: string;
  /** Visible toggle label. */
  label: string;
  /** Optional savings or highlight tag shown beside the label. */
  badge?: string;
};

export type PricingTier = {
  /** Unique identifier for this pricing tier. */
  id: string;
  /** Plan name displayed at the top of the card. */
  name: string;
  /** Short one-line positioning description. */
  description: string;
  /** Price string keyed by billing period id (e.g. `{ 'one-time': '$99', team: '$299' }`). */
  prices: Record<string, string>;
  /** Billing cadence caption shown beside the price (e.g. `'one-time'` or `'/ seat'`). */
  cadence?: Record<string, string>;
  /** Optional highlight badge on featured tiers (e.g. `'Most popular'`). */
  badge?: string;
  /** Visually emphasizes this tier card as the recommended option. */
  featured?: boolean;
  /** Call-to-action button label. */
  ctaLabel: string;
  /** Included feature bullet points. */
  features: readonly string[];
};

export type PricingTableBlockProps = {
  /** Section heading text. */
  title?: string;
  /** Supporting subtitle beneath the heading. */
  subtitle?: string;
  /** Billing cycle toggle options. Pass an empty array to hide the toggle. */
  billingPeriods?: readonly PricingBillingPeriod[];
  /** Initial active billing period id. */
  defaultPeriod?: string;
  /** Ordered list of pricing tiers to display. */
  tiers?: readonly PricingTier[];
  /** Fired when the visitor clicks a tier CTA button. */
  onSelectTier?: (tier: PricingTier, periodId: string) => void;
  /** Heading tag level for semantic document outlines (`'h1'`, `'h2'`, or `'h3'`). Defaults to `'h2'`. */
  headingAs?: 'h1' | 'h2' | 'h3';
  /** Additional CSS class name applied to the section root. */
  className?: string;
  /** Inline style overrides applied to the section root. */
  style?: CSSProperties;
};

export const DEFAULT_PRICING_PERIODS: readonly PricingBillingPeriod[] = [
  { id: 'solo', label: 'Solo / Indie', badge: 'One-time' },
  { id: 'team', label: 'Team (5 seats)', badge: 'Save 35%' },
];

export const DEFAULT_PRICING_TIERS: readonly PricingTier[] = [
  {
    id: 'starter',
    name: 'Open Core',
    description: 'MIT primitives, design tokens, and starter screens for personal and commercial apps.',
    prices: { solo: '$0', team: '$0' },
    cadence: { solo: 'forever MIT', team: 'forever MIT' },
    ctaLabel: 'Install via CLI',
    features: [
      '45+ MIT React 19 + Base UI primitives',
      'Zero-Tailwind 4-layer CSS token system',
      'Light & Dark appearances built in',
      'Copyable DESIGN.md & AGENTS.md specs',
    ],
  },
  {
    id: 'pro',
    name: 'Studio Pro',
    description: 'Full AI Agent workspaces, multi-agent widgets, and private shadcn Registry access.',
    prices: { solo: '$129', team: '$349' },
    cadence: { solo: 'one-time', team: 'one-time · 5 seats' },
    badge: 'Recommended',
    featured: true,
    ctaLabel: 'Get Studio Pro',
    features: [
      'All Pro AI Agent widgets (Fleet, Graph, Diff, Tool Call)',
      '12+ full-page workspace screens & eval workbench',
      '7 Pro multi-theme Design Packs + 5-file bundles',
      'Lifetime updates for commercial client projects',
    ],
  },
  {
    id: 'enterprise',
    name: 'All-Access',
    description: 'Unlimited organization seats, custom theme tokens, and direct design-engineering support.',
    prices: { solo: '$299', team: '$799' },
    cadence: { solo: 'one-time', team: 'one-time · unlimited' },
    ctaLabel: 'Contact founders',
    features: [
      'Everything in Studio Pro across unlimited repos',
      'Private CI registry token & custom token audit',
      'Priority Slack / GitHub issue turnaround',
      'Custom invoice & procurement paperwork',
    ],
  },
];

const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
@layer components.biu-base {
  [data-biu="pricing-table"] {
    --biu-pt-bg: var(--biu-color-canvas, #f8f8f7);
    --biu-pt-card: var(--biu-color-surface, #ffffff);
    --biu-pt-border: var(--biu-color-border, rgba(20, 20, 22, 0.1));
    --biu-pt-text: var(--biu-color-text, rgba(20, 20, 22, 0.92));
    --biu-pt-muted: var(--biu-color-supporting, rgba(20, 20, 22, 0.58));
    --biu-pt-accent: #18181b;
    --biu-pt-on-accent: #ffffff;
    width: 100%;
    padding: 40px 24px;
    background: var(--biu-pt-bg);
    color: var(--biu-pt-text);
    font-family: var(--biu-font-sans, Inter, InterVariable, ui-sans-serif, system-ui, sans-serif);
    box-sizing: border-box;
  }
  [data-biu="pricing-table"] * {
    box-sizing: border-box;
  }
  [data-biu="pricing-table-inner"] {
    max-width: 1040px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 28px;
  }
  [data-biu="pricing-table-head"] {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 10px;
  }
  [data-biu="pricing-table-title"] {
    margin: 0;
    font-size: clamp(24px, 3vw, 34px);
    line-height: 1.15;
    font-weight: 700;
    letter-spacing: -0.028em;
  }
  [data-biu="pricing-table-sub"] {
    margin: 0;
    max-width: 560px;
    font-size: 14.5px;
    line-height: 1.55;
    color: var(--biu-pt-muted);
  }
  [data-biu="pricing-table-toggle"] {
    display: inline-flex;
    padding: 4px;
    gap: 4px;
    border-radius: var(--biu-radius-control, 11px);
    border: 1px solid var(--biu-pt-border);
    background: var(--biu-pt-card);
    margin-top: 6px;
  }
  [data-biu="pricing-table-period"] {
    border: 0;
    border-radius: var(--biu-radius-xs, 8px);
    background: transparent;
    color: var(--biu-pt-muted);
    padding: 7px 13px;
    font-family: inherit;
    font-weight: 560;
    font-size: 12.5px;
    line-height: 1;
    display: inline-flex;
    align-items: center;
    gap: 7px;
    cursor: pointer;
    transition: background-color 140ms ease, color 140ms ease;
  }
  [data-biu="pricing-table-period"][data-active] {
    background: var(--biu-pt-accent);
    color: var(--biu-pt-on-accent);
  }
  [data-biu="pricing-table-period"] input {
    position: absolute;
    width: 1px;
    height: 1px;
    clip-path: inset(50%);
    overflow: hidden;
  }
  [data-biu="pricing-table-period"]:has(input:focus-visible) {
    outline: 2px solid var(--biu-pt-accent);
    outline-offset: 2px;
  }
  [data-biu="pricing-table-period-badge"] {
    font-size: 10.5px;
    padding: 2px 6px;
    border-radius: 999px;
    background: rgba(128, 128, 128, 0.16);
  }
  [data-biu="pricing-table-grid"] {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 16px;
    align-items: stretch;
  }
  @media (max-width: 860px) {
    [data-biu="pricing-table-grid"] {
      grid-template-columns: minmax(0, 1fr);
    }
  }
  [data-biu="pricing-table-card"] {
    display: flex;
    flex-direction: column;
    gap: 18px;
    padding: 24px;
    border-radius: var(--biu-radius-panel, 16px);
    border: 1px solid var(--biu-pt-border);
    background: var(--biu-pt-card);
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03);
  }
  [data-biu="pricing-table-card"][data-featured] {
    border-color: var(--biu-pt-accent);
    box-shadow: 0 0 0 1px var(--biu-pt-accent), 0 14px 32px -12px rgba(0, 0, 0, 0.12);
  }
  [data-biu="pricing-table-card-top"] {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  [data-biu="pricing-table-plan"] {
    margin: 0;
    font-size: 16px;
    font-weight: 660;
    letter-spacing: -0.015em;
  }
  [data-biu="pricing-table-badge"] {
    font-size: 11px;
    font-weight: 620;
    padding: 3px 9px;
    border-radius: 999px;
    background: var(--biu-pt-accent);
    color: var(--biu-pt-on-accent);
  }
  [data-biu="pricing-table-desc"] {
    margin: -10px 0 0;
    font-size: 13px;
    line-height: 1.5;
    color: var(--biu-pt-muted);
  }
  [data-biu="pricing-table-price-row"] {
    display: flex;
    align-items: baseline;
    gap: 8px;
  }
  [data-biu="pricing-table-price"] {
    font-size: 34px;
    line-height: 1;
    font-weight: 740;
    letter-spacing: -0.035em;
    font-variant-numeric: tabular-nums;
  }
  [data-biu="pricing-table-cadence"] {
    font-size: 12.5px;
    color: var(--biu-pt-muted);
  }
  [data-biu="pricing-table-cta"] {
    width: 100%;
    height: 38px;
    border-radius: var(--biu-radius-control, 11px);
    border: 1px solid var(--biu-pt-border);
    background: transparent;
    color: var(--biu-pt-text);
    font-family: inherit;
    font-weight: 600;
    font-size: 13px;
    line-height: 1;
    cursor: pointer;
    transition: background-color 140ms ease, transform 120ms ease;
  }
  [data-biu="pricing-table-cta"]:hover {
    background: rgba(20, 20, 22, 0.04);
  }
  [data-biu="pricing-table-card"][data-featured] [data-biu="pricing-table-cta"] {
    background: var(--biu-pt-accent);
    border-color: var(--biu-pt-accent);
    color: var(--biu-pt-on-accent);
  }
  [data-biu="pricing-table-list"] {
    list-style: none;
    margin: 0;
    padding: 14px 0 0;
    border-top: 1px solid var(--biu-pt-border);
    display: flex;
    flex-direction: column;
    gap: 9px;
    font-size: 13px;
    line-height: 1.45;
  }
  [data-biu="pricing-table-item"] {
    display: flex;
    align-items: flex-start;
    gap: 8px;
  }
  [data-biu="pricing-table-check"] {
    flex: none;
    font-weight: 700;
    color: #16a34a;
  }
  html[data-appearance="dark"] [data-biu="pricing-table"] {
    --biu-pt-bg: #141416;
    --biu-pt-card: #1d1d20;
    --biu-pt-border: rgba(255, 255, 255, 0.11);
    --biu-pt-text: rgba(255, 255, 255, 0.92);
    --biu-pt-muted: rgba(255, 255, 255, 0.58);
    --biu-pt-accent: #f4f4f5;
    --biu-pt-on-accent: #141416;
  }
  html[data-appearance="dark"] [data-biu="pricing-table-cta"]:hover {
    background: rgba(255, 255, 255, 0.06);
  }
  html[data-appearance="dark"] [data-biu="pricing-table-check"] {
    color: #4ade80;
  }
}
`;

export function PricingTableBlock({
  title = 'Simple one-time licensing, built for shipping',
  subtitle = 'Start with open-source MIT primitives and upgrade once when you need full AI workspaces and multi-theme Design Packs.',
  billingPeriods = DEFAULT_PRICING_PERIODS,
  defaultPeriod,
  tiers = DEFAULT_PRICING_TIERS,
  onSelectTier,
  headingAs = 'h2',
  className,
  style,
}: PricingTableBlockProps) {
  const [selectedPeriod, setPeriod] = useState(defaultPeriod);
  const [selectedNotice, setSelectedNotice] = useState<string | null>(null);
  const periodGroup = useId();
  const period = billingPeriods.find((item) => item.id === selectedPeriod)?.id ?? billingPeriods[0]?.id ?? defaultPeriod ?? 'solo';
  const HeadingTag = headingAs;
  const SubheadingTag = headingAs === 'h1' ? 'h2' : headingAs === 'h2' ? 'h3' : 'h4';

  return (
    <>
      <style href="biu-pricing-table-block-v1" precedence="default">
        {css}
      </style>
      <section data-biu="pricing-table" className={className} style={style}>
        <div data-biu="pricing-table-inner">
          <header data-biu="pricing-table-head">
            <HeadingTag data-biu="pricing-table-title">{title}</HeadingTag>
            {subtitle && <p data-biu="pricing-table-sub">{subtitle}</p>}
            {billingPeriods.length > 0 && (
              <div data-biu="pricing-table-toggle" role="radiogroup" aria-label="Billing tier">
                {billingPeriods.map((bp) => (
                  <label
                    key={bp.id}
                    data-biu="pricing-table-period"
                    data-active={period === bp.id || undefined}
                  >
                    <input type="radio" name={periodGroup} value={bp.id} checked={period === bp.id} onChange={() => {
                      setPeriod(bp.id);
                      setSelectedNotice(null);
                    }} />
                    <span>{bp.label}</span>
                    {bp.badge && <span data-biu="pricing-table-period-badge">{bp.badge}</span>}
                  </label>
                ))}
              </div>
            )}
          </header>

          <div data-biu="pricing-table-grid">
            {tiers.map((tier) => {
              const price = tier.prices[period] ?? Object.values(tier.prices)[0] ?? '$0';
              const cadence = tier.cadence?.[period];
              return (
                <article
                  key={tier.id}
                  data-biu="pricing-table-card"
                  data-featured={tier.featured || undefined}
                >
                  <div data-biu="pricing-table-card-top">
                    <SubheadingTag data-biu="pricing-table-plan">{tier.name}</SubheadingTag>
                    {tier.badge && <span data-biu="pricing-table-badge">{tier.badge}</span>}
                  </div>
                  <p data-biu="pricing-table-desc">{tier.description}</p>
                  <div data-biu="pricing-table-price-row">
                    <span data-biu="pricing-table-price">{price}</span>
                    {cadence && <span data-biu="pricing-table-cadence">{cadence}</span>}
                  </div>
                  <button
                    type="button"
                    data-biu="pricing-table-cta"
                    onClick={() => {
                      setSelectedNotice(`${tier.name} (${period}) selected`);
                      onSelectTier?.(tier, period);
                    }}
                  >
                    {tier.ctaLabel}
                  </button>
                  <ul data-biu="pricing-table-list">
                    {tier.features.map((feat) => (
                      <li key={feat} data-biu="pricing-table-item">
                        <span data-biu="pricing-table-check" aria-hidden="true">✓</span>
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>

          {selectedNotice && (
            <p
              role="status"
              style={{
                margin: 0,
                textAlign: 'center',
                fontSize: 12.5,
                color: 'var(--biu-pt-muted)',
              }}
            >
              {selectedNotice}
            </p>
          )}
        </div>
      </section>
    </>
  );
}
