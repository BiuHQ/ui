'use client';
import React, { useMemo, useState, type CSSProperties } from 'react';

export type ChangelogTag = 'new' | 'improved' | 'fixed';

export type ChangelogRelease = {
  /** Release version tag (e.g. `'v0.2.0'`). */
  version: string;
  /** Formatted publication date (e.g. `'Dec 2026'`). */
  date: string;
  /** Category tag for filtering (`'new'`, `'improved'`, or `'fixed'`). */
  tag: ChangelogTag;
  /** Headline summarizing the release. */
  title: string;
  /** Short paragraph describing the user-facing impact. */
  summary: string;
  /** Bullet highlights included in this release. */
  highlights: readonly string[];
};

export type TestimonialQuote = {
  /** Unique identifier of the testimonial. */
  id: string;
  /** Short customer or builder quote. */
  quote: string;
  /** Author display name. */
  author: string;
  /** Author role and company. */
  role: string;
};

export type ChangelogBlockProps = {
  /** Section heading text. Defaults to `'Changelog & Builder Notes'`. */
  title?: string;
  /** Supporting subtitle beneath the heading. */
  subtitle?: string;
  /** Ordered list of versioned changelog entries. Defaults to `DEFAULT_CHANGELOG_RELEASES`. */
  releases?: readonly ChangelogRelease[];
  /** Optional builder quotes rendered beside or below the changelog. Defaults to `DEFAULT_TESTIMONIALS`. */
  testimonials?: readonly TestimonialQuote[];
  /** Heading tag level (`'h1'`, `'h2'`, or `'h3'`). Defaults to `'h2'`. */
  headingAs?: 'h1' | 'h2' | 'h3';
  /** Additional CSS class name applied to the section root. */
  className?: string;
  /** Inline style overrides applied to the section root. */
  style?: CSSProperties;
};

export const DEFAULT_CHANGELOG_RELEASES: readonly ChangelogRelease[] = [
  {
    version: 'v0.3.0',
    date: 'Dec 2026',
    tag: 'new',
    title: 'Multi-Agent Suite & 10 Dual-Mode Themes',
    summary: 'Shipped Agent Fleet, Agent Graph, Agent Lanes, Context Window, and 10 live theme packs with zero-dep 5-file DESIGN.md downloads.',
    highlights: [
      '66 total components (48 MIT open-source + 18 Pro previews)',
      'Zero-dependency @biudev/mcp stdio server for Claude Code & Cursor',
      'Full CRM Pipeline, Knowledge Base RAG, and AI Evals workbenches',
    ],
  },
  {
    version: 'v0.2.4',
    date: 'Nov 2026',
    tag: 'improved',
    title: 'Deterministic 4-Layer CSS & AA Contrast Audit',
    summary: 'Eliminated cascade collisions with Tailwind v4 and enforced strict WCAG AA ink ratios across Light and Dark surfaces.',
    highlights: [
      'Hoisted React 19 <style precedence="default"> across all primitives',
      'Added browser Slop Detector & Keycap Depth Lab micro-tools',
    ],
  },
  {
    version: 'v0.2.1',
    date: 'Nov 2026',
    tag: 'fixed',
    title: 'SSR Zero-FOUC Dark Appearance & Focus Restoration',
    summary: 'Resolved pre-hydration flash in Next.js App Router and hardened keyboard focus restoration across Dialog, Drawer, and CommandMenu.',
    highlights: [
      'Inline pre-hydration appearance marker before first paint',
      'Zero horizontal overflow verified down to 390px viewports',
    ],
  },
];

export const DEFAULT_TESTIMONIALS: readonly TestimonialQuote[] = [
  {
    id: 'q1',
    quote: 'Dropped @biudev/ui into our agent console and deleted 4,000 lines of brittle utility overrides in one afternoon.',
    author: 'Elena Vance',
    role: 'Staff Frontend Engineer, Northstar AI',
  },
  {
    id: 'q2',
    quote: 'Having DESIGN.md and @biudev/mcp live on the docs site cut our AI coding agent hallucinated props to zero.',
    author: 'Marcus Chen',
    role: 'Founder, TraceLayer',
  },
];

