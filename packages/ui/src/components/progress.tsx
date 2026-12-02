'use client';
import React, { type CSSProperties, type ReactNode } from 'react';

export type ProgressTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

export type ProgressProps = {
  /** Current progress value between `0` and `max`. Non-finite values use `0`. Ignored when `indeterminate` is `true`. */
  value?: number;
  /** Positive, finite scale used to calculate percentage completion. Defaults to `100`. */
  max?: number;
  /** Visual geometry: `'bar'` (horizontal track) or `'ring'` (SVG circular progress). Defaults to `'bar'`. */
  variant?: 'bar' | 'ring';
  /** Enables a continuous looping loading animation without a known percentage. Defaults to `false`. */
  indeterminate?: boolean;
  /** Semantic accent tone applied to the active fill or ring stroke. Defaults to `'neutral'`. */
  tone?: ProgressTone;
  /** Size scale (`'sm'`, `'md'`, or `'lg'`). Defaults to `'md'`. */
  size?: 'sm' | 'md' | 'lg';
  /** Optional accessible label rendered beside the bar or inside/beside the ring. */
  label?: ReactNode;
  /** Optional caption shown beneath the progress indicator. */
  caption?: ReactNode;
  /** Displays the formatted percentage value. Defaults to `true`. */
  showValue?: boolean;
  /** Custom value formatter replacing the default integer percentage (e.g. `'42 / 60 files'`). */
  formatValue?: (value: number, max: number, percent: number) => string;
  /** Additional CSS class name applied to the root element. */
  className?: string;
  /** Inline style overrides applied to the root element. */
  style?: CSSProperties;
};

const RING_GEOMETRY = {
  sm: { box: 36, stroke: 3.5 },
  md: { box: 52, stroke: 4.5 },
  lg: { box: 72, stroke: 5.5 },
} as const;

