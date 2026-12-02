'use client';
import React, { useEffect, useState, type CSSProperties } from 'react';
import { Popover as Primitive } from '@base-ui/react/popover';

export type ColorSwatch = {
  /** Hex color string (e.g. `'#18181b'`). */
  hex: string;
  /** Accessible name for the swatch button. */
  name: string;
};

export type ColorPickerProps = {
  /** Optional field label rendered above the color trigger. */
  label?: string;
  /** Controlled 6-digit hex color string (e.g. `'#2563eb'`). */
  value?: string;
  /** Uncontrolled initial hex color. Defaults to `'#18181b'`. */
  defaultValue?: string;
  /** Fired whenever a valid hex color is chosen or typed. */
  onChange?: (hex: string) => void;
  /** Curated palette swatches shown inside the popover. Defaults to `DEFAULT_COLOR_SWATCHES`. */
  swatches?: readonly ColorSwatch[];
  /** Shows the live WCAG contrast ratio against pure white (`#ffffff`). Defaults to `true`. */
  showContrast?: boolean;
  /** Disables opening the popover and modifying the color. */
  disabled?: boolean;
  /** Horizontal alignment of the popover relative to the trigger. Defaults to `'start'`. */
  align?: 'start' | 'center' | 'end';
  /** Additional CSS class name applied to the picker wrapper. */
  className?: string;
  /** Inline style overrides applied to the picker wrapper. */
  style?: CSSProperties;
};

export const DEFAULT_COLOR_SWATCHES: readonly ColorSwatch[] = [
  { hex: '#18181b', name: 'Charcoal Ink' },
  { hex: '#3f3f46', name: 'Graphite' },
  { hex: '#2563eb', name: 'Cobalt Blue' },
  { hex: '#0284c7', name: 'Cerulean' },
  { hex: '#0d9488', name: 'Teal' },
  { hex: '#16a34a', name: 'Emerald' },
  { hex: '#ca8a04', name: 'Ochre' },
  { hex: '#ea580c', name: 'Terracotta' },
  { hex: '#dc2626', name: 'Signal Red' },
  { hex: '#e11d48', name: 'Crimson' },
  { hex: '#4f46e5', name: 'Indigo' },
  { hex: '#f8f8f7', name: 'Warm Paper' },
];

function normalizeHex(raw: string): string | null {
  const clean = raw.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{6}$/.test(clean)) return `#${clean.toLowerCase()}`;
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    const [r, g, b] = clean.split('');
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return null;
}

