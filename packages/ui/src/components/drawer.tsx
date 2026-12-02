'use client';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import { ScrollArea } from './scroll-area';

export type DrawerSide = 'right' | 'left' | 'bottom' | 'top';
export type DrawerSize = 'sm' | 'md' | 'lg' | 'full';
export type DrawerVariant = 'flush' | 'floating';

export type DrawerProps = {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactElement;
  title: React.ReactNode;
  description?: React.ReactNode;
  headerIcon?: React.ReactNode;
  headerActions?: React.ReactNode;
  footer?: React.ReactNode;
  side?: DrawerSide;
  size?: DrawerSize;
  /** 'flush' docks to viewport edge; 'floating' adds BeUI-style inset margin & rounded corners. */
  variant?: DrawerVariant;
  /** Set false for non-blocking side inspectors where the background remains interactive. */
  modal?: boolean;
  closeLabel?: string;
  /** Dock to this element's visible padding box. Defaults to the viewport. */
  container?: HTMLElement | null;
  className?: string;
  children?: React.ReactNode;
};

export type SheetProps = DrawerProps;

const containedDrawerHosts = new WeakMap<HTMLElement, { count: number; restore: () => void }>();

export function Drawer({
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  trigger,
  title,
  description,
  headerIcon,
  headerActions,
  footer,
  side = 'right',
  size = 'md',
  variant = 'flush',
  modal = true,
  closeLabel = 'Close drawer',
  container,
  className,
  children,
}: DrawerProps) {
  const [innerOpen, setInnerOpen] = useState(defaultOpen);
  const isOpen = controlledOpen !== undefined ? controlledOpen : innerOpen;
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const removeDragListeners = useRef<(() => void) | null>(null);

  const attachContainedPortal = useCallback((portal: HTMLDivElement | null) => {
    if (!portal || !container) return;
    let host = containedDrawerHosts.get(container);
    if (!host) {
      const { style } = container;
      const position = style.getPropertyValue('position');
      const priority = style.getPropertyPriority('position');
      const computed = container.ownerDocument.defaultView?.getComputedStyle(container).position;
      const needsPosition = !computed || computed === 'static';
      if (needsPosition) style.setProperty('position', 'relative', priority);
      host = {
        count: 0,
        restore: () => {
          if (needsPosition && style.getPropertyValue('position') === 'relative' && style.getPropertyPriority('position') === priority) {
            style.setProperty('position', position, priority);
          }
        },
      };
      containedDrawerHosts.set(container, host);
    }
    host.count += 1;

    // An absolute portal scrolls with its host. Keep its insets aligned to the visible box.
    const syncScroll = () => {
      portal.style.setProperty('--biu-drawer-scroll-x', `${container.scrollLeft}px`);
      portal.style.setProperty('--biu-drawer-scroll-y', `${container.scrollTop}px`);
    };
    syncScroll();
    container.addEventListener('scroll', syncScroll, { passive: true });
    return () => {
      container.removeEventListener('scroll', syncScroll);
      if (--host.count === 0) {
        host.restore();
        containedDrawerHosts.delete(container);
      }
    };
  }, [container]);

  const resetDrag = useCallback(() => {
    removeDragListeners.current?.();
    setDragY(0);
    setDragging(false);
  }, []);

  useEffect(() => {
    if (!isOpen || side !== 'bottom') resetDrag();
    return () => removeDragListeners.current?.();
  }, [isOpen, resetDrag, side]);

  const setOpen = (next: boolean) => {
    if (controlledOpen === undefined) setInnerOpen(next);
    if (!next) resetDrag();
    onOpenChange?.(next);
  };

  const onHandlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const view = e.currentTarget.ownerDocument.defaultView;
    if (!view || !isOpen || side !== 'bottom' || e.button !== 0 || removeDragListeners.current) return;
    e.preventDefault();
    const { pointerId, clientY: startY } = e;
    setDragging(true);
    let currentDelta = 0;

    const onMove = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      currentDelta = Math.max(0, ev.clientY - startY);
      setDragY(currentDelta);
    };
    const onEnd = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      if (ev.type === 'pointerup' && currentDelta > 90) setOpen(false);
      else resetDrag();
    };
    removeDragListeners.current = () => {
      view.removeEventListener('pointermove', onMove);
      view.removeEventListener('pointerup', onEnd);
      view.removeEventListener('pointercancel', onEnd);
      removeDragListeners.current = null;
    };
    view.addEventListener('pointermove', onMove);
    view.addEventListener('pointerup', onEnd);
    view.addEventListener('pointercancel', onEnd);
  };

  return (
    <>
      <style href="biu-drawer-v1" precedence="default">
        {css}
      </style>
      <BaseDialog.Root
        open={isOpen}
        onOpenChange={setOpen}
        modal={modal}
      >
        {trigger && <BaseDialog.Trigger render={trigger} />}
        <BaseDialog.Portal
          ref={attachContainedPortal}
          container={container}
          data-biu="drawer-portal"
          data-contained={Boolean(container) || undefined}
        >
          {modal && <BaseDialog.Backdrop data-biu="drawer-backdrop" />}
          <BaseDialog.Popup
            data-biu="drawer-popup"
            data-side={side}
            data-size={size}
            data-variant={variant}
            data-dragging={dragging || undefined}
            data-contained={container ? '' : undefined}
            className={className}
            style={dragY > 0 ? { transform: `translateY(${dragY}px)` } : undefined}
          >
            {side === 'bottom' && (
              <div
                data-biu="drawer-handle-area"
                onPointerDown={onHandlePointerDown}
                aria-hidden="true"
              >
                <span data-biu="drawer-handle" />
              </div>
            )}
            <div data-biu="drawer-header">
              <div data-biu="drawer-heading">
                {headerIcon && <span data-biu="drawer-icon" aria-hidden="true">{headerIcon}</span>}
                <div data-biu="drawer-titles">
                  <BaseDialog.Title data-biu="drawer-title">{title}</BaseDialog.Title>
                  {description && (
                    <BaseDialog.Description data-biu="drawer-description">
                      {description}
                    </BaseDialog.Description>
                  )}
                </div>
              </div>
              <div data-biu="drawer-head-actions">
                {headerActions}
                <BaseDialog.Close data-biu="drawer-close" aria-label={closeLabel}>
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                    <path d="m4.5 4.5 7 7m0-7-7 7" />
                  </svg>
                </BaseDialog.Close>
              </div>
            </div>
            <ScrollArea data-slot="drawer-body-scroll" style={{ flex: 1, minHeight: 0 }}>
              <div data-biu="drawer-body">{children}</div>
            </ScrollArea>
            {footer && <div data-biu="drawer-footer">{footer}</div>}
          </BaseDialog.Popup>
        </BaseDialog.Portal>
      </BaseDialog.Root>
    </>
  );
}