const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
@layer components.biu-base {
  [data-biu="progress"] {
    --biu-pg-track: rgba(20, 20, 22, 0.1);
    --biu-pg-fill: var(--biu-pg-neutral-fill, #18181b);
    --biu-pg-text: var(--biu-color-text, rgba(20, 20, 22, 0.92));
    --biu-pg-muted: var(--biu-color-supporting, rgba(20, 20, 22, 0.58));
    display: flex;
    flex-direction: column;
    gap: 6px;
    width: 100%;
    color: var(--biu-pg-text);
    font-family: var(--biu-font-sans, Inter, InterVariable, ui-sans-serif, system-ui, sans-serif);
    box-sizing: border-box;
  }
  [data-biu="progress"][data-tone="info"] { --biu-pg-fill: var(--biu-tone-info-accent, #0077ff); }
  [data-biu="progress"][data-tone="success"] { --biu-pg-fill: var(--biu-tone-success-accent, #109451); }
  [data-biu="progress"][data-tone="warning"] { --biu-pg-fill: var(--biu-tone-warning-accent, #d97706); }
  [data-biu="progress"][data-tone="danger"] { --biu-pg-fill: var(--biu-tone-danger-accent, #dc2626); }
  [data-biu="progress"][data-variant="ring"] {
    width: auto;
    flex-direction: row;
    align-items: center;
    gap: 12px;
  }
  [data-biu="progress-head"] {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 10px;
  }
  [data-biu="progress-label"] {
    font-size: 13px;
    line-height: 18px;
    font-weight: 560;
  }
  [data-biu="progress-val"] {
    font-size: 12px;
    line-height: 16px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    color: var(--biu-pg-muted);
  }
  [data-biu="progress-track"] {
    position: relative;
    width: 100%;
    height: 7px;
    border-radius: 999px;
    background: var(--biu-pg-track);
    overflow: hidden;
  }
  [data-biu="progress"][data-size="sm"] [data-biu="progress-track"] { height: 4px; }
  [data-biu="progress"][data-size="lg"] [data-biu="progress-track"] { height: 10px; }
  [data-biu="progress-fill"] {
    height: 100%;
    border-radius: 999px;
    background: var(--biu-pg-fill);
    transition: width 240ms cubic-bezier(0.22, 1, 0.36, 1);
  }
  [data-biu="progress"][data-indeterminate] [data-biu="progress-fill"] {
    width: 38%;
    animation: biu-pg-slide 1.25s cubic-bezier(0.4, 0, 0.2, 1) infinite;
  }
  [data-biu="progress-caption"] {
    font-size: 12px;
    line-height: 16px;
    color: var(--biu-pg-muted);
  }
  [data-biu="progress-ring-wrap"] {
    position: relative;
    display: inline-grid;
    place-items: center;
    flex: none;
  }
  [data-biu="progress-ring-svg"] {
    display: block;
    transform: rotate(-90deg);
  }
  [data-biu="progress"][data-indeterminate] [data-biu="progress-ring-svg"] {
    animation: biu-pg-spin 1.15s linear infinite;
  }
  [data-biu="progress-ring-track"] {
    fill: none;
    stroke: var(--biu-pg-track);
  }
  [data-biu="progress-ring-fill"] {
    fill: none;
    stroke: var(--biu-pg-fill);
    stroke-linecap: round;
    transition: stroke-dashoffset 260ms cubic-bezier(0.22, 1, 0.36, 1);
  }
  [data-biu="progress-ring-text"] {
    position: absolute;
    font-size: 11px;
    font-weight: 660;
    font-variant-numeric: tabular-nums;
    color: var(--biu-pg-text);
  }
  [data-biu="progress"][data-size="lg"] [data-biu="progress-ring-text"] {
    font-size: 13.5px;
  }
  [data-biu="progress-ring-meta"] {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  @keyframes biu-pg-slide {
    0% { transform: translateX(-110%); }
    100% { transform: translateX(300%); }
  }
  @keyframes biu-pg-spin {
    to { transform: rotate(270deg); }
  }
  html[data-appearance="dark"] [data-biu="progress"] {
    --biu-pg-track: rgba(255, 255, 255, 0.13);
    --biu-pg-neutral-fill: #f4f4f5;
    --biu-pg-text: rgba(255, 255, 255, 0.92);
    --biu-pg-muted: rgba(255, 255, 255, 0.58);
  }
  @media (prefers-reduced-motion: reduce) {
    [data-biu="progress"] [data-biu="progress-fill"],
    [data-biu="progress-ring-fill"] {
      transition: none;
    }
    [data-biu="progress"][data-indeterminate] [data-biu="progress-fill"],
    [data-biu="progress"][data-indeterminate] [data-biu="progress-ring-svg"] {
      animation: none;
    }
  }
}
`;

export function Progress({
  value = 0,
  max = 100,
  variant = 'bar',
  indeterminate = false,
  tone = 'neutral',
  size = 'md',
  label,
  caption,
  showValue = true,
  formatValue,
  className,
  style,
}: ProgressProps) {
  const safeMax = Number.isFinite(max) && max > 0 ? max : 100;
  const clamped = Number.isFinite(value) ? Math.min(safeMax, Math.max(0, value)) : 0;
  const percent = Math.round((clamped / safeMax) * 100);
  const display = indeterminate
    ? '…'
    : formatValue
      ? formatValue(clamped, safeMax, percent)
      : `${percent}%`;

  const ariaLabel = typeof label === 'string' ? label : 'Progress';

  if (variant === 'ring') {
    const { box, stroke } = RING_GEOMETRY[size];
    const r = (box - stroke) / 2;
    const c = 2 * Math.PI * r;
    const dashOffset = indeterminate ? c * 0.72 : c - (percent / 100) * c;

    return (
      <>
        <style href="biu-progress-v1" precedence="default">
          {css}
        </style>
        <div
          data-biu="progress"
          data-variant="ring"
          data-tone={tone}
          data-size={size}
          data-indeterminate={indeterminate || undefined}
          role="progressbar"
          aria-label={ariaLabel}
          aria-valuemin={0}
          aria-valuemax={safeMax}
          aria-valuenow={indeterminate ? undefined : clamped}
          className={className}
          style={style}
        >
          <span data-biu="progress-ring-wrap" style={{ width: box, height: box }}>
            <svg width={box} height={box} viewBox={`0 0 ${box} ${box}`} data-biu="progress-ring-svg" aria-hidden="true">
              <circle cx={box / 2} cy={box / 2} r={r} strokeWidth={stroke} data-biu="progress-ring-track" />
              <circle
                cx={box / 2}
                cy={box / 2}
                r={r}
                strokeWidth={stroke}
                strokeDasharray={c}
                strokeDashoffset={dashOffset}
                data-biu="progress-ring-fill"
              />
            </svg>
            {showValue && size !== 'sm' && <span data-biu="progress-ring-text">{display}</span>}
          </span>
          {(label || caption) && (
            <div data-biu="progress-ring-meta">
              {label && <span data-biu="progress-label">{label}</span>}
              {caption && <span data-biu="progress-caption">{caption}</span>}
            </div>
          )}
        </div>
      </>
    );
  }

  return (
    <>
      <style href="biu-progress-v1" precedence="default">
        {css}
      </style>
      <div
        data-biu="progress"
        data-variant="bar"
        data-tone={tone}
        data-size={size}
        data-indeterminate={indeterminate || undefined}
        role="progressbar"
        aria-label={ariaLabel}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={indeterminate ? undefined : clamped}
        className={className}
        style={style}
      >
        {(label || showValue) && (
          <div data-biu="progress-head">
            {label && <span data-biu="progress-label">{label}</span>}
            {showValue && <span data-biu="progress-val">{display}</span>}
          </div>
        )}
        <div data-biu="progress-track">
          <div
            data-biu="progress-fill"
            style={indeterminate ? undefined : { width: `${percent}%` }}
          />
        </div>
        {caption && <span data-biu="progress-caption">{caption}</span>}
      </div>
    </>
  );
}
