'use client';
import React, { type CSSProperties, type ReactElement, type ReactNode } from 'react';
import { PreviewCard as BasePreviewCard } from '@base-ui/react/preview-card';

export type HoverCardSide = 'bottom' | 'top' | 'right' | 'left';
export type HoverCardAlign = 'start' | 'center' | 'end';

export type HoverCardProps = {
  /** Rich preview content rendered inside the floating card. */
  content: ReactNode;
  /** Single interactive trigger element (usually an `<a>` or `<button>`). */
  children: ReactElement;
  /** Preferred side relative to the trigger (flips automatically on collision). Defaults to `'bottom'`. */
  side?: HoverCardSide;
  /** Preferred alignment along the trigger edge. Defaults to `'start'`. */
  align?: HoverCardAlign;
  /** Distance between the trigger and card in pixels. Defaults to `8`. */
  offset?: number;
  /** Hover/focus delay in milliseconds before opening. Defaults to `400`. */
  openDelay?: number;
  /** Grace delay in milliseconds before closing after pointer leaves. Defaults to `300`. */
  closeDelay?: number;
  /** Optional explicit card width (clamped to viewport). Defaults to `max-content` up to `320px`. */
  width?: number | string;
  /** Controlled open state. */
  open?: boolean;
  /** Initial uncontrolled open state. */
  defaultOpen?: boolean;
  /** Called whenever the card opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Prevent the hover card from opening while keeping the trigger interactive. */
  disabled?: boolean;
  /** Optional class name applied to the popup card surface. */
  className?: string;
  /** Optional inline styles applied to the popup card surface. */
  style?: CSSProperties;
};

export function HoverCard({
  content,
  children,
  side = 'bottom',
  align = 'start',
  offset = 8,
  openDelay = 400,
  closeDelay = 300,
  width,
  open,
  defaultOpen,
  onOpenChange,
  disabled = false,
  className,
  style,
}: HoverCardProps) {
  const empty = content == null || typeof content === 'boolean' || content === '';
  if (disabled || empty) {
    return children;
  }

  const popupStyle: CSSProperties = {
    ...(width !== undefined ? { width, maxWidth: 'calc(100vw - 16px)' } : undefined),
    ...style,
  };

  return (
    <>
      <style href="biu-hover-card-v1" precedence="default">
        {css}
      </style>
      <BasePreviewCard.Root
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={(nextOpen) => onOpenChange?.(nextOpen)}
      >
        <BasePreviewCard.Trigger
          render={children}
          delay={Math.max(0, openDelay)}
          closeDelay={Math.max(0, closeDelay)}
        />
        <BasePreviewCard.Portal>
          <BasePreviewCard.Positioner
            side={side}
            align={align}
            sideOffset={offset}
            collisionPadding={8}
            data-biu="hover-card-pos"
          >
            <BasePreviewCard.Popup
              data-biu="hover-card"
              className={className}
              style={popupStyle}
            >
              {content}
            </BasePreviewCard.Popup>
          </BasePreviewCard.Positioner>
        </BasePreviewCard.Portal>
      </BasePreviewCard.Root>
    </>
  );
}

/** Alias matching Base UI `PreviewCard` naming. */
export const PreviewCard = HoverCard;

const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
@layer components.biu-base {
[data-biu="hover-card-pos"]{
  z-index:1000;
  outline:0;
}
[data-biu="hover-card"]{
  --hc-bg:var(--biu-color-surface-elevated, #ffffff);
  --hc-ink:var(--biu-color-text, rgba(20,20,22,.9));
  --hc-shadow:var(--biu-shadow-popup, 0 0 0 .5px rgba(20,20,22,.1), 0 14px 34px -8px rgba(20,20,22,.18), 0 4px 10px -3px rgba(20,20,22,.08));
  --hc-focus:var(--biu-color-focus, rgba(0,96,226,.75));
  --hc-ease:var(--biu-ease-out, cubic-bezier(.22,1,.36,1));
  box-sizing:border-box;
  width:max-content;
  max-width:min(320px, calc(100vw - 16px));
  max-height:min(var(--available-height, 80vh), calc(100vh - 16px));
  padding:14px;
  border:0;
  border-radius:var(--biu-radius-panel, 14px);
  background:var(--hc-bg);
  color:var(--hc-ink);
  box-shadow:var(--hc-shadow);
  font:400 13px/20px var(--biu-font-sans, Inter,InterVariable,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif);
  text-align:start;
  overflow:auto;
  overflow-wrap:anywhere;
  overscroll-behavior:contain;
  -webkit-font-smoothing:antialiased;
  outline:0;
  transform-origin:var(--transform-origin);
  transition:opacity 180ms var(--hc-ease),transform 200ms var(--hc-ease);
}
[data-biu="hover-card"] *{box-sizing:border-box}
[data-biu="hover-card"][data-starting-style],
[data-biu="hover-card"][data-ending-style]{
  opacity:0;
  transform:scale(.97) translateY(-4px);
}
[data-biu="hover-card"][data-side="top"][data-starting-style],
[data-biu="hover-card"][data-side="top"][data-ending-style]{
  transform:scale(.97) translateY(4px);
}
[data-biu="hover-card"][data-side="right"][data-starting-style],
[data-biu="hover-card"][data-side="right"][data-ending-style]{
  transform:scale(.97) translateX(-4px);
}
[data-biu="hover-card"][data-side="left"][data-starting-style],
[data-biu="hover-card"][data-side="left"][data-ending-style]{
  transform:scale(.97) translateX(4px);
}
[data-biu="hover-card"] :is(a, button, [tabindex]):focus-visible{
  outline:2px solid var(--hc-focus);
  outline-offset:2px;
}
@media(pointer:coarse){
  [data-biu="hover-card"]{padding:16px;font-size:14.5px;line-height:21px}
}
@media(prefers-reduced-motion:reduce){
  [data-biu="hover-card"]{transition:none!important}
}
}
`;
