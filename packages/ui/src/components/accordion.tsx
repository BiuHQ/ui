'use client';
import React, { type CSSProperties, type ReactNode } from 'react';
import { Accordion as Primitive } from '@base-ui/react/accordion';

export type AccordionItemData = {
  /** Unique identifier for this accordion item. */
  value: string;
  /** Primary heading text displayed in the accordion trigger. */
  title: ReactNode;
  /** Optional muted secondary text beneath the title. */
  subtitle?: ReactNode;
  /** Optional leading icon rendered before the title. */
  icon?: ReactNode;
  /** Optional compact status badge displayed on the trailing side. */
  badge?: ReactNode;
  /** Expandable panel body rendered when the item is open. */
  content: ReactNode;
  /** Disables toggling for this item. */
  disabled?: boolean;
};

export type AccordionProps = {
  /** Ordered list of collapsible accordion items. */
  items: readonly AccordionItemData[];
  /** Allows multiple panels to remain expanded simultaneously. Defaults to `false`. */
  multiple?: boolean;
  /** Controlled array of currently expanded item values. */
  value?: string[];
  /** Uncontrolled initial array of expanded item values. */
  defaultValue?: string[];
  /** Fired whenever the set of expanded item values changes. */
  onValueChange?: (value: string[]) => void;
  /** Visual container style: `'default'` (hairline dividers), `'contained'` (bordered surface), or `'separated'` (distinct cards). Defaults to `'default'`. */
  variant?: 'default' | 'contained' | 'separated';
  /** Disables interaction across every item in the accordion. */
  disabled?: boolean;
  /** Additional CSS class name applied to the accordion root. */
  className?: string;
  /** Inline style overrides applied to the accordion root. */
  style?: CSSProperties;
};

