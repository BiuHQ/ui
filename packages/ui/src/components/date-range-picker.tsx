'use client';
import React, { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Popover as Primitive } from '@base-ui/react/popover';
import { Calendar, createCalendarDate, toDateKey, type CalendarValue, type DateRange } from './calendar';

export type DateRangePreset = {
  /** Unique preset identifier. */
  id: string;
  /** Human-readable preset label shown in the sidebar rail. */
  label: string;
  /** Resolver returning the start and end dates for this preset. */
  getRange: () => DateRange;
};

export type DateRangePickerProps = {
  /** Optional field label rendered above the trigger button. */
  label?: string;
  /** Placeholder shown when no date range is selected. Defaults to `'Select date range'`. */
  placeholder?: string;
  /** Controlled selected date range (`{ start, end }`). */
  value?: DateRange;
  /** Uncontrolled initial selected date range. */
  defaultValue?: DateRange;
  /** Fired whenever the user selects a preset, clicks dates, or clears the range. */
  onChange?: (range: DateRange) => void;
  /** Quick preset options shown beside the calendar. Pass `[]` to hide presets. */
  presets?: readonly DateRangePreset[];
  /** Earliest selectable date. */
  minDate?: Date;
  /** Latest selectable date. */
  maxDate?: Date;
  /** BCP 47 locale tag used for formatting date labels (e.g. `'en-US'`). */
  locale?: string;
  /** Disables opening the popover and modifying the range. */
  disabled?: boolean;
  /** Shows an inline clear button when a range is selected. Defaults to `true`. */
  clearable?: boolean;
  /** Horizontal alignment of the popover relative to the trigger. Defaults to `'start'`. */
  align?: 'start' | 'center' | 'end';
  /** Additional CSS class name applied to the picker wrapper. */
  className?: string;
  /** Inline style overrides applied to the picker wrapper. */
  style?: CSSProperties;
};