export const Sheet = Drawer;

const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
@layer components.biu-base {
/* Nested Base UI portals share this stacking context without entering the scrollable popup. */
[data-biu="drawer-portal"]{position:relative;z-index:var(--biu-drawer-z-index, 110)}
[data-biu="drawer-portal"][data-contained]{
  position:absolute;
  inset:var(--biu-drawer-scroll-y,0px) calc(-1 * var(--biu-drawer-scroll-x,0px))
    calc(-1 * var(--biu-drawer-scroll-y,0px)) var(--biu-drawer-scroll-x,0px);
  pointer-events:none;
}
[data-biu="drawer-portal"][data-contained]>*{pointer-events:auto}
[data-biu="drawer-backdrop"]{
  position:fixed;inset:0;z-index:0;background:rgba(12,12,15,.36);
  backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);
  transition:opacity 240ms cubic-bezier(.16,1,.3,1);
}
[data-biu="drawer-backdrop"][data-starting-style],
[data-biu="drawer-backdrop"][data-ending-style]{opacity:0}
[data-biu="drawer-portal"][data-contained] > [data-biu="drawer-backdrop"]{position:absolute}

[data-biu="drawer-popup"]{
  --dw-bg:var(--biu-color-surface, #fff);
  --dw-fg:var(--biu-color-text, #141416);
  --dw-muted:var(--biu-color-supporting, rgba(20,20,22,.58));
  --dw-border:rgba(20,20,22,.08);
  --dw-hover:rgba(20,20,22,.06);
  --dw-w:440px;
  position:fixed;z-index:1;display:flex;flex-direction:column;
  background:var(--dw-bg);color:var(--dw-fg);outline:none;
  box-shadow:0 0 0 .5px rgba(20,20,22,.1),0 24px 56px -12px rgba(20,20,22,.24);
  font:400 13px/20px var(--biu-font-sans, Inter,InterVariable,ui-sans-serif,system-ui,sans-serif);
  transition:transform 300ms cubic-bezier(.16,1,.3,1),opacity 200ms ease;
}
[data-biu="drawer-popup"] *{box-sizing:border-box}
[data-biu="drawer-popup"][data-dragging]{transition:none}
[data-biu="drawer-popup"][data-size="sm"]{--dw-w:340px}
[data-biu="drawer-popup"][data-size="md"]{--dw-w:440px}
[data-biu="drawer-popup"][data-size="lg"]{--dw-w:580px}
[data-biu="drawer-popup"][data-size="full"]{--dw-w:100vw}

[data-biu="drawer-popup"][data-side="right"]{
  top:0;right:0;bottom:0;width:min(var(--dw-w),100vw);border-left:1px solid var(--dw-border);
}
[data-biu="drawer-popup"][data-side="right"][data-variant="floating"]{
  top:12px;right:12px;bottom:12px;width:min(var(--dw-w),calc(100vw - 24px));
  border:1px solid var(--dw-border);border-radius:16px;
}
[data-biu="drawer-popup"][data-side="right"][data-starting-style],
[data-biu="drawer-popup"][data-side="right"][data-ending-style]{
  transform:translateX(104%);opacity:.35;
}

[data-biu="drawer-popup"][data-side="left"]{
  top:0;left:0;bottom:0;width:min(var(--dw-w),100vw);border-right:1px solid var(--dw-border);
}
[data-biu="drawer-popup"][data-side="left"][data-variant="floating"]{
  top:12px;left:12px;bottom:12px;width:min(var(--dw-w),calc(100vw - 24px));
  border:1px solid var(--dw-border);border-radius:16px;
}
[data-biu="drawer-popup"][data-side="left"][data-starting-style],
[data-biu="drawer-popup"][data-side="left"][data-ending-style]{
  transform:translateX(-104%);opacity:.35;
}

[data-biu="drawer-popup"][data-side="bottom"]{
  left:0;right:0;bottom:0;max-height:84dvh;border-top:1px solid var(--dw-border);
  border-radius:16px 16px 0 0;
}
[data-biu="drawer-popup"][data-side="bottom"][data-variant="floating"]{
  left:12px;right:12px;bottom:12px;max-height:calc(84dvh - 12px);
  border:1px solid var(--dw-border);border-radius:16px;
}
[data-biu="drawer-popup"][data-side="bottom"][data-starting-style],
[data-biu="drawer-popup"][data-side="bottom"][data-ending-style]{
  transform:translateY(104%);opacity:.35;
}

[data-biu="drawer-popup"][data-side="top"]{
  left:0;right:0;top:0;max-height:80dvh;border-bottom:1px solid var(--dw-border);
  border-radius:0 0 16px 16px;
}
[data-biu="drawer-popup"][data-side="top"][data-variant="floating"]{
  left:12px;right:12px;top:12px;border:1px solid var(--dw-border);border-radius:16px;
}
[data-biu="drawer-popup"][data-side="top"][data-starting-style],
[data-biu="drawer-popup"][data-side="top"][data-ending-style]{
  transform:translateY(-104%);opacity:.35;
}

[data-biu="drawer-popup"][data-contained]{position:absolute;box-sizing:border-box;max-width:100%}
[data-biu="drawer-popup"][data-contained]:is([data-side="top"],[data-side="bottom"]){max-height:min(84dvh,100%)}
[data-biu="drawer-popup"][data-contained][data-side="top"]{max-height:min(80dvh,100%)}
[data-biu="drawer-popup"][data-contained][data-variant="floating"]{max-width:calc(100% - 24px)}
[data-biu="drawer-popup"][data-contained][data-variant="floating"][data-side="bottom"]{max-height:min(calc(84dvh - 12px),calc(100% - 24px))}
[data-biu="drawer-popup"][data-contained][data-variant="floating"][data-side="top"]{max-height:min(80dvh,calc(100% - 24px))}

[data-biu="drawer-handle-area"]{
  display:grid;place-items:center;padding:10px 0 2px;cursor:grab;touch-action:none;flex:none;
}
[data-biu="drawer-handle-area"]:active{cursor:grabbing}
[data-biu="drawer-handle"]{
  width:38px;height:4px;border-radius:999px;background:rgba(20,20,22,.18);
  transition:background-color 140ms ease,width 140ms ease;
}
[data-biu="drawer-handle-area"]:hover [data-biu="drawer-handle"]{background:rgba(20,20,22,.32);width:44px}

[data-biu="drawer-header"]{
  display:flex;align-items:flex-start;justify-content:space-between;gap:12px;
  padding:16px 18px;border-bottom:1px solid var(--dw-border);flex:none;
}
[data-biu="drawer-heading"]{display:flex;align-items:flex-start;gap:10px;min-width:0}
[data-biu="drawer-icon"]{
  display:grid;place-items:center;width:28px;height:28px;flex:none;border-radius:8px;
  background:rgba(20,20,22,.05);color:var(--dw-fg);
}
[data-biu="drawer-icon"] svg{width:15px;height:15px}
[data-biu="drawer-titles"]{min-width:0}
[data-biu="drawer-title"]{margin:0;font-size:15px;font-weight:600;line-height:22px;letter-spacing:-.015em;color:var(--dw-fg)}
[data-biu="drawer-description"]{margin:2px 0 0;font-size:12.5px;line-height:18px;color:var(--dw-muted)}

[data-biu="drawer-head-actions"]{display:flex;align-items:center;gap:4px;flex:none}
[data-biu="drawer-close"]{
  display:grid;place-items:center;width:28px;height:28px;padding:0;border:0;border-radius:7px;
  background:transparent;color:var(--dw-muted);cursor:pointer;
  transition:background-color 140ms ease,color 140ms ease,transform 120ms ease;
}
[data-biu="drawer-close"]:hover{background:var(--dw-hover);color:var(--dw-fg)}
[data-biu="drawer-close"]:active{transform:scale(.93)}
[data-biu="drawer-close"]:focus-visible{outline:2px solid var(--biu-color-focus, rgba(0,96,226,.7));outline-offset:1px}
[data-biu="drawer-close"] svg{width:15px;height:15px}

[data-biu="drawer-body"]{padding:18px}
[data-biu="drawer-footer"]{
  display:flex;align-items:center;justify-content:flex-end;gap:8px;flex-wrap:wrap;
  padding:12px 18px;border-top:1px solid var(--dw-border);flex:none;
}

@media(prefers-reduced-motion:reduce){
  [data-biu="drawer-backdrop"],[data-biu="drawer-popup"]{transition:none!important}
}
}
`;