const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
@layer components.biu-base {
  [data-biu="accordion"] {
    --biu-acc-bg: var(--biu-color-surface, #ffffff);
    --biu-acc-hover: var(--biu-color-hover, rgba(20, 20, 22, 0.03));
    --biu-acc-border: var(--biu-color-border, rgba(20, 20, 22, 0.1));
    --biu-acc-text: var(--biu-color-text, rgba(20, 20, 22, 0.92));
    --biu-acc-muted: var(--biu-color-supporting, rgba(20, 20, 22, 0.58));
    display: flex;
    flex-direction: column;
    width: 100%;
    color: var(--biu-acc-text);
    font-family: var(--biu-font-sans, Inter, InterVariable, ui-sans-serif, system-ui, sans-serif);
    box-sizing: border-box;
  }
  [data-biu="accordion"] *,
  [data-biu="accordion"] *::before,
  [data-biu="accordion"] *::after {
    box-sizing: border-box;
  }
  [data-biu="accordion"][data-variant="default"] [data-biu="accordion-item"] {
    border-bottom: 1px solid var(--biu-acc-border);
  }
  [data-biu="accordion"][data-variant="default"] [data-biu="accordion-item"]:first-child {
    border-top: 1px solid var(--biu-acc-border);
  }
  [data-biu="accordion"][data-variant="contained"] {
    background: var(--biu-acc-bg);
    border: 1px solid var(--biu-acc-border);
    border-radius: var(--biu-radius-panel, 12px);
    overflow: hidden;
  }
  [data-biu="accordion"][data-variant="contained"] [data-biu="accordion-item"] + [data-biu="accordion-item"] {
    border-top: 1px solid var(--biu-acc-border);
  }
  [data-biu="accordion"][data-variant="separated"] {
    gap: 8px;
  }
  [data-biu="accordion"][data-variant="separated"] [data-biu="accordion-item"] {
    background: var(--biu-acc-bg);
    border: 1px solid var(--biu-acc-border);
    border-radius: var(--biu-radius-panel, 12px);
    overflow: hidden;
  }
  [data-biu="accordion-header"] {
    margin: 0;
  }
  [data-biu="accordion-trigger"] {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 13px 16px;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
    transition: background-color var(--biu-duration-instant, 140ms) ease;
  }
  [data-biu="accordion"][data-variant="default"] [data-biu="accordion-trigger"] {
    padding-inline: 4px;
  }
  [data-biu="accordion-trigger"]:hover:not(:disabled) {
    background: var(--biu-acc-hover);
  }
  [data-biu="accordion-trigger"]:focus-visible {
    outline: 2px solid var(--biu-color-focus, rgba(0, 96, 226, 0.7));
    outline-offset: -2px;
    border-radius: 6px;
  }
  [data-biu="accordion-trigger"]:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
  [data-biu="accordion-lead"] {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    flex: 1;
  }
  [data-biu="accordion-icon"] {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    color: var(--biu-acc-muted);
  }
  [data-biu="accordion-titles"] {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  [data-biu="accordion-title"] {
    font-size: 14px;
    line-height: 20px;
    font-weight: 560;
    letter-spacing: -0.01em;
    color: var(--biu-acc-text);
  }
  [data-biu="accordion-subtitle"] {
    font-size: 12px;
    line-height: 17px;
    color: var(--biu-acc-muted);
  }
  [data-biu="accordion-meta"] {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    flex: none;
  }
  [data-biu="accordion-chevron"] {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 18px;
    height: 18px;
    color: var(--biu-acc-muted);
    transition: transform var(--biu-duration-quick, 180ms) var(--biu-ease-out, cubic-bezier(0.22, 1, 0.36, 1));
  }
  [data-biu="accordion-trigger"][data-panel-open] [data-biu="accordion-chevron"] {
    transform: rotate(180deg);
    color: var(--biu-acc-text);
  }
  [data-biu="accordion-panel"] {
    height: var(--accordion-panel-height);
    overflow: hidden;
    transition: height var(--biu-duration-standard, 220ms) var(--biu-ease-out, cubic-bezier(0.22, 1, 0.36, 1)), opacity var(--biu-duration-quick, 170ms) ease;
  }
  [data-biu="accordion-panel"][data-starting-style],
  [data-biu="accordion-panel"][data-ending-style] {
    height: 0;
    opacity: 0;
  }
  [data-biu="accordion-content"] {
    padding: 0 16px 14px;
    font-size: 13.5px;
    line-height: 1.6;
    color: var(--biu-acc-muted);
  }
  [data-biu="accordion"][data-variant="default"] [data-biu="accordion-content"] {
    padding-inline: 4px;
  }
  html[data-appearance="dark"] [data-biu="accordion"] {
    --biu-acc-bg: var(--biu-color-surface, #1d1d20);
    --biu-acc-hover: var(--biu-color-hover, rgba(255, 255, 255, 0.04));
    --biu-acc-border: rgba(255, 255, 255, 0.1);
    --biu-acc-text: rgba(255, 255, 255, 0.92);
    --biu-acc-muted: rgba(255, 255, 255, 0.62);
  }
  @media (prefers-reduced-motion: reduce) {
    [data-biu="accordion-panel"],
    [data-biu="accordion-chevron"] {
      transition: none;
    }
  }
}
`;

export function Accordion({
  items,
  multiple = false,
  value,
  defaultValue,
  onValueChange,
  variant = 'default',
  disabled = false,
  className,
  style,
}: AccordionProps) {
  return (
    <>
      <style href="biu-accordion-v1" precedence="default">
        {css}
      </style>
      <Primitive.Root
        data-biu="accordion"
        data-variant={variant}
        multiple={multiple}
        value={value}
        defaultValue={defaultValue}
        disabled={disabled}
        onValueChange={(next) => onValueChange?.(next.map(String))}
        className={className}
        style={style}
      >
        {items.map((item) => (
          <Primitive.Item
            key={item.value}
            value={item.value}
            disabled={item.disabled}
            data-biu="accordion-item"
          >
            <Primitive.Header data-biu="accordion-header">
              <Primitive.Trigger data-biu="accordion-trigger">
                <span data-biu="accordion-lead">
                  {item.icon && <span data-biu="accordion-icon" aria-hidden="true">{item.icon}</span>}
                  <span data-biu="accordion-titles">
                    <span data-biu="accordion-title">{item.title}</span>
                    {item.subtitle && <span data-biu="accordion-subtitle">{item.subtitle}</span>}
                  </span>
                </span>
                <span data-biu="accordion-meta">
                  {item.badge}
                  <span data-biu="accordion-chevron" aria-hidden="true">
                    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m4 6 4 4 4-4" />
                    </svg>
                  </span>
                </span>
              </Primitive.Trigger>
            </Primitive.Header>
            <Primitive.Panel data-biu="accordion-panel">
              <div data-biu="accordion-content">{item.content}</div>
            </Primitive.Panel>
          </Primitive.Item>
        ))}
      </Primitive.Root>
    </>
  );
}
