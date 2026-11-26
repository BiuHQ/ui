'use client';
import { type CSSProperties, type ReactElement, type ReactNode } from 'react';
import { Popover as Primitive } from '@base-ui/react/popover';

export type PopoverProps = {
  trigger: ReactElement; title: ReactNode; description?: ReactNode; children: ReactNode;
  open?: boolean; defaultOpen?: boolean; onOpenChange?: (open: boolean) => void;
  side?: 'top' | 'right' | 'bottom' | 'left'; align?: 'start' | 'center' | 'end';
  className?: string; style?: CSSProperties;
};

export function Popover({ trigger, title, description, children, open, defaultOpen, onOpenChange, side = 'bottom', align = 'center', className, style }: PopoverProps) {
  return <><style href="biu-popover-v1" precedence="default">{css}</style>
    <Primitive.Root open={open} defaultOpen={defaultOpen} onOpenChange={next => onOpenChange?.(next)}>
      <Primitive.Trigger render={trigger}/>
      <Primitive.Portal><Primitive.Positioner data-biu="popover-positioner" side={side} align={align} sideOffset={4}>
        <Primitive.Popup className={className} style={style} data-biu="popover-popup">
          <Primitive.Title data-biu="popover-title">{title}</Primitive.Title>
          {description && <Primitive.Description data-biu="popover-description">{description}</Primitive.Description>}
          <div data-biu="popover-content">{children}</div>
        </Primitive.Popup>
      </Primitive.Positioner></Primitive.Portal>
    </Primitive.Root>
  </>;
}

const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
@layer components.biu-base {
[data-biu="popover-positioner"]{z-index:1000;outline:0}
[data-biu="popover-popup"]{box-sizing:border-box;width:280px;max-width:var(--available-width);max-height:var(--available-height);overflow:auto;padding:14px;border-radius:var(--biu-radius-panel, 16px);background:var(--biu-color-surface, #fff);box-shadow:var(--biu-shadow-popup, 0 0 0 .5px rgba(0,0,0,.1),0 14px 34px -8px rgba(0,0,0,.18),0 4px 10px -3px rgba(0,0,0,.08));color:var(--biu-color-text, rgba(20,20,22,.92));font:13px/20px var(--biu-font-sans, Inter,InterVariable,ui-sans-serif,system-ui,sans-serif);transform-origin:var(--transform-origin);transition:opacity var(--biu-duration-quick, 170ms) var(--biu-ease-out, cubic-bezier(.22,1,.36,1)),transform var(--biu-duration-quick, 170ms) var(--biu-ease-out, cubic-bezier(.22,1,.36,1));scrollbar-width:thin;scrollbar-color:rgba(0,0,0,.28) transparent}
[data-biu="popover-popup"][data-starting-style],[data-biu="popover-popup"][data-ending-style]{opacity:0;transform:translateY(-6px) scale(.93)}
[data-biu="popover-popup"][data-side="top"][data-starting-style],[data-biu="popover-popup"][data-side="top"][data-ending-style]{transform:translateY(6px) scale(.93)}
[data-biu="popover-popup"][data-side="right"][data-starting-style],[data-biu="popover-popup"][data-side="right"][data-ending-style]{transform:translateX(-6px) scale(.93)}
[data-biu="popover-popup"][data-side="left"][data-starting-style],[data-biu="popover-popup"][data-side="left"][data-ending-style]{transform:translateX(6px) scale(.93)}
[data-biu="popover-title"]{margin:0;font-family:var(--biu-font-heading, var(--biu-font-sans, Inter,InterVariable,ui-sans-serif,system-ui,sans-serif));font-size:14px;line-height:20px;font-weight:700;color:inherit}
[data-biu="popover-description"]{margin:2px 0 0;color:var(--biu-color-muted, rgba(0,0,0,.45));font-size:12px;line-height:16px}
[data-biu="popover-content"]{margin-top:12px}
@media(prefers-reduced-motion:reduce){[data-biu="popover-popup"]{transition:none!important}}
html:not([data-appearance="dark"]) [data-biu="popover-description"]{color:var(--biu-color-supporting, rgba(0,0,0,.61))}
}
`;
