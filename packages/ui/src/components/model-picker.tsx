'use client';
import React, { useEffect, useMemo, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { Popover as Primitive } from '@base-ui/react/popover';

export type ModelLatencyTier = 'fast' | 'balanced' | 'deep';

export type ModelOption = {
  /** Unique model identifier (e.g. `'claude-sonnet-4-6'`). */
  id: string;
  /** Human-readable model display name. */
  name: string;
  /** Model vendor or provider name (e.g. `'Anthropic'`, `'OpenAI'`, `'Google'`). */
  provider: string;
  /** Formatted context window label (e.g. `'200K'`, `'1M'`). */
  contextWindow: string;
  /** Speed and reasoning profile indicator. */
  latency?: ModelLatencyTier;
  /** Relative cost indicator (e.g. `'$'`, `'$$'`, `'$$$'`). */
  costTier?: '$' | '$$' | '$$$';
  /** Short capability tags (e.g. `['Vision', 'Tools', 'Reasoning']`). */
  capabilities?: readonly string[];
  /** Optional one-line description shown beneath the model name. */
  description?: string;
  /** Optional highlight badge (e.g. `'Recommended'`, `'New'`). */
  badge?: string;
};

export type ModelPickerProps = {
  /** Curated list of selectable AI models. Defaults to `DEFAULT_MODEL_OPTIONS`. */
  models?: readonly ModelOption[];
  /** Controlled selected model id. */
  value?: string;
  /** Uncontrolled initial selected model id. */
  defaultValue?: string;
  /** Fired whenever the user chooses a model. */
  onValueChange?: (modelId: string, model: ModelOption) => void;
  /** Enables the built-in live search input inside the popover. Defaults to `true`. */
  searchable?: boolean;
  /** Placeholder text when no model is selected. Defaults to `'Choose model'`. */
  placeholder?: string;
  /** Search input placeholder inside the popover. Defaults to `'Filter by model or provider…'`. */
  searchPlaceholder?: string;
  /** Trigger button density: `'sm'` (32px) or `'md'` (36px). Defaults to `'md'`. */
  size?: 'sm' | 'md';
  /** Disables opening and changing the model picker. */
  disabled?: boolean;
  /** Horizontal alignment of the dropdown popover. Defaults to `'start'`. */
  align?: 'start' | 'center' | 'end';
  /** Additional CSS class name applied to the trigger button. */
  className?: string;
  /** Inline style overrides applied to the trigger button. */
  style?: CSSProperties;
};

export const DEFAULT_MODEL_OPTIONS: readonly ModelOption[] = [
  {
    id: 'claude-sonnet-4-6',
    name: 'Claude Sonnet 4.6',
    provider: 'Anthropic',
    contextWindow: '200K',
    latency: 'balanced',
    costTier: '$$',
    capabilities: ['Tools', 'Code', 'Vision'],
    description: 'Balanced speed and coding accuracy for daily agent loops.',
    badge: 'Recommended',
  },
  {
    id: 'gpt-5-2',
    name: 'GPT-5.2',
    provider: 'OpenAI',
    contextWindow: '256K',
    latency: 'balanced',
    costTier: '$$',
    capabilities: ['Reasoning', 'Tools', 'JSON'],
    description: 'Strong multi-step synthesis and structured tool calling.',
  },
  {
    id: 'gemini-2-5-pro',
    name: 'Gemini 2.5 Pro',
    provider: 'Google',
    contextWindow: '1M',
    latency: 'deep',
    costTier: '$$',
    capabilities: ['1M Context', 'Multimodal', 'Code'],
    description: 'Long-context repository analysis and multimodal reasoning.',
  },
  {
    id: 'claude-haiku-4-5',
    name: 'Claude Haiku 4.5',
    provider: 'Anthropic',
    contextWindow: '200K',
    latency: 'fast',
    costTier: '$',
    capabilities: ['Low Latency', 'Routing'],
    description: 'Sub-second classification, extraction, and router tasks.',
  },
  {
    id: 'o3-mini',
    name: 'o3-mini',
    provider: 'OpenAI',
    contextWindow: '200K',
    latency: 'deep',
    costTier: '$',
    capabilities: ['Deep Reasoning', 'Math'],
    description: 'Compact chain-of-thought verification and eval grading.',
  },
];

const LATENCY_LABELS: Record<ModelLatencyTier, string> = {
  fast: 'Fast',
  balanced: 'Balanced',
  deep: 'Deep',
};

const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
@layer components.biu-base {
  [data-biu="model-picker-trigger"] {
    --biu-mp-bg: var(--biu-color-surface, #ffffff);
    --biu-mp-border: var(--biu-color-border, rgba(20, 20, 22, 0.13));
    --biu-mp-text: var(--biu-color-text, rgba(20, 20, 22, 0.92));
    --biu-mp-muted: var(--biu-color-supporting, rgba(20, 20, 22, 0.56));
    display: inline-flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    height: 36px;
    min-width: 218px;
    padding: 0 11px;
    border-radius: var(--biu-radius-control, 10px);
    border: 1px solid var(--biu-mp-border);
    background: var(--biu-mp-bg);
    color: var(--biu-mp-text);
    font: 500 13px/1 var(--biu-font-sans, Inter, InterVariable, ui-sans-serif, system-ui, sans-serif);
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
    cursor: pointer;
    transition: border-color 140ms ease, background-color 140ms ease;
  }
  [data-biu="model-picker-trigger"][data-size="sm"] {
    height: 32px;
    font-size: 12.5px;
    min-width: 192px;
  }
  [data-biu="model-picker-trigger"]:hover:not(:disabled) {
    border-color: rgba(20, 20, 22, 0.26);
  }
  [data-biu="model-picker-trigger"]:focus-visible {
    outline: 2px solid var(--biu-color-focus, rgba(0, 96, 226, 0.72));
    outline-offset: 2px;
  }
  [data-biu="model-picker-trigger"]:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
  [data-biu="model-picker-trigger-lead"] {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }
  [data-biu="model-picker-dot"] {
    width: 7px;
    height: 7px;
    border-radius: 999px;
    flex: none;
    background: #16a34a;
  }
  [data-biu="model-picker-dot"][data-latency="balanced"] {
    background: #2563eb;
  }
  [data-biu="model-picker-dot"][data-latency="deep"] {
    background: #d97706;
  }
  [data-biu="model-picker-name"] {
    font-weight: 580;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  [data-biu="model-picker-ctx"] {
    font-size: 11px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    padding: 2px 6px;
    border-radius: 999px;
    background: rgba(20, 20, 22, 0.06);
    color: var(--biu-mp-muted);
    flex: none;
  }
  [data-biu="model-picker-caret"] {
    color: var(--biu-mp-muted);
    display: inline-flex;
    flex: none;
  }
  [data-biu="model-picker-positioner"] {
    z-index: 1000;
    outline: 0;
  }
  [data-biu="model-picker-popup"] {
    box-sizing: border-box;
    width: 344px;
    max-width: min(92vw, 360px);
    border-radius: var(--biu-radius-panel, 16px);
    background: var(--biu-color-surface, #ffffff);
    color: var(--biu-color-text, rgba(20, 20, 22, 0.92));
    box-shadow: var(--biu-shadow-popup, 0 0 0 0.5px rgba(0, 0, 0, 0.1), 0 18px 40px -10px rgba(0, 0, 0, 0.2), 0 4px 12px -4px rgba(0, 0, 0, 0.08));
    font-family: var(--biu-font-sans, Inter, InterVariable, ui-sans-serif, system-ui, sans-serif);
    overflow: hidden;
    transform-origin: var(--transform-origin);
    transition: opacity 150ms cubic-bezier(0.22, 1, 0.36, 1), transform 150ms cubic-bezier(0.22, 1, 0.36, 1);
  }
  [data-biu="model-picker-popup"][data-starting-style],
  [data-biu="model-picker-popup"][data-ending-style] {
    opacity: 0;
    transform: translateY(-4px) scale(0.96);
  }
  [data-biu="model-picker-search-wrap"] {
    padding: 10px 10px 8px;
    border-bottom: 1px solid rgba(20, 20, 22, 0.08);
  }
  [data-biu="model-picker-search"] {
    width: 100%;
    height: 32px;
    padding: 0 10px;
    border-radius: 8px;
    border: 1px solid rgba(20, 20, 22, 0.12);
    background: rgba(20, 20, 22, 0.03);
    color: inherit;
    font-family: inherit;
    font-size: 12.5px;
    font-weight: 400;
    line-height: 1;
    box-sizing: border-box;
  }
  [data-biu="model-picker-search"]:focus {
    outline: 2px solid var(--biu-color-focus, rgba(0, 96, 226, 0.65));
    outline-offset: -1px;
    background: transparent;
  }
  [data-biu="model-picker-list"] {
    max-height: 320px;
    overflow: auto;
    padding: 6px;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  [data-biu="model-picker-group"] {
    padding: 6px 8px 3px;
    font-size: 10.5px;
    font-weight: 650;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--biu-color-supporting, rgba(20, 20, 22, 0.5));
  }
  [data-biu="model-picker-item"] {
    width: 100%;
    border: 0;
    border-radius: 10px;
    background: transparent;
    color: inherit;
    padding: 9px 10px;
    text-align: left;
    cursor: pointer;
    display: flex;
    flex-direction: column;
    gap: 4px;
    transition: background-color 120ms ease;
  }
  [data-biu="model-picker-item"]:hover {
    background: rgba(20, 20, 22, 0.045);
  }
  [data-biu="model-picker-item"][data-selected] {
    background: rgba(20, 20, 22, 0.075);
  }
  [data-biu="model-picker-item-top"] {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  [data-biu="model-picker-item-title"] {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    font-size: 13px;
    font-weight: 600;
  }
  [data-biu="model-picker-badge"] {
    font-size: 10px;
    font-weight: 650;
    padding: 1px 6px;
    border-radius: 999px;
    background: #18181b;
    color: #ffffff;
  }
  [data-biu="model-picker-specs"] {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 11px;
    font-variant-numeric: tabular-nums;
    color: var(--biu-color-supporting, rgba(20, 20, 22, 0.58));
  }
  [data-biu="model-picker-desc"] {
    font-size: 12px;
    line-height: 1.4;
    color: var(--biu-color-supporting, rgba(20, 20, 22, 0.6));
  }
  [data-biu="model-picker-caps"] {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    margin-top: 2px;
  }
  [data-biu="model-picker-cap"] {
    font-size: 10.5px;
    padding: 1px 6px;
    border-radius: 6px;
    background: rgba(20, 20, 22, 0.05);
    color: var(--biu-color-supporting, rgba(20, 20, 22, 0.66));
  }
  [data-biu="model-picker-empty"] {
    padding: 20px 12px;
    text-align: center;
    font-size: 12.5px;
    color: var(--biu-color-supporting, rgba(20, 20, 22, 0.55));
  }
  html[data-appearance="dark"] [data-biu="model-picker-trigger"] {
    --biu-mp-bg: #1d1d20;
    --biu-mp-border: rgba(255, 255, 255, 0.14);
    --biu-mp-text: rgba(255, 255, 255, 0.92);
    --biu-mp-muted: rgba(255, 255, 255, 0.58);
  }
  html[data-appearance="dark"] [data-biu="model-picker-trigger"]:hover:not(:disabled) {
    border-color: rgba(255, 255, 255, 0.28);
  }
  html[data-appearance="dark"] [data-biu="model-picker-ctx"] {
    background: rgba(255, 255, 255, 0.1);
  }
  html[data-appearance="dark"] [data-biu="model-picker-popup"] {
    background: #1d1d20;
    color: rgba(255, 255, 255, 0.92);
    box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.12), 0 18px 42px -10px rgba(0, 0, 0, 0.65);
  }
  html[data-appearance="dark"] [data-biu="model-picker-search-wrap"] {
    border-bottom-color: rgba(255, 255, 255, 0.08);
  }
  html[data-appearance="dark"] [data-biu="model-picker-search"] {
    border-color: rgba(255, 255, 255, 0.14);
    background: rgba(255, 255, 255, 0.05);
  }
  html[data-appearance="dark"] [data-biu="model-picker-group"],
  html[data-appearance="dark"] [data-biu="model-picker-specs"],
  html[data-appearance="dark"] [data-biu="model-picker-desc"],
  html[data-appearance="dark"] [data-biu="model-picker-empty"] {
    color: rgba(255, 255, 255, 0.58);
  }
  html[data-appearance="dark"] [data-biu="model-picker-item"]:hover {
    background: rgba(255, 255, 255, 0.06);
  }
  html[data-appearance="dark"] [data-biu="model-picker-item"][data-selected] {
    background: rgba(255, 255, 255, 0.1);
  }
  html[data-appearance="dark"] [data-biu="model-picker-badge"] {
    background: #f4f4f5;
    color: #141416;
  }
  html[data-appearance="dark"] [data-biu="model-picker-cap"] {
    background: rgba(255, 255, 255, 0.08);
    color: rgba(255, 255, 255, 0.72);
  }
  @media (prefers-reduced-motion: reduce) {
    [data-biu="model-picker-popup"] {
      transition: none;
    }
  }
}
`;

export function ModelPicker({
  models = DEFAULT_MODEL_OPTIONS,
  value,
  defaultValue,
  onValueChange,
  searchable = true,
  placeholder = 'Choose model',
  searchPlaceholder = 'Filter by model or provider…',
  size = 'md',
  disabled = false,
  align = 'start',
  className,
  style,
}: ModelPickerProps) {
  const [internalId, setInternalId] = useState<string>(defaultValue ?? models[0]?.id ?? '');
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [focusedId, setFocusedId] = useState<string | null>(null);

  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  const selectedId = value ?? internalId;
  const selected = models.find((m) => m.id === selectedId) ?? null;

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? models.filter(
          (m) =>
            m.name.toLowerCase().includes(q) ||
            m.provider.toLowerCase().includes(q) ||
            (m.description ?? '').toLowerCase().includes(q) ||
            (m.capabilities ?? []).some((c) => c.toLowerCase().includes(q)),
        )
      : models;

    const map = new Map<string, ModelOption[]>();
    for (const item of filtered) {
      const list = map.get(item.provider) ?? [];
      list.push(item);
      map.set(item.provider, list);
    }
    return Array.from(map.entries());
  }, [models, query]);
  const visibleModels = grouped.flatMap(([, list]) => list);
  const tabStop = visibleModels.find((model) => model.id === focusedId)
    ?? visibleModels.find((model) => model.id === selectedId) ?? visibleModels[0];

  const navigateOptions = (event: KeyboardEvent) => {
    if (event.nativeEvent.isComposing || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[data-biu="model-picker-item"]'));
    if (!buttons.length) return;
    const focused = buttons.indexOf(event.target as HTMLButtonElement);
    let next: number;
    switch (event.key) {
      case 'ArrowDown':
        next = Math.min(focused + 1, buttons.length - 1);
        break;
      case 'ArrowUp':
        next = focused < 0 ? buttons.length - 1 : Math.max(0, focused - 1);
        break;
      case 'Home':
      case 'End':
        if (focused < 0) return;
        next = event.key === 'Home' ? 0 : buttons.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    buttons[next].focus();
  };

  const choose = (model: ModelOption) => {
    if (disabled) return;
    if (value === undefined) setInternalId(model.id);
    onValueChange?.(model.id, model);
    setOpen(false);
    setQuery('');
    setFocusedId(null);
  };

  return (
    <>
      <style href="biu-model-picker-v1" precedence="default">
        {css}
      </style>
      <Primitive.Root
        open={open && !disabled}
        onOpenChange={(next) => {
          setOpen(next && !disabled);
          if (!next) {
            setQuery('');
            setFocusedId(null);
          }
        }}
      >
        <Primitive.Trigger
          disabled={disabled}
          data-biu="model-picker-trigger"
          data-size={size}
          className={className}
          style={style}
          aria-label={selected ? `Selected model: ${selected.name}` : placeholder}
        >
          <span data-biu="model-picker-trigger-lead">
            {selected && (
              <span
                data-biu="model-picker-dot"
                data-latency={selected.latency ?? 'balanced'}
                aria-hidden="true"
              />
            )}
            <span data-biu="model-picker-name">{selected ? selected.name : placeholder}</span>
            {selected && <span data-biu="model-picker-ctx">{selected.contextWindow}</span>}
          </span>
          <span data-biu="model-picker-caret" aria-hidden="true">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d="m4.5 6.5 3.5 3.5 3.5-3.5" />
            </svg>
          </span>
        </Primitive.Trigger>
        <Primitive.Portal>
          <Primitive.Positioner data-biu="model-picker-positioner" side="bottom" align={align} sideOffset={6}>
            <Primitive.Popup data-biu="model-picker-popup" onKeyDown={navigateOptions}>
              {searchable && (
                <div data-biu="model-picker-search-wrap">
                  <input
                    type="search"
                    data-biu="model-picker-search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={searchPlaceholder}
                    aria-label="Filter models"
                  />
                </div>
              )}
              <div data-biu="model-picker-list" role="listbox" aria-label="AI Models">
                {grouped.length === 0 ? (
                  <div data-biu="model-picker-empty">No models matching &ldquo;{query}&rdquo;</div>
                ) : (
                  grouped.map(([provider, list]) => (
                    <div key={provider}>
                      <div data-biu="model-picker-group">{provider}</div>
                      {list.map((model) => {
                        const isSelected = model.id === selectedId;
                        return (
                          <button
                            key={model.id}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            tabIndex={tabStop?.id === model.id ? 0 : -1}
                            data-biu="model-picker-item"
                            data-selected={isSelected || undefined}
                            onFocus={() => setFocusedId(model.id)}
                            onClick={() => choose(model)}
                          >
                            <div data-biu="model-picker-item-top">
                              <span data-biu="model-picker-item-title">
                                <span
                                  data-biu="model-picker-dot"
                                  data-latency={model.latency ?? 'balanced'}
                                  aria-hidden="true"
                                />
                                <span>{model.name}</span>
                                {model.badge && <span data-biu="model-picker-badge">{model.badge}</span>}
                              </span>
                              <span data-biu="model-picker-specs">
                                <span>{model.contextWindow}</span>
                                {model.latency && <span>· {LATENCY_LABELS[model.latency]}</span>}
                                {model.costTier && <span>· {model.costTier}</span>}
                              </span>
                            </div>
                            {model.description && <span data-biu="model-picker-desc">{model.description}</span>}
                            {model.capabilities && model.capabilities.length > 0 && (
                              <span data-biu="model-picker-caps">
                                {model.capabilities.map((cap) => (
                                  <span key={cap} data-biu="model-picker-cap">
                                    {cap}
                                  </span>
                                ))}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ))
                )}
              </div>
            </Primitive.Popup>
          </Primitive.Positioner>
        </Primitive.Portal>
      </Primitive.Root>
    </>
  );
}
