'use client';
import React, { useId, useState, type CSSProperties, type ReactNode } from 'react';
import { Slider as Primitive } from '@base-ui/react/slider';

export type SliderMark = {
  /** Numeric track position for the mark tick. */
  value: number;
  /** Short label rendered below the mark position. */
  label: string;
};

export type SliderProps = {
  /** Accessible label rendered above the slider track. */
  label?: ReactNode;
  /** Optional supporting copy shown under the label. */
  description?: ReactNode;
  /** Controlled slider value: a single number or a `[min, max]` range tuple. */
  value?: number | readonly number[];
  /** Uncontrolled initial slider value. Defaults to `50`. */
  defaultValue?: number | readonly number[];
  /** Fired continuously as the thumb moves. */
  onValueChange?: (value: number | number[]) => void;
  /** Fired when a drag or keyboard change is committed. */
  onValueCommitted?: (value: number | number[]) => void;
  /** Minimum track value. Defaults to `0`. */
  min?: number;
  /** Maximum track value. Defaults to `100`. */
  max?: number;
  /** Increment step between selectable values. Defaults to `1`. */
  step?: number;
  /** Disables pointer and keyboard interaction. */
  disabled?: boolean;
  /** Displays the live formatted readout beside the label. Defaults to `true`. */
  showValue?: boolean;
  /** Custom formatter for the displayed value readout (e.g. currency or percentage). */
  formatValue?: (value: number) => string;
  /** Optional labeled reference ticks placed beneath the track. */
  marks?: readonly SliderMark[];
  /** Track and thumb size scale: `'sm'` or `'md'`. Defaults to `'md'`. */
  size?: 'sm' | 'md';
  /** Additional CSS class name applied to the slider wrapper. */
  className?: string;
  /** Inline style overrides applied to the slider wrapper. */
  style?: CSSProperties;
};