function luminance(hex: string): number {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const linear = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
@layer components.biu-base {
  [data-biu="color-picker"] {
    --biu-cp-bg: var(--biu-color-surface, #ffffff);
    --biu-cp-border: var(--biu-color-border, rgba(20, 20, 22, 0.13));
    --biu-cp-text: var(--biu-color-text, rgba(20, 20, 22, 0.92));
    --biu-cp-muted: var(--biu-color-supporting, rgba(20, 20, 22, 0.56));
    display: inline-flex;
    flex-direction: column;
    gap: 6px;
    color: var(--biu-cp-text);
    font-family: var(--biu-font-sans, Inter, InterVariable, ui-sans-serif, system-ui, sans-serif);
  }
  [data-biu="color-picker-label"] {
    font-size: 12.5px;
    font-weight: 560;
  }
  [data-biu="color-picker-trigger"] {
    display: inline-flex;
    align-items: center;
    gap: 9px;
    height: 36px;
    padding: 0 11px;
    border-radius: var(--biu-radius-control, 10px);
    border: 1px solid var(--biu-cp-border);
    background: var(--biu-cp-bg);
    color: var(--biu-cp-text);
    font: 540 13px/1 var(--biu-font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
    cursor: pointer;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
  }
  [data-biu="color-picker-trigger"]:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
  [data-biu="color-picker-trigger"]:focus-visible {
    outline: 2px solid var(--biu-color-focus, rgba(0, 96, 226, 0.72));
    outline-offset: 2px;
  }
  [data-biu="color-picker-chip"] {
    width: 18px;
    height: 18px;
    border-radius: 6px;
    border: 1px solid rgba(20, 20, 22, 0.18);
    flex: none;
  }
  [data-biu="color-picker-ratio"] {
    margin-left: 4px;
    font-family: var(--biu-font-sans, Inter, sans-serif);
    font-size: 11px;
    font-weight: 600;
    padding: 2px 6px;
    border-radius: 999px;
    background: rgba(20, 20, 22, 0.06);
    color: var(--biu-cp-muted);
  }
  [data-biu="color-picker-positioner"] {
    z-index: 1000;
    outline: 0;
  }
  [data-biu="color-picker-popup"] {
    box-sizing: border-box;
    width: 264px;
    padding: 13px;
    border-radius: 16px;
    background: var(--biu-color-surface, #ffffff);
    color: var(--biu-color-text, rgba(20, 20, 22, 0.92));
    box-shadow: var(--biu-shadow-popup, 0 0 0 0.5px rgba(0, 0, 0, 0.1), 0 16px 36px -10px rgba(0, 0, 0, 0.2));
    display: flex;
    flex-direction: column;
    gap: 11px;
    font-family: var(--biu-font-sans, Inter, InterVariable, ui-sans-serif, system-ui, sans-serif);
  }
  [data-biu="color-picker-preview"] {
    height: 44px;
    border-radius: 10px;
    border: 1px solid rgba(20, 20, 22, 0.12);
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    padding: 6px 9px;
    font-size: 11px;
    font-weight: 620;
    font-family: var(--biu-font-mono, ui-monospace, monospace);
  }
  [data-biu="color-picker-grid"] {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: 7px;
  }
  [data-biu="color-picker-swatch"] {
    width: 100%;
    aspect-ratio: 1;
    border-radius: 8px;
    border: 1.5px solid rgba(20, 20, 22, 0.16);
    cursor: pointer;
    padding: 0;
    transition: transform 120ms ease;
  }
  [data-biu="color-picker-swatch"]:hover {
    transform: scale(1.08);
  }
  [data-biu="color-picker-swatch"][data-active] {
    outline: 2px solid #18181b;
    outline-offset: 2px;
  }
  [data-biu="color-picker-input-row"] {
    display: flex;
    gap: 6px;
    align-items: center;
  }
  [data-biu="color-picker-native"] {
    width: 32px;
    height: 32px;
    padding: 0;
    border: 1px solid rgba(20, 20, 22, 0.16);
    border-radius: 8px;
    background: transparent;
    cursor: pointer;
    flex: none;
  }
  [data-biu="color-picker-hex"] {
    flex: 1;
    min-width: 0;
    height: 32px;
    padding: 0 9px;
    border-radius: 8px;
    border: 1px solid rgba(20, 20, 22, 0.14);
    background: transparent;
    color: inherit;
    font: 540 12.5px/1 var(--biu-font-mono, ui-monospace, monospace);
  }
  [data-biu="color-picker-copy"] {
    height: 32px;
    padding: 0 9px;
    border-radius: 8px;
    border: 1px solid rgba(20, 20, 22, 0.14);
    background: transparent;
    color: inherit;
    font-family: inherit;
    font-size: 11.5px;
    font-weight: 560;
    line-height: 1;
    cursor: pointer;
  }
  html[data-appearance="dark"] [data-biu="color-picker"] {
    --biu-cp-bg: #1d1d20;
    --biu-cp-border: rgba(255, 255, 255, 0.14);
    --biu-cp-text: rgba(255, 255, 255, 0.92);
    --biu-cp-muted: rgba(255, 255, 255, 0.58);
  }
  html[data-appearance="dark"] [data-biu="color-picker-ratio"] {
    background: rgba(255, 255, 255, 0.09);
  }
  html[data-appearance="dark"] [data-biu="color-picker-popup"] {
    background: #1d1d20;
    color: rgba(255, 255, 255, 0.92);
    box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.12), 0 18px 40px -10px rgba(0, 0, 0, 0.65);
  }
  html[data-appearance="dark"] [data-biu="color-picker-swatch"][data-active] {
    outline-color: #f4f4f5;
  }
  html[data-appearance="dark"] [data-biu="color-picker-hex"],
  html[data-appearance="dark"] [data-biu="color-picker-copy"],
  html[data-appearance="dark"] [data-biu="color-picker-native"] {
    border-color: rgba(255, 255, 255, 0.16);
  }
}
`;

export function ColorPicker({
  label,
  value,
  defaultValue = '#18181b',
  onChange,
  swatches = DEFAULT_COLOR_SWATCHES,
  showContrast = true,
  disabled = false,
  align = 'start',
  className,
  style,
}: ColorPickerProps) {
  const [internal, setInternal] = useState(() => normalizeHex(defaultValue) ?? '#18181b');
  const current = normalizeHex(value ?? internal) ?? '#18181b';
  const [draft, setDraft] = useState(current);
  const [syncedColor, setSyncedColor] = useState(current);
  const [open, setOpen] = useState(false);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  if (syncedColor !== current) {
    setSyncedColor(current);
    if (normalizeHex(draft) !== current) setDraft(current);
    setCopyStatus('idle');
  }

  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);
  useEffect(() => {
    if (copyStatus === 'idle') return;
    const timer = setTimeout(() => setCopyStatus('idle'), 1400);
    return () => clearTimeout(timer);
  }, [copyStatus]);

  const swatchLuminance = luminance(current);
  const ratio = 1.05 / (swatchLuminance + 0.05);
  const darkRatio = (swatchLuminance + 0.05) / (luminance('#141416') + 0.05);
  const textOnSwatch = ratio >= 4.5 && ratio >= darkRatio ? '#ffffff' : darkRatio >= 4.5 ? '#141416' : '#000000';

  const commit = (hex: string) => {
    if (disabled) return;
    const norm = normalizeHex(hex);
    if (!norm) return;
    if (value === undefined) setInternal(norm);
    setDraft(value === undefined ? norm : current);
    onChange?.(norm);
  };

  return (
    <>
      <style href="biu-color-picker-v1" precedence="default">
        {css}
      </style>
      <div data-biu="color-picker" className={className} style={style}>
        {label && <span data-biu="color-picker-label">{label}</span>}
        <Primitive.Root
          open={open && !disabled}
          onOpenChange={(next) => {
            setOpen(next && !disabled);
            if (!next) {
              setDraft(current);
              setCopyStatus('idle');
            }
          }}
        >
          <Primitive.Trigger
            disabled={disabled}
            data-biu="color-picker-trigger"
            aria-label={label ? `${label}: ${current}` : `Pick color ${current}`}
          >
            <span data-biu="color-picker-chip" style={{ background: current }} aria-hidden="true" />
            <span>{current.toUpperCase()}</span>
            {showContrast && (
              <span data-biu="color-picker-ratio" title={`${ratio.toFixed(1)}:1 contrast on white`}>
                {ratio.toFixed(1)}:1 on white{ratio >= 4.5 ? ' AA' : ''}
              </span>
            )}
          </Primitive.Trigger>
          <Primitive.Portal>
            <Primitive.Positioner data-biu="color-picker-positioner" side="bottom" align={align} sideOffset={6}>
              <Primitive.Popup data-biu="color-picker-popup" aria-label={label || 'Pick color'}>
                <div
                  data-biu="color-picker-preview"
                  style={{ background: current, color: textOnSwatch }}
                >
                  <span>{current.toUpperCase()}</span>
                  {showContrast && <span>{ratio.toFixed(1)}:1 on white</span>}
                </div>
                <div data-biu="color-picker-grid" role="group" aria-label="Color swatches">
                  {swatches.map((swatch) => {
                    const norm = normalizeHex(swatch.hex) ?? swatch.hex;
                    const active = norm === current;
                    return (
                      <button
                        key={swatch.hex}
                        type="button"
                        data-biu="color-picker-swatch"
                        data-active={active || undefined}
                        aria-label={swatch.name}
                        aria-pressed={active}
                        title={`${swatch.name} (${swatch.hex})`}
                        style={{ background: swatch.hex }}
                        onClick={() => commit(swatch.hex)}
                      />
                    );
                  })}
                </div>
                <div data-biu="color-picker-input-row">
                  <input
                    type="color"
                    aria-label="Native color spectrum"
                    data-biu="color-picker-native"
                    value={current}
                    onChange={(e) => commit(e.target.value)}
                  />
                  <input
                    type="text"
                    aria-label="Hex color value"
                    data-biu="color-picker-hex"
                    value={draft}
                    onChange={(e) => {
                      if (disabled) return;
                      setDraft(e.target.value);
                      const norm = normalizeHex(e.target.value);
                      if (norm) {
                        if (value === undefined) setInternal(norm);
                        onChange?.(norm);
                      }
                    }}
                  />
                  <button
                    type="button"
                    data-biu="color-picker-copy"
                    aria-live="polite"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(current);
                        setCopyStatus('copied');
                      } catch {
                        setCopyStatus('failed');
                      }
                    }}
                  >
                    {copyStatus === 'copied' ? 'Copied' : copyStatus === 'failed' ? 'Copy failed' : 'Copy'}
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
