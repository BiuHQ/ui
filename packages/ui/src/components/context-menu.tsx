'use client';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ContextMenu as BaseContextMenu } from '@base-ui/react/context-menu';

export type ContextMenuItem =
  | { type: 'separator' }
  | { type: 'section'; label: string }
  | {
      type?: 'item' | 'checkbox' | 'radio';
      label: string;
      icon?: React.ReactNode;
      shortcut?: string;
      description?: string;
      checked?: boolean;
      danger?: boolean;
      disabled?: boolean;
      onSelect?: () => void;
    }
  | {
      type: 'submenu';
      label: string;
      icon?: React.ReactNode;
      disabled?: boolean;
      items: ContextMenuItem[];
    };

export type ContextMenuProps = {
  items: ContextMenuItem[];
  children: React.ReactNode;
  onOpenChange?: (open: boolean) => void;
  className?: string;
};

function ContextMenuList({ items }: { items: ContextMenuItem[] }) {
  const listRef = useRef<HTMLDivElement>(null);
  const hlRef = useRef<HTMLSpanElement>(null);
  const readyRef = useRef(false);
  const targetRef = useRef<HTMLElement | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
  }, []);

  const moveHighlight = useCallback((el: HTMLElement | null) => {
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
      const listRect = currentList.getBoundingClientRect();
      const itemRect = el.getBoundingClientRect();
      currentHl.style.transform = `translateY(${itemRect.top - listRect.top}px)`;
      currentHl.style.height = `${itemRect.height}px`;
      if (el.hasAttribute('data-danger')) currentHl.dataset.danger = '';
      else delete currentHl.dataset.danger;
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

  const hasCheckable = items.some((i) => i.type === 'checkbox' || i.type === 'radio');

  return (
    <div
      ref={listRef}
      data-biu="cm-list"
      onPointerMove={(e) => {
        const item = (e.target as HTMLElement).closest<HTMLElement>('[data-biu="cm-item"]');
        if (item && !item.hasAttribute('data-disabled')) moveHighlight(item);
      }}
      onPointerLeave={() => moveHighlight(null)}
    >
      <span ref={hlRef} data-biu="cm-highlight" aria-hidden="true" />
      {items.map((item, idx) => {
        if (item.type === 'separator') {
          return <BaseContextMenu.Separator key={`sep-${idx}`} data-biu="cm-sep" />;
        }
        if (item.type === 'section') {
          return (
            <div key={`sec-${idx}`} data-biu="cm-section">
              {item.label}
            </div>
          );
        }
        if (item.type === 'submenu') {
          return (
            <BaseContextMenu.SubmenuRoot key={`sub-${idx}`}>
              <BaseContextMenu.SubmenuTrigger
                data-biu="cm-item"
                disabled={item.disabled}
                onFocus={(e) => moveHighlight(e.currentTarget)}
              >
                {hasCheckable && <span data-biu="cm-gutter" aria-hidden="true" />}
                {item.icon && <span data-biu="cm-icon" aria-hidden="true">{item.icon}</span>}
                <span data-biu="cm-label">{item.label}</span>
                <svg data-biu="cm-chevron" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m6 4 4 4-4 4" />
                </svg>
              </BaseContextMenu.SubmenuTrigger>
              <BaseContextMenu.Portal>
                <BaseContextMenu.Positioner data-biu="cm-positioner" side="right" sideOffset={4} alignOffset={-4}>
                  <BaseContextMenu.Popup data-biu="cm-popup">
                    <ContextMenuList items={item.items} />
                  </BaseContextMenu.Popup>
                </BaseContextMenu.Positioner>
              </BaseContextMenu.Portal>
            </BaseContextMenu.SubmenuRoot>
          );
        }
        if (item.type === 'checkbox') {
          return (
            <BaseContextMenu.CheckboxItem
              key={`cb-${idx}`}
              data-biu="cm-item"
              data-danger={item.danger || undefined}
              checked={Boolean(item.checked)}
              disabled={item.disabled}
              onCheckedChange={() => item.onSelect?.()}
              onFocus={(e) => moveHighlight(e.currentTarget)}
            >
              <span data-biu="cm-gutter" aria-hidden="true">
                <svg data-biu="cm-check" data-checked={item.checked || undefined} viewBox="0 0 16 16">
                  <path d="m3.5 8 3 3 6-6" />
                </svg>
              </span>
              {item.icon && <span data-biu="cm-icon" aria-hidden="true">{item.icon}</span>}
              <span data-biu="cm-label">
                {item.label}
                {item.description && <small>{item.description}</small>}
              </span>
              {item.shortcut && <span data-biu="cm-shortcut">{item.shortcut}</span>}
            </BaseContextMenu.CheckboxItem>
          );
        }
        if (item.type === 'radio') {
          return (
            <BaseContextMenu.Item
              key={`rad-${idx}`}
              role="menuitemradio"
              aria-checked={Boolean(item.checked)}
              data-biu="cm-item"
              data-checked={item.checked || undefined}
              data-danger={item.danger || undefined}
              disabled={item.disabled}
              onClick={() => item.onSelect?.()}
              onFocus={(e) => moveHighlight(e.currentTarget)}
            >
              <span data-biu="cm-gutter" aria-hidden="true">
                <span data-biu="cm-radio-dot" data-checked={item.checked || undefined} />
              </span>
              {item.icon && <span data-biu="cm-icon" aria-hidden="true">{item.icon}</span>}
              <span data-biu="cm-label">
                {item.label}
                {item.description && <small>{item.description}</small>}
              </span>
              {item.shortcut && <span data-biu="cm-shortcut">{item.shortcut}</span>}
            </BaseContextMenu.Item>
          );
        }
        return (
          <BaseContextMenu.Item
            key={`item-${idx}`}
            data-biu="cm-item"
            data-danger={item.danger || undefined}
            disabled={item.disabled}
            onClick={() => item.onSelect?.()}
            onFocus={(e) => moveHighlight(e.currentTarget)}
          >
            {hasCheckable && <span data-biu="cm-gutter" aria-hidden="true" />}
            {item.icon && <span data-biu="cm-icon" aria-hidden="true">{item.icon}</span>}
            <span data-biu="cm-label">
              {item.label}
              {item.description && <small>{item.description}</small>}
            </span>
            {item.shortcut && <span data-biu="cm-shortcut">{item.shortcut}</span>}
          </BaseContextMenu.Item>
        );
      })}
    </div>
  );
}

export function ContextMenu({ items, children, onOpenChange, className }: ContextMenuProps) {
  const triggerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [keyboardAnchor, setKeyboardAnchor] = useState<Element>();
  const [dialogViewport, setDialogViewport] = useState<HTMLElement>();

  function updateOpen(nextOpen: boolean, anchor?: Element) {
    if (nextOpen) {
      setKeyboardAnchor(anchor);
      setDialogViewport(triggerRef.current?.closest<HTMLElement>('[data-biu="dialog-viewport"]') ?? undefined);
    }
    setOpen(nextOpen);
    onOpenChange?.(nextOpen);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const opensMenu = event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10');
    if (!opensMenu || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || !(event.target instanceof Element)) return;

    event.preventDefault();
    event.stopPropagation();
    if (!open && !event.repeat) updateOpen(true, event.target);
  }

  return (
    <>
      <style href="biu-context-menu-v1" precedence="default">
        {css}
      </style>
      <BaseContextMenu.Root open={open} onOpenChange={(nextOpen) => updateOpen(nextOpen)}>
        <BaseContextMenu.Trigger ref={triggerRef} data-biu="cm-trigger" className={className} onKeyDown={handleKeyDown}>
          {children}
        </BaseContextMenu.Trigger>
        <BaseContextMenu.Portal container={dialogViewport}>
          <BaseContextMenu.Positioner data-biu="cm-positioner" anchor={keyboardAnchor} sideOffset={2}>
            <BaseContextMenu.Popup data-biu="cm-popup">
              <ContextMenuList items={items} />
            </BaseContextMenu.Popup>
          </BaseContextMenu.Positioner>
        </BaseContextMenu.Portal>
      </BaseContextMenu.Root>
    </>
  );
}

const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
@layer components.biu-base {
[data-biu="cm-trigger"]{display:block}
[data-biu="cm-positioner"]{z-index:var(--biu-context-menu-z-index, 70)}
[data-biu="cm-popup"]{
  --cm-bg:var(--biu-color-surface, #fff);
  --cm-fg:var(--biu-color-text, #141416);
  --cm-muted:var(--biu-color-supporting, rgba(20,20,22,.54));
  --cm-hover:var(--biu-color-hover, rgba(20,20,22,.055));
  --cm-danger:#c92a2a;
  --cm-danger-hover:rgba(201,42,42,.09);
  min-width:208px;max-width:290px;padding:4px;border-radius:var(--biu-radius-panel, 10px);
  background:var(--cm-bg);color:var(--cm-fg);outline:none;
  box-shadow:0 0 0 .5px rgba(20,20,22,.1),0 14px 36px -8px rgba(20,20,22,.22);
  font:400 13px/18px var(--biu-font-sans, Inter,InterVariable,ui-sans-serif,system-ui,sans-serif);
  transform-origin:var(--transform-origin);
  transition:opacity 160ms ease,transform 200ms cubic-bezier(.16,1,.3,1),clip-path 200ms cubic-bezier(.16,1,.3,1);
}
[data-biu="cm-popup"] *{box-sizing:border-box}
[data-biu="cm-popup"][data-starting-style],
[data-biu="cm-popup"][data-ending-style]{
  opacity:0;transform:scale(.94);
}

[data-biu="cm-list"]{position:relative;display:flex;flex-direction:column}
[data-biu="cm-highlight"]{
  position:absolute;top:0;left:0;right:0;z-index:0;border-radius:7px;
  background:var(--cm-hover);pointer-events:none;opacity:0;
}
[data-biu="cm-highlight"][data-danger]{background:var(--cm-danger-hover)}
[data-biu="cm-highlight"][data-visible]{opacity:1}
[data-biu="cm-highlight"][data-ready]{
  transition:transform var(--biu-duration-base, 200ms) var(--biu-ease-out, cubic-bezier(.22,1,.36,1)),
             height var(--biu-duration-base, 200ms) var(--biu-ease-out, cubic-bezier(.22,1,.36,1)),
             opacity 100ms ease,background-color 140ms ease;
}

[data-biu="cm-section"]{
  padding:6px 8px 3px;font-size:10.5px;font-weight:600;letter-spacing:.04em;
  text-transform:uppercase;color:var(--cm-muted);user-select:none;
}
[data-biu="cm-sep"]{height:1px;margin:4px 6px;background:rgba(20,20,22,.08)}

[data-biu="cm-item"]{
  position:relative;z-index:1;display:flex;align-items:center;gap:8px;width:100%;
  min-height:30px;padding:5px 8px;border:0;border-radius:7px;background:transparent;
  color:var(--cm-fg);font:inherit;text-align:left;cursor:pointer;outline:none;user-select:none;
}
[data-biu="cm-item"][data-danger]{color:var(--cm-danger)}
[data-biu="cm-item"][data-disabled]{opacity:.4;cursor:default}

[data-biu="cm-gutter"]{display:grid;place-items:center;width:14px;height:14px;flex:none}
[data-biu="cm-check"]{
  display:block;width:13px;height:13px;fill:none;stroke:currentColor;stroke-width:2;
  stroke-linecap:round;stroke-linejoin:round;
}
[data-biu="cm-check"] path{
  stroke-dasharray:15;stroke-dashoffset:15;
  transition:stroke-dashoffset 200ms cubic-bezier(.4,0,.2,1);
}
[data-biu="cm-check"][data-checked] path{stroke-dashoffset:0;transition-duration:260ms}

[data-biu="cm-radio-dot"]{
  width:6px;height:6px;border-radius:50%;background:currentColor;
  transform:scale(0);opacity:0;
  transition:transform 220ms cubic-bezier(.34,1.56,.64,1),opacity 140ms ease;
}
[data-biu="cm-radio-dot"][data-checked]{transform:scale(1);opacity:1}

[data-biu="cm-icon"]{display:grid;place-items:center;width:15px;height:15px;flex:none;opacity:.75}
[data-biu="cm-icon"] svg{width:15px;height:15px}
[data-biu="cm-label"]{flex:1;min-width:0;display:grid;gap:1px}
[data-biu="cm-label"] small{font-size:11.5px;color:var(--cm-muted)}
[data-biu="cm-shortcut"]{
  margin-left:auto;padding-left:12px;font-size:11px;color:var(--cm-muted);
  font-variant-numeric:tabular-nums;white-space:nowrap;
}
[data-biu="cm-chevron"]{
  width:14px;height:14px;flex:none;opacity:.55;margin-left:auto;
  transition:transform 200ms cubic-bezier(.22,1,.36,1);
}
[data-biu="cm-item"][data-popup-open] [data-biu="cm-chevron"]{transform:translateX(2px);opacity:.9}

@media(prefers-reduced-motion:reduce){
  [data-biu="cm-popup"],[data-biu="cm-highlight"],[data-biu="cm-check"] path,[data-biu="cm-radio-dot"],[data-biu="cm-chevron"]{transition:none!important}
}
}
`;