const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
@layer components.biu-base {
  [data-biu="slider"] {
    --biu-sl-track: rgba(20, 20, 22, 0.11);
    --biu-sl-fill: var(--biu-color-primary, #18181b);
    --biu-sl-thumb-bg: var(--biu-color-surface, #ffffff);
    --biu-sl-thumb-border: rgba(20, 20, 22, 0.22);
    --biu-sl-text: var(--biu-color-text, rgba(20, 20, 22, 0.92));
    --biu-sl-muted: var(--biu-color-supporting, rgba(20, 20, 22, 0.56));
    display: flex;
    flex-direction: column;
    gap: 8px;
    width: 100%;
    color: var(--biu-sl-text);
    font-family: var(--biu-font-sans, Inter, InterVariable, ui-sans-serif, system-ui, sans-serif);
    box-sizing: border-box;
  }
  [data-biu="slider"] *,
  [data-biu="slider"] *::before,
  [data-biu="slider"] *::after {
    box-sizing: border-box;
  }
  [data-biu="slider-head"] {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
  }
  [data-biu="slider-title-wrap"] {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  [data-biu="slider-label"] {
    font-size: 13px;
    line-height: 18px;
    font-weight: 560;
    color: var(--biu-sl-text);
  }
  [data-biu="slider-desc"] {
    font-size: 12px;
    line-height: 16px;
    color: var(--biu-sl-muted);
  }
  [data-biu="slider-readout"] {
    font-size: 12.5px;
    line-height: 18px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    color: var(--biu-sl-text);
    white-space: nowrap;
  }
  [data-biu="slider-control"] {
    position: relative;
    display: flex;
    align-items: center;
    width: 100%;
    padding: 8px 0;
    touch-action: none;
    user-select: none;
    cursor: pointer;
  }
  [data-biu="slider"][data-disabled] [data-biu="slider-control"] {
    opacity: 0.45;
    cursor: not-allowed;
  }
  [data-biu="slider-track"] {
    position: relative;
    width: 100%;
    height: 6px;
    border-radius: 999px;
    background: var(--biu-sl-track);
  }
  [data-biu="slider"][data-size="sm"] [data-biu="slider-track"] {
    height: 4px;
  }
  [data-biu="slider-indicator"] {
    border-radius: 999px;
    background: var(--biu-sl-fill);
  }
  [data-biu="slider-thumb"] {
    width: 18px;
    height: 18px;
    border-radius: 999px;
    background: var(--biu-sl-thumb-bg);
    border: 1.5px solid var(--biu-sl-thumb-border);
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.75);
    transition: transform var(--biu-duration-instant, 120ms) var(--biu-ease-out, cubic-bezier(0.22, 1, 0.36, 1)), box-shadow var(--biu-duration-instant, 120ms) ease;
  }
  [data-biu="slider"][data-size="sm"] [data-biu="slider-thumb"] {
    width: 15px;
    height: 15px;
  }
  [data-biu="slider-thumb"]:hover {
    transform: scale(1.06);
  }
  [data-biu="slider-thumb"][data-dragging] {
    transform: scale(1.1);
    box-shadow: 0 0 0 4px rgba(24, 24, 27, 0.12), 0 2px 6px rgba(0, 0, 0, 0.2);
  }
  [data-biu="slider-thumb"]:has(:focus-visible) {
    outline: 2px solid var(--biu-color-focus, rgba(0, 96, 226, 0.75));
    outline-offset: 2px;
  }
  [data-biu="slider-marks"] {
    position: relative;
    height: 18px;
    margin-top: -2px;
  }
  [data-biu="slider-mark"] {
    position: absolute;
    top: 0;
    transform: translateX(-50%);
    font-size: 11px;
    line-height: 16px;
    font-variant-numeric: tabular-nums;
    color: var(--biu-sl-muted);
    white-space: nowrap;
  }
  [data-biu="slider-mark"][data-edge="start"] {
    transform: translateX(0);
  }
  [data-biu="slider-mark"][data-edge="end"] {
    transform: translateX(-100%);
  }
  html[data-appearance="dark"] [data-biu="slider"] {
    --biu-sl-track: rgba(255, 255, 255, 0.14);
    --biu-sl-fill: var(--biu-color-primary, #f4f4f5);
    --biu-sl-thumb-bg: #1d1d20;
    --biu-sl-thumb-border: rgba(255, 255, 255, 0.55);
    --biu-sl-text: rgba(255, 255, 255, 0.92);
    --biu-sl-muted: rgba(255, 255, 255, 0.58);
  }
  html[data-appearance="dark"] [data-biu="slider-thumb"][data-dragging] {
    box-shadow: 0 0 0 4px rgba(255, 255, 255, 0.16), 0 2px 6px rgba(0, 0, 0, 0.45);
  }
  @media (prefers-reduced-motion: reduce) {
    [data-biu="slider-thumb"] {
      transition: none;
    }
  }
}
`;

export function Slider({
  label,
  description,
  value,
  defaultValue = 50,
  onValueChange,
  onValueCommitted,
  min = 0,
  max = 100,
  step = 1,
  disabled = false,
  showValue = true,
  formatValue,
  marks,
  size = 'md',
  className,
  style,
}: SliderProps) {
  const id = useId();
  const labelId = label || label === 0 ? `${id}-label` : undefined;
  const descriptionId = description || description === 0 ? `${id}-description` : undefined;
  const [internal, setInternal] = useState<number | readonly number[]>(defaultValue);
  const current = value !== undefined ? value : internal;
  const isRange = Array.isArray(current);
  const values = (isRange ? (current as readonly number[]) : [current as number])
    .map((entry) => Math.max(min, Math.min(max, entry)))
    .sort((a, b) => a - b);
  const fmt = (n: number) => (formatValue ? formatValue(n) : String(n));
  const readout = isRange ? `${fmt(values[0])} – ${fmt(values[values.length - 1])}` : fmt(values[0]);

  const handleChange = (next: number | readonly number[]) => {
    const normalized: number | number[] = Array.isArray(next) ? [...next] : (next as number);
    if (value === undefined) setInternal(normalized);
    onValueChange?.(normalized);
  };

  const handleCommit = (next: number | readonly number[]) => {
    const normalized: number | number[] = Array.isArray(next) ? [...next] : (next as number);
    onValueCommitted?.(normalized);
  };

  const span = Math.max(1e-9, max - min);

  return (
    <>
      <style href="biu-slider-v1" precedence="default">
        {css}
      </style>
      <Primitive.Root
        data-biu="slider"
        data-size={size}
        data-disabled={disabled || undefined}
        value={value}
        defaultValue={value === undefined ? defaultValue : undefined}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        onValueChange={handleChange}
        onValueCommitted={handleCommit}
        className={className}
        style={style}
      >
        {(labelId || descriptionId || showValue) && (
          <div data-biu="slider-head">
            <div data-biu="slider-title-wrap">
              {labelId && <span id={labelId} data-biu="slider-label">{label}</span>}
              {descriptionId && <span id={descriptionId} data-biu="slider-desc">{description}</span>}
              {labelId && isRange && (
                <>
                  <span id={`${id}-minimum`} hidden>minimum</span>
                  <span id={`${id}-maximum`} hidden>maximum</span>
                </>
              )}
            </div>
            {showValue && <span data-biu="slider-readout">{readout}</span>}
          </div>
        )}
        <Primitive.Control data-biu="slider-control">
          <Primitive.Track data-biu="slider-track">
            <Primitive.Indicator data-biu="slider-indicator" />
            {values.map((_, index) => (
              <Primitive.Thumb
                key={index}
                index={index}
                data-biu="slider-thumb"
                aria-labelledby={labelId && (isRange ? `${labelId} ${id}-${index === 0 ? 'minimum' : 'maximum'}` : labelId)}
                aria-label={labelId ? undefined : isRange ? (index === 0 ? 'Minimum value' : 'Maximum value') : 'Slider value'}
                aria-describedby={descriptionId}
              />
            ))}
          </Primitive.Track>
        </Primitive.Control>
        {marks && marks.length > 0 && (
          <div data-biu="slider-marks" aria-hidden="true">
            {marks.map((mark) => {
              const pct = Math.min(100, Math.max(0, ((mark.value - min) / span) * 100));
              const edge = pct <= 2 ? 'start' : pct >= 98 ? 'end' : undefined;
              return (
                <span
                  key={mark.value}
                  data-biu="slider-mark"
                  data-edge={edge}
                  style={{ left: `${pct}%` }}
                >
                  {mark.label}
                </span>
              );
            })}
          </div>
        )}
      </Primitive.Root>
    </>
  );
}
