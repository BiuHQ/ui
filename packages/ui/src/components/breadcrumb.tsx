'use client';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Popover as BasePopover } from '@base-ui/react/popover';

export type BreadcrumbItem = {
  label: React.ReactNode;
  /** Plain text fallback used for hover title when label is truncated or custom JSX. */
  title?: string;
  href?: string;
  icon?: React.ReactNode;
  onClick?: (event: React.MouseEvent) => void;
  current?: boolean;
};

export type BreadcrumbVariant = 'default' | 'pill' | 'bar';

export type BreadcrumbProps = Omit<React.ComponentProps<'nav'>, 'children'> & {
  items: BreadcrumbItem[];
  separator?: React.ReactNode;
  /** Maximum visible items before folding middle ancestors behind an ellipsis. */
  maxItems?: number;
  /** 'menu' opens a popover of hidden ancestors (BeUI/AffectUI style); 'expand' unfolds inline. */
  collapseBehavior?: 'menu' | 'expand';
  variant?: BreadcrumbVariant;
  /** Max pixel width per segment before truncating with ellipsis (defaults to 180). */
  maxItemWidth?: number;
  expandLabel?: string;
};

const defaultSeparator = (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m6 4 4 4-4 4" />
  </svg>
);

function CollapsedAncestorsMenu({
  hiddenItems,
  expandLabel,
  onExpandInline,
}: {
  hiddenItems: { item: BreadcrumbItem; index: number }[];
  expandLabel: string;
  onExpandInline: () => void;
}) {
  const [open, setOpen] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const hlRef = useRef<HTMLSpanElement>(null);
  const readyRef = useRef(false);
  const targetRef = useRef<HTMLElement | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
  }, []);

  const moveHl = useCallback((el: HTMLElement | null) => {
    const hl = hlRef.current;
    const list = listRef.current;
    if (!hl || !list) return;
    if (!el) {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      targetRef.current = null;
      delete hl.dataset.visible;
      readyRef.current = false;
      delete hl.dataset.ready;
      return;
    }
    if (targetRef.current === el) return;
    targetRef.current = el;
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const currentHl = hlRef.current;
      const currentList = listRef.current;
      if (!currentHl || !currentList || targetRef.current !== el || !el.isConnected) return;
      const lr = currentList.getBoundingClientRect();
      const ir = el.getBoundingClientRect();
      currentHl.style.transform = `translateY(${ir.top - lr.top}px)`;
      currentHl.style.height = `${ir.height}px`;
      currentHl.dataset.visible = '';
      if (!readyRef.current) {
        requestAnimationFrame(() => {
          if (hlRef.current && hlRef.current.dataset.visible !== undefined) {
            readyRef.current = true;
            hlRef.current.dataset.ready = '';
          }
        });
      }
    });
  }, []);

  return (
    <BasePopover.Root open={open} onOpenChange={setOpen}>
      <BasePopover.Trigger
        render={
          <button
            type="button"
            data-biu="breadcrumb-ellipsis"
            aria-label={expandLabel}
            title={expandLabel}
          >
            ···
          </button>
        }
      />
      <BasePopover.Portal>
        <BasePopover.Positioner data-biu="breadcrumb-positioner" side="bottom" align="start" sideOffset={6}>
          <BasePopover.Popup data-biu="breadcrumb-popover" aria-label="Hidden path segments">
            <div
              ref={listRef}
              data-biu="breadcrumb-menu"
              onPointerMove={(e) => {
                const target = (e.target as HTMLElement).closest<HTMLElement>('[data-biu="breadcrumb-menu-item"]');
                if (target) moveHl(target);
              }}
              onPointerLeave={() => moveHl(null)}
            >
              <span ref={hlRef} data-biu="breadcrumb-menu-hl" aria-hidden="true" />
              {hiddenItems.map(({ item, index }) => {
                const labelText = item.title ?? (typeof item.label === 'string' ? item.label : undefined);
                if (item.href) {
                  return (
                    <a
                      key={index}
                      href={item.href}
                      data-biu="breadcrumb-menu-item"
                      title={labelText}
                      onFocus={(e) => moveHl(e.currentTarget)}
                      onClick={(e) => {
                        item.onClick?.(e);
                        setOpen(false);
                      }}
                    >
                      {item.icon && <span data-biu="breadcrumb-icon" aria-hidden="true">{item.icon}</span>}
                      <span>{item.label}</span>
                    </a>
                  );
                }
                return (
                  <button
                    key={index}
                    type="button"
                    data-biu="breadcrumb-menu-item"
                    title={labelText}
                    onFocus={(e) => moveHl(e.currentTarget)}
                    onClick={(e) => {
                      item.onClick?.(e);
                      if (!item.onClick) onExpandInline();
                      setOpen(false);
                    }}
                  >
                    {item.icon && <span data-biu="breadcrumb-icon" aria-hidden="true">{item.icon}</span>}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  );
}

export function Breadcrumb({
  items,
  separator,
  maxItems,
  collapseBehavior = 'menu',
  variant = 'default',
  maxItemWidth = 180,
  expandLabel = 'Show hidden path segments',
  className,
  style,
  'aria-label': ariaLabel = 'Breadcrumb',
  ...props
}: BreadcrumbProps) {
  const [expanded, setExpanded] = useState(false);

  const shouldCollapse =
    !expanded && maxItems !== undefined && maxItems >= 2 && items.length > maxItems;

  const hiddenMiddle = shouldCollapse
    ? items.slice(1, items.length - (maxItems - 1)).map((item, i) => ({ item, index: i + 1 }))
    : [];

  const displayed: ({ kind: 'item'; item: BreadcrumbItem; index: number } | { kind: 'ellipsis' })[] =
    shouldCollapse
      ? [
          { kind: 'item', item: items[0], index: 0 },
          { kind: 'ellipsis' },
          ...items.slice(-(maxItems - 1)).map((item, offset) => ({
            kind: 'item' as const,
            item,
            index: items.length - (maxItems - 1) + offset,
          })),
        ]
      : items.map((item, index) => ({ kind: 'item', item, index }));

  return (
    <>
      <style href="biu-breadcrumb-v1" precedence="default">
        {css}
      </style>
      <nav
        data-biu="breadcrumb"
        data-variant={variant}
        aria-label={ariaLabel}
        className={className}
        style={{ ...({ '--bc-max-w': `${maxItemWidth}px` } as React.CSSProperties), ...style }}
        {...props}
      >
        <ol data-biu="breadcrumb-list">
          {displayed.map((entry, idx) => {
            const isLast = idx === displayed.length - 1;
            if (entry.kind === 'ellipsis') {
              return (
                <li key="ellipsis" data-biu="breadcrumb-item">
                  {collapseBehavior === 'menu' ? (
                    <CollapsedAncestorsMenu
                      hiddenItems={hiddenMiddle}
                      expandLabel={expandLabel}
                      onExpandInline={() => setExpanded(true)}
                    />
                  ) : (
                    <button
                      type="button"
                      data-biu="breadcrumb-ellipsis"
                      aria-label={expandLabel}
                      title={expandLabel}
                      onClick={() => setExpanded(true)}
                    >
                      ···
                    </button>
                  )}
                  <span data-biu="breadcrumb-sep" aria-hidden="true">
                    {separator ?? defaultSeparator}
                  </span>
                </li>
              );
            }
            const { item, index } = entry;
            const isCurrent = item.current ?? isLast;
            const hoverTitle = item.title ?? (typeof item.label === 'string' ? item.label : undefined);
            return (
              <li key={`${index}-${hoverTitle ?? ''}`} data-biu="breadcrumb-item">
                {isCurrent ? (
                  <span data-biu="breadcrumb-current" aria-current="page" title={hoverTitle}>
                    {item.icon && <span data-biu="breadcrumb-icon" aria-hidden="true">{item.icon}</span>}
                    <span data-biu="breadcrumb-label">{item.label}</span>
                  </span>
                ) : item.href ? (
                  <a
                    data-biu="breadcrumb-link"
                    href={item.href}
                    title={hoverTitle}
                    onClick={item.onClick}
                  >
                    {item.icon && <span data-biu="breadcrumb-icon" aria-hidden="true">{item.icon}</span>}
                    <span data-biu="breadcrumb-label">{item.label}</span>
                  </a>
                ) : item.onClick ? (
                  <button
                    type="button"
                    data-biu="breadcrumb-link"
                    title={hoverTitle}
                    onClick={item.onClick}
                  >
                    {item.icon && <span data-biu="breadcrumb-icon" aria-hidden="true">{item.icon}</span>}
                    <span data-biu="breadcrumb-label">{item.label}</span>
                  </button>
                ) : (
                  <span data-biu="breadcrumb-text" title={hoverTitle}>
                    {item.icon && <span data-biu="breadcrumb-icon" aria-hidden="true">{item.icon}</span>}
                    <span data-biu="breadcrumb-label">{item.label}</span>
                  </span>
                )}
                {!isLast && (
                  <span data-biu="breadcrumb-sep" aria-hidden="true">
                    {separator ?? defaultSeparator}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}

const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
@layer components.biu-base {
[data-biu="breadcrumb-positioner"]{z-index:var(--biu-breadcrumb-z-index, 60)}
[data-biu="breadcrumb"]{
  --bc-fg:var(--biu-color-text, #141416);
  --bc-muted:var(--biu-color-supporting, rgba(20,20,22,.56));
  --bc-hover:var(--biu-color-hover, rgba(20,20,22,.055));
  --bc-surface:var(--biu-color-surface, #fff);
  --bc-focus:var(--biu-color-focus, rgba(0,96,226,.7));
  --bc-max-w:180px;
  font:400 13px/20px var(--biu-font-sans, Inter,InterVariable,ui-sans-serif,system-ui,sans-serif);
}
[data-biu="breadcrumb"] *{box-sizing:border-box}
[data-biu="breadcrumb"][data-variant="bar"]{
  display:inline-flex;padding:6px 12px;border-radius:10px;
  background:rgba(20,20,22,.028);box-shadow:inset 0 0 0 .5px rgba(20,20,22,.09);
}
[data-biu="breadcrumb-list"]{
  display:flex;align-items:center;flex-wrap:wrap;gap:4px;margin:0;padding:0;list-style:none;
}
[data-biu="breadcrumb-item"]{
  display:inline-flex;align-items:center;gap:4px;min-width:0;
  animation:biu-bc-in 200ms cubic-bezier(.22,1,.36,1) both;
}
@keyframes biu-bc-in{
  from{opacity:0;transform:translateX(-4px)}
  to{opacity:1;transform:none}
}
[data-biu="breadcrumb-link"],[data-biu="breadcrumb-text"],[data-biu="breadcrumb-current"]{
  display:inline-flex;align-items:center;gap:5px;min-width:0;border-radius:6px;
  padding:2px 6px;margin:-2px -3px;text-decoration:none;border:0;background:transparent;
  font:inherit;
}
[data-biu="breadcrumb"][data-variant="pill"] [data-biu="breadcrumb-link"]{
  padding:2px 8px;margin:0;border-radius:999px;background:rgba(20,20,22,.045);
}
[data-biu="breadcrumb"][data-variant="pill"] [data-biu="breadcrumb-current"]{
  padding:2px 9px;margin:0;border-radius:999px;background:var(--bc-surface);
  box-shadow:0 0 0 .5px rgba(20,20,22,.1),0 1px 2px rgba(20,20,22,.05);
}
[data-biu="breadcrumb-label"]{
  max-width:var(--bc-max-w);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;
}
[data-biu="breadcrumb-link"]{
  color:var(--bc-muted);cursor:pointer;
  transition:color 150ms ease,background-color 150ms ease,transform 120ms ease;
}
[data-biu="breadcrumb-link"]:hover{color:var(--bc-fg);background:var(--bc-hover)}
[data-biu="breadcrumb-link"]:active{transform:scale(.98)}
[data-biu="breadcrumb-link"]:focus-visible,[data-biu="breadcrumb-ellipsis"]:focus-visible{
  outline:2px solid var(--bc-focus);outline-offset:1px;
}
[data-biu="breadcrumb-text"]{color:var(--bc-muted)}
[data-biu="breadcrumb-current"]{color:var(--bc-fg);font-weight:550}
[data-biu="breadcrumb-icon"]{display:inline-grid;place-items:center;width:14px;height:14px;flex:none;opacity:.75}
[data-biu="breadcrumb-icon"] svg{width:14px;height:14px}
[data-biu="breadcrumb-sep"]{
  display:inline-grid;place-items:center;color:var(--bc-muted);opacity:.5;font-size:12px;user-select:none;
}
[data-biu="breadcrumb-sep"] svg{width:13px;height:13px}
[data-biu="breadcrumb-ellipsis"]{
  display:inline-grid;place-items:center;height:22px;min-width:24px;padding:0 5px;border:0;
  border-radius:6px;background:transparent;color:var(--bc-muted);cursor:pointer;
  font:600 12px/1 var(--biu-font-sans, Inter,system-ui,sans-serif);
  transition:color 150ms ease,background-color 150ms ease;
}
[data-biu="breadcrumb-ellipsis"]:hover{background:var(--bc-hover);color:var(--bc-fg)}

[data-biu="breadcrumb-popover"]{
  min-width:160px;max-width:240px;padding:4px;border-radius:10px;
  background:var(--biu-color-surface, #fff);color:var(--biu-color-text, #141416);
  box-shadow:0 0 0 .5px rgba(20,20,22,.1),0 10px 28px -8px rgba(20,20,22,.18);
  font:400 12.5px/18px var(--biu-font-sans, Inter,system-ui,sans-serif);
  outline:none;transform-origin:var(--transform-origin);
  transition:opacity 150ms ease,transform 180ms cubic-bezier(.22,1,.36,1);
}
[data-biu="breadcrumb-popover"][data-starting-style],
[data-biu="breadcrumb-popover"][data-ending-style]{opacity:0;transform:scale(.95) translateY(-2px)}
[data-biu="breadcrumb-menu"]{position:relative;display:flex;flex-direction:column}
[data-biu="breadcrumb-menu-hl"]{
  position:absolute;top:0;left:0;right:0;z-index:0;border-radius:7px;
  background:var(--biu-color-hover, rgba(20,20,22,.055));pointer-events:none;opacity:0;
}
[data-biu="breadcrumb-menu-hl"][data-visible]{opacity:1}
[data-biu="breadcrumb-menu-hl"][data-ready]{
  transition:transform 200ms cubic-bezier(.22,1,.36,1),height 200ms cubic-bezier(.22,1,.36,1),opacity 100ms ease;
}
[data-biu="breadcrumb-menu-item"]{
  position:relative;z-index:1;display:flex;align-items:center;gap:7px;width:100%;
  min-height:28px;padding:5px 8px;border:0;border-radius:7px;background:transparent;
  color:inherit;font:inherit;text-align:left;text-decoration:none;cursor:pointer;
}
[data-biu="breadcrumb-menu-item"] span:last-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}

@media(prefers-reduced-motion:reduce){
  [data-biu="breadcrumb-item"]{animation:none!important}
  [data-biu="breadcrumb-popover"],[data-biu="breadcrumb-menu-hl"],[data-biu="breadcrumb-link"]{transition:none!important}
}
}
`;
