'use client';
import { type CSSProperties, type ReactElement, type ReactNode } from 'react';
import { Tooltip as Primitive } from '@base-ui/react/tooltip';

export type TooltipProps = {
  trigger: ReactElement; children: ReactNode; shortcut?: ReactNode;
  side?: 'top' | 'right' | 'bottom' | 'left'; align?: 'start' | 'center' | 'end';
  delay?: number; disabled?: boolean;
  className?: string; style?: CSSProperties;
};

export function Tooltip({ trigger, children, shortcut, side = 'top', align = 'center', delay = 400, disabled, className, style }: TooltipProps) {
  return <><style href="biu-tooltip-v1" precedence="default">{css}</style>
    <Primitive.Root disabled={disabled}>
      <Primitive.Trigger render={trigger} delay={delay}/>
      <Primitive.Portal><Primitive.Positioner side={side} align={align} sideOffset={8} data-biu="tooltip-positioner">
        <Primitive.Popup className={className} style={style} data-biu="tooltip-popup">
          <Primitive.Arrow data-biu="tooltip-arrow"><svg viewBox="0 0 12 7" aria-hidden="true"><path d="M0 7 6 1 12 7Z" stroke="none"/><path d="M0 7 6 1 12 7" fill="none"/></svg></Primitive.Arrow>
          {shortcut != null ? <><span data-biu="tooltip-text">{children}</span><kbd data-biu="tooltip-shortcut">{shortcut}</kbd></> : children}
        </Primitive.Popup>
      </Primitive.Positioner></Primitive.Portal>
    </Primitive.Root>
  </>;
}

const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
@layer components.biu-base {
[data-biu="tooltip-positioner"]{z-index:1000;outline:0}
[data-biu="tooltip-popup"]{display:flex;align-items:baseline;gap:var(--biu-space-6, 6px);box-sizing:border-box;max-width:min(240px,var(--available-width));padding:4px 8px;border-radius:var(--biu-radius-xs, 6px);background:rgba(24,24,27,.92);backdrop-filter:blur(8px);box-shadow:0 4px 12px -4px rgba(0,0,0,.24);color:#fcfcfc;font:500 12px/16px var(--biu-font-sans, Inter,InterVariable,ui-sans-serif,system-ui,sans-serif);overflow-wrap:anywhere;transform-origin:var(--transform-origin);transition:opacity var(--biu-duration-quick, 160ms) var(--biu-ease-out, cubic-bezier(.22,1,.36,1)),transform var(--biu-duration-quick, 160ms) var(--biu-ease-out, cubic-bezier(.22,1,.36,1))}
[data-biu="tooltip-popup"][data-starting-style],[data-biu="tooltip-popup"][data-ending-style]{opacity:0;transform:scale(.95)}
[data-biu="tooltip-text"]{min-width:0;overflow-wrap:anywhere}[data-biu="tooltip-shortcut"]{flex:none;color:rgba(255,255,255,.6);font:inherit;font-variant-numeric:tabular-nums;letter-spacing:.02em;white-space:nowrap}
/* Themes can reveal the arrow without supplying their own positioning rules. */
[data-biu="tooltip-arrow"]{display:none;width:12px;height:7px;pointer-events:none}
[data-biu="tooltip-arrow"] svg{display:block;width:12px;height:7px;fill:#1c1c1e;stroke:#1c1c1e;stroke-width:1;stroke-linejoin:round}
[data-biu="tooltip-arrow"][data-side="top"]{bottom:-5px;transform:rotate(180deg)}[data-biu="tooltip-arrow"][data-side="bottom"]{top:-5px}[data-biu="tooltip-arrow"][data-side="left"]{right:-8px;transform:rotate(90deg)}[data-biu="tooltip-arrow"][data-side="right"]{left:-8px;transform:rotate(-90deg)}
@media(prefers-reduced-motion:reduce){[data-biu="tooltip-popup"]{transition:none!important}}
}
@layer components.biu-appearance {
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="tooltip-popup"]{background:rgba(250,250,250,.94);color:#111113;box-shadow:0 4px 12px -4px rgba(0,0,0,.6)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="tooltip-shortcut"]{color:rgba(0,0,0,.5)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="tooltip-arrow"] svg{fill:#f2f2f2;stroke:#f2f2f2}
}
`;