const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
@layer components.biu-base {
  [data-biu="changelog"] {
    --biu-cl-bg: var(--biu-color-canvas, #f8f8f7);
    --biu-cl-card: var(--biu-color-surface, #ffffff);
    --biu-cl-border: var(--biu-color-border, rgba(20, 20, 22, 0.1));
    --biu-cl-text: var(--biu-color-text, rgba(20, 20, 22, 0.92));
    --biu-cl-muted: var(--biu-color-supporting, rgba(20, 20, 22, 0.58));
    width: 100%;
    padding: 40px 24px;
    background: var(--biu-cl-bg);
    color: var(--biu-cl-text);
    font-family: var(--biu-font-sans, Inter, InterVariable, ui-sans-serif, system-ui, sans-serif);
    box-sizing: border-box;
  }
  [data-biu="changelog"] * { box-sizing: border-box; }
  [data-biu="changelog-inner"] {
    max-width: 980px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 24px;
  }
  [data-biu="changelog-head"] {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: space-between;
    gap: 14px;
  }
  [data-biu="changelog-title"] {
    margin: 0;
    font-size: clamp(22px, 2.8vw, 30px);
    font-weight: 700;
    letter-spacing: -0.028em;
  }
  [data-biu="changelog-sub"] {
    margin: 5px 0 0;
    font-size: 14px;
    color: var(--biu-cl-muted);
  }
  [data-biu="changelog-filters"] {
    display: flex;
    gap: 5px;
    flex-wrap: wrap;
  }
  [data-biu="changelog-filter"] {
    border: 1px solid var(--biu-cl-border);
    background: var(--biu-cl-card);
    color: var(--biu-cl-muted);
    border-radius: 999px;
    padding: 6px 11px;
    font-family: inherit;
    font-weight: 560;
    font-size: 12px;
    line-height: 1;
    cursor: pointer;
    text-transform: capitalize;
  }
  [data-biu="changelog-filter"][data-active] {
    background: #18181b;
    border-color: #18181b;
    color: #ffffff;
  }
  [data-biu="changelog-list"] {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  [data-biu="changelog-entry"] {
    padding: 20px 22px;
    border-radius: var(--biu-radius-panel, 16px);
    border: 1px solid var(--biu-cl-border);
    background: var(--biu-cl-card);
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  [data-biu="changelog-meta"] {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    font-size: 12px;
  }
  [data-biu="changelog-ver"] {
    font-family: var(--biu-font-mono, ui-monospace, monospace);
    font-weight: 640;
    padding: 2px 8px;
    border-radius: var(--biu-radius-xs, 8px);
    background: var(--biu-cl-bg);
    border: 1px solid var(--biu-cl-border);
  }
  [data-biu="changelog-tag"] {
    font-size: 10.5px;
    font-weight: 650;
    text-transform: uppercase;
    padding: 2px 8px;
    border-radius: 999px;
    background: rgba(37, 99, 235, 0.1);
    color: #1d4ed8;
  }
  [data-biu="changelog-tag"][data-tag="new"] {
    background: var(--biu-tone-success-bg, rgba(0, 168, 72, .11));
    color: var(--biu-tone-success-fg, #0f6b3c);
  }
  [data-biu="changelog-tag"][data-tag="fixed"] {
    background: var(--biu-tone-warning-bg, rgba(245, 130, 0, .13));
    color: var(--biu-tone-warning-fg, #9a4d00);
  }
  [data-biu="changelog-entry-title"] {
    margin: 0;
    font-size: 16px;
    font-weight: 650;
  }
  [data-biu="changelog-summary"] {
    margin: 0;
    font-size: 13.5px;
    line-height: 1.55;
    color: var(--biu-cl-muted);
  }
  [data-biu="changelog-ul"] {
    margin: 0;
    padding-left: 18px;
    display: flex;
    flex-direction: column;
    gap: 5px;
    font-size: 13px;
  }
  [data-biu="changelog-quotes"] {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
  }
  @media (max-width: 720px) {
    [data-biu="changelog-quotes"] {
      grid-template-columns: minmax(0, 1fr);
    }
  }
  [data-biu="changelog-quote"] {
    margin: 0;
    padding: 18px 20px;
    border-radius: var(--biu-radius-panel, 16px);
    border: 1px solid var(--biu-cl-border);
    background: var(--biu-cl-card);
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 12px;
  }
  [data-biu="changelog-quote"] p {
    margin: 0;
    font-size: 13.5px;
    line-height: 1.55;
  }
  [data-biu="changelog-quote"] footer {
    font-size: 12px;
    color: var(--biu-cl-muted);
  }
  html[data-appearance="dark"] [data-biu="changelog"] {
    --biu-cl-bg: #141416;
    --biu-cl-card: #1d1d20;
    --biu-cl-border: rgba(255, 255, 255, 0.11);
    --biu-cl-text: rgba(255, 255, 255, 0.92);
    --biu-cl-muted: rgba(255, 255, 255, 0.58);
  }
  html[data-appearance="dark"] [data-biu="changelog-filter"][data-active] {
    background: #f4f4f5;
    border-color: #f4f4f5;
    color: #141416;
  }
  html[data-appearance="dark"] [data-biu="changelog-tag"][data-tag="improved"] {
    background: rgba(96, 165, 250, 0.16);
    color: #93c5fd;
  }
}
`;

export function ChangelogBlock({
  title = 'Changelog & Builder Proof',
  subtitle = 'Every release ships with updated /llms.txt specs, zero-regression tests, and live previews.',
  releases = DEFAULT_CHANGELOG_RELEASES,
  testimonials = DEFAULT_TESTIMONIALS,
  headingAs = 'h2',
  className,
  style,
}: ChangelogBlockProps) {
  const [filter, setFilter] = useState<'all' | ChangelogTag>('all');
  const HeadingTag = headingAs;
  const SubheadingTag = headingAs === 'h1' ? 'h2' : headingAs === 'h2' ? 'h3' : 'h4';

  const visible = useMemo(
    () => (filter === 'all' ? releases : releases.filter((r) => r.tag === filter)),
    [filter, releases],
  );

  return (
    <>
      <style href="biu-changelog-block-v1" precedence="default">
        {css}
      </style>
      <section data-biu="changelog" className={className} style={style}>
        <div data-biu="changelog-inner">
          <header data-biu="changelog-head">
            <div>
              <HeadingTag data-biu="changelog-title">{title}</HeadingTag>
              {subtitle && <p data-biu="changelog-sub">{subtitle}</p>}
            </div>
            <div data-biu="changelog-filters" role="group" aria-label="Filter changelog entries">
              {(['all', 'new', 'improved', 'fixed'] as const).map((tag) => (
                <button
                  key={tag}
                  type="button"
                  data-biu="changelog-filter"
                  aria-pressed={filter === tag}
                  data-active={filter === tag || undefined}
                  onClick={() => setFilter(tag)}
                >
                  {tag}
                </button>
              ))}
            </div>
          </header>

          <div data-biu="changelog-list">
            {visible.map((rel) => (
              <article key={rel.version} data-biu="changelog-entry">
                <div data-biu="changelog-meta">
                  <span data-biu="changelog-ver">{rel.version}</span>
                  <span data-biu="changelog-tag" data-tag={rel.tag}>
                    {rel.tag}
                  </span>
                  <span style={{ color: 'var(--biu-cl-muted)' }}>{rel.date}</span>
                </div>
                <SubheadingTag data-biu="changelog-entry-title">{rel.title}</SubheadingTag>
                <p data-biu="changelog-summary">{rel.summary}</p>
                <ul data-biu="changelog-ul">
                  {rel.highlights.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>

          {testimonials.length > 0 && (
            <div data-biu="changelog-quotes">
              {testimonials.map((t) => (
                <blockquote key={t.id} data-biu="changelog-quote">
                  <p>&ldquo;{t.quote}&rdquo;</p>
                  <footer>
                    <strong>{t.author}</strong> · {t.role}
                  </footer>
                </blockquote>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