function startOfDay(date: Date): Date {
  return createCalendarDate(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date: Date, delta: number): Date {
  return createCalendarDate(date.getFullYear(), date.getMonth(), date.getDate() + delta);
}

export const DEFAULT_DATE_RANGE_PRESETS: readonly DateRangePreset[] = [
  {
    id: 'today',
    label: 'Today',
    getRange: () => {
      const today = startOfDay(new Date());
      return { start: today, end: today };
    },
  },
  {
    id: 'last-7',
    label: 'Last 7 days',
    getRange: () => {
      const end = startOfDay(new Date());
      return { start: addDays(end, -6), end };
    },
  },
  {
    id: 'last-30',
    label: 'Last 30 days',
    getRange: () => {
      const end = startOfDay(new Date());
      return { start: addDays(end, -29), end };
    },
  },
  {
    id: 'this-month',
    label: 'This month',
    getRange: () => {
      const now = new Date();
      return {
        start: createCalendarDate(now.getFullYear(), now.getMonth(), 1),
        end: startOfDay(now),
      };
    },
  },
  {
    id: 'quarter',
    label: 'Last 90 days',
    getRange: () => {
      const end = startOfDay(new Date());
      return { start: addDays(end, -89), end };
    },
  },
];

const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
@layer components.biu-base {
  [data-biu="date-range-picker"] {
    --biu-drp-bg: var(--biu-color-surface, #ffffff);
    --biu-drp-subtle: var(--biu-color-hover, #f5f5f4);
    --biu-drp-border: var(--biu-color-border, rgba(20, 20, 22, 0.12));
    --biu-drp-text: var(--biu-color-text, rgba(20, 20, 22, 0.92));
    --biu-drp-muted: var(--biu-color-supporting, rgba(20, 20, 22, 0.56));
    display: inline-flex;
    flex-direction: column;
    gap: 6px;
    font-family: var(--biu-font-sans, Inter, InterVariable, ui-sans-serif, system-ui, sans-serif);
    color: var(--biu-drp-text);
  }
  [data-biu="date-range-label"] {
    font-size: 12.5px;
    line-height: 16px;
    font-weight: 560;
    color: var(--biu-drp-text);
  }
  [data-biu="date-range-trigger-row"] {
    position: relative;
    display: inline-flex;
    align-items: center;
  }
  [data-biu="date-range-trigger"] {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    height: 36px;
    min-width: 248px;
    padding: 0 32px 0 11px;
    border-radius: var(--biu-radius-control, 10px);
    border: 1px solid var(--biu-drp-border);
    background: var(--biu-drp-bg);
    color: var(--biu-drp-text);
    font: 500 13px/1 var(--biu-font-sans, Inter, InterVariable, ui-sans-serif, system-ui, sans-serif);
    font-variant-numeric: tabular-nums;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
    cursor: pointer;
    text-align: left;
    transition: border-color var(--biu-duration-instant, 140ms) ease, background-color var(--biu-duration-instant, 140ms) ease;
  }
  [data-biu="date-range-trigger"]:hover:not(:disabled) {
    border-color: rgba(20, 20, 22, 0.24);
  }
  [data-biu="date-range-trigger"]:focus-visible {
    outline: 2px solid var(--biu-color-focus, rgba(0, 96, 226, 0.7));
    outline-offset: 2px;
  }
  [data-biu="date-range-trigger"]:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
  [data-biu="date-range-trigger"][data-empty] [data-biu="date-range-text"] {
    color: var(--biu-drp-muted);
    font-weight: 400;
  }
  [data-biu="date-range-icon"] {
    display: inline-flex;
    color: var(--biu-drp-muted);
    flex: none;
  }
  [data-biu="date-range-text"] {
    flex: 1;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  [data-biu="date-range-clear"] {
    position: absolute;
    right: 6px;
    top: 50%;
    transform: translateY(-50%);
    width: 22px;
    height: 22px;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: var(--biu-drp-muted);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    font-size: 14px;
    line-height: 1;
  }
  [data-biu="date-range-clear"]:hover {
    background: var(--biu-drp-subtle);
    color: var(--biu-drp-text);
  }
  [data-biu="date-range-positioner"] {
    z-index: 1000;
    outline: 0;
  }
  [data-biu="date-range-popup"] {
    box-sizing: border-box;
    max-width: min(94vw, 500px);
    max-height: var(--available-height, calc(100dvh - 16px));
    display: flex;
    flex-direction: column;
    border-radius: var(--biu-radius-panel, 16px);
    background: var(--biu-color-surface, #ffffff);
    color: var(--biu-color-text, rgba(20, 20, 22, 0.92));
    box-shadow: var(--biu-shadow-popup, 0 0 0 0.5px rgba(0, 0, 0, 0.1), 0 16px 38px -10px rgba(0, 0, 0, 0.2), 0 4px 12px -4px rgba(0, 0, 0, 0.08));
    font-family: var(--biu-font-sans, Inter, InterVariable, ui-sans-serif, system-ui, sans-serif);
    overflow: hidden;
    transform-origin: var(--transform-origin);
    transition: opacity var(--biu-duration-quick, 160ms) var(--biu-ease-out, cubic-bezier(0.22, 1, 0.36, 1)), transform var(--biu-duration-quick, 160ms) var(--biu-ease-out, cubic-bezier(0.22, 1, 0.36, 1));
  }
  [data-biu="date-range-popup"][data-starting-style],
  [data-biu="date-range-popup"][data-ending-style] {
    opacity: 0;
    transform: translateY(-4px) scale(0.96);
  }
  [data-biu="date-range-body"] {
    display: flex;
    flex-wrap: wrap;
    min-height: 0;
    overflow: auto;
    overscroll-behavior: contain;
  }
  [data-biu="date-range-presets"] {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 12px 10px;
    min-width: 138px;
    border-right: 1px solid rgba(20, 20, 22, 0.08);
    background: rgba(20, 20, 22, 0.02);
  }
  [data-biu="date-range-preset-heading"] {
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--biu-color-supporting, rgba(20, 20, 22, 0.52));
    padding: 2px 8px 6px;
  }
  [data-biu="date-range-preset"] {
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: inherit;
    font-family: inherit;
    font-size: 12.5px;
    font-weight: 500;
    line-height: 1.3;
    padding: 7px 9px;
    text-align: left;
    cursor: pointer;
    transition: background-color 120ms ease;
  }
  [data-biu="date-range-preset"]:hover {
    background: rgba(20, 20, 22, 0.06);
  }
  [data-biu="date-range-preset"]:disabled { opacity: 0.5; cursor: not-allowed; }
  [data-biu="date-range-preset"][data-active] {
    background: #18181b;
    color: #ffffff;
  }
  [data-biu="date-range-calendar-wrap"] {
    padding: 14px;
    flex: 1;
    min-width: 280px;
  }
  [data-biu="date-range-footer"] {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex: none;
    padding: 10px 14px;
    border-top: 1px solid rgba(20, 20, 22, 0.08);
    font-size: 12px;
    color: var(--biu-color-supporting, rgba(20, 20, 22, 0.6));
  }
  [data-biu="date-range-done"] {
    border: 0;
    border-radius: 8px;
    background: #18181b;
    color: #ffffff;
    font-family: inherit;
    font-size: 12px;
    font-weight: 560;
    line-height: 1;
    padding: 7px 12px;
    cursor: pointer;
  }
  html[data-appearance="dark"] [data-biu="date-range-picker"] {
    --biu-drp-bg: #1d1d20;
    --biu-drp-subtle: var(--biu-color-hover, rgba(255, 255, 255, 0.07));
    --biu-drp-border: rgba(255, 255, 255, 0.14);
    --biu-drp-text: rgba(255, 255, 255, 0.92);
    --biu-drp-muted: rgba(255, 255, 255, 0.56);
  }
  html[data-appearance="dark"] [data-biu="date-range-trigger"]:hover:not(:disabled) {
    border-color: rgba(255, 255, 255, 0.28);
  }
  html[data-appearance="dark"] [data-biu="date-range-popup"] {
    background: #1d1d20;
    color: rgba(255, 255, 255, 0.92);
    box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.12), 0 18px 42px -10px rgba(0, 0, 0, 0.6);
  }
  html[data-appearance="dark"] [data-biu="date-range-presets"] {
    border-right-color: rgba(255, 255, 255, 0.08);
    background: rgba(255, 255, 255, 0.02);
  }
  html[data-appearance="dark"] [data-biu="date-range-preset-heading"],
  html[data-appearance="dark"] [data-biu="date-range-footer"] {
    color: rgba(255, 255, 255, 0.56);
    border-top-color: rgba(255, 255, 255, 0.08);
  }
  html[data-appearance="dark"] [data-biu="date-range-preset"]:hover {
    background: rgba(255, 255, 255, 0.08);
  }
  html[data-appearance="dark"] [data-biu="date-range-preset"][data-active],
  html[data-appearance="dark"] [data-biu="date-range-done"] {
    background: #f4f4f5;
    color: #141416;
  }
  @media (prefers-reduced-motion: reduce) {
    [data-biu="date-range-popup"] {
      transition: none;
    }
  }
}
@layer components.biu-theme {
  html[data-biu-theme="comic"] [data-biu="date-range-preset"][data-active],
  html[data-biu-theme="comic"] [data-biu="date-range-done"] {
    background: #ffe05a;
    color: #171717;
    box-shadow: inset 0 0 0 2px #171717;
  }
  html[data-biu-theme="comic"][data-appearance="dark"] [data-biu="date-range-preset"][data-active],
  html[data-biu-theme="comic"][data-appearance="dark"] [data-biu="date-range-done"] {
    background: #ffe05a;
    color: #171717;
    box-shadow: inset 0 0 0 2px #f5edc8;
  }
}
`;

export function DateRangePicker({
  label,
  placeholder = 'Select date range',
  value,
  defaultValue,
  onChange,
  presets = DEFAULT_DATE_RANGE_PRESETS,
  minDate,
  maxDate,
  locale = 'en-US',
  disabled = false,
  clearable = true,
  align = 'start',
  className,
  style,
}: DateRangePickerProps) {
  const [internal, setInternal] = useState<DateRange>(defaultValue ?? { start: null, end: null });
  const [open, setOpen] = useState(false);
  const current = value ?? internal;
  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  const formatter = useMemo(
    () => new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric', year: 'numeric' }),
    [locale],
  );

  const displayText = useMemo(() => {
    if (current.start && current.end) {
      return `${formatter.format(current.start)} – ${formatter.format(current.end)}`;
    }
    if (current.start) {
      return `${formatter.format(current.start)} – …`;
    }
    return placeholder;
  }, [current, formatter, placeholder]);

  const minDay = minDate ? startOfDay(minDate).getTime() : -Infinity;
  const maxDay = maxDate ? startOfDay(maxDate).getTime() : Infinity;
  const presetOptions = open && !disabled ? presets.map((preset) => {
    const range = preset.getRange();
    const start = range.start ? startOfDay(range.start).getTime() : null;
    const end = range.end ? startOfDay(range.end).getTime() : null;
    const allowed = (start === null || (start >= minDay && start <= maxDay))
      && (end === null || (end >= minDay && end <= maxDay))
      && (start === null || end === null || start <= end);
    const active = Boolean(
      range.start && range.end && current.start && current.end
      && toDateKey(range.start) === toDateKey(current.start)
      && toDateKey(range.end) === toDateKey(current.end),
    );
    return { ...preset, range, allowed, active };
  }) : [];

  const commit = (next: DateRange) => {
    if (disabled) return;
    if (value === undefined) setInternal(next);
    onChange?.(next);
  };

  const handleCalendarChange = (val: CalendarValue) => {
    if (!val || val instanceof Date || Array.isArray(val)) return;
    commit(val);
  };

  const dayCount = useMemo(() => {
    if (!current.start || !current.end) return null;
    const ms = Math.abs(startOfDay(current.end).getTime() - startOfDay(current.start).getTime());
    return Math.round(ms / 86_400_000) + 1;
  }, [current]);

  const hasSelection = Boolean(current.start || current.end);

  return (
    <>
      <style href="biu-date-range-picker-v1" precedence="default">
        {css}
      </style>
      <div data-biu="date-range-picker" className={className} style={style}>
        {label && <span data-biu="date-range-label">{label}</span>}
        <Primitive.Root open={open && !disabled} onOpenChange={(next) => setOpen(next && !disabled)}>
          <div data-biu="date-range-trigger-row">
            <Primitive.Trigger
              disabled={disabled}
              data-biu="date-range-trigger"
              data-empty={!hasSelection || undefined}
              aria-label={label ? `${label}: ${displayText}` : displayText}
            >
              <span data-biu="date-range-icon" aria-hidden="true">
                <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="3" width="12" height="11" rx="2" />
                  <path d="M5 1.8v2.4M11 1.8v2.4M2 6.5h12" />
                </svg>
              </span>
              <span data-biu="date-range-text">{displayText}</span>
            </Primitive.Trigger>
            {clearable && hasSelection && !disabled && (
              <button
                type="button"
                data-biu="date-range-clear"
                aria-label="Clear date range"
                onClick={(e) => {
                  e.stopPropagation();
                  commit({ start: null, end: null });
                }}
              >
                ×
              </button>
            )}
          </div>
          <Primitive.Portal>
            <Primitive.Positioner data-biu="date-range-positioner" side="bottom" align={align} sideOffset={6}>
              <Primitive.Popup data-biu="date-range-popup">
                <div data-biu="date-range-body">
                  {presets.length > 0 && (
                    <div data-biu="date-range-presets" role="group" aria-label="Date range presets">
                      <span data-biu="date-range-preset-heading">Quick range</span>
                      {presetOptions.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          data-biu="date-range-preset"
                          data-active={preset.active || undefined}
                          disabled={!preset.allowed}
                          onClick={() => {
                            commit(preset.range);
                            setOpen(false);
                          }}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  )}
                  <div data-biu="date-range-calendar-wrap">
                    <Calendar
                      mode="range"
                      value={current}
                      onChange={handleCalendarChange}
                      minDate={minDate}
                      maxDate={maxDate}
                      locale={locale}
                    />
                  </div>
                </div>
                <div data-biu="date-range-footer">
                  <span>
                    {dayCount
                      ? `${dayCount} ${dayCount === 1 ? 'day' : 'days'} selected`
                      : current.start
                        ? 'Select an end date'
                        : 'Pick start and end dates'}
                  </span>
                  <button
                    type="button"
                    data-biu="date-range-done"
                    onClick={() => setOpen(false)}
                  >
                    Apply
                  </button>
                </div>
              </Primitive.Popup>
            </Primitive.Positioner>
          </Primitive.Portal>
        </Primitive.Root>
      </div>
    </>
  );
}
