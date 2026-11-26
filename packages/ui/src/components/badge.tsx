'use client';
import { type ComponentPropsWithRef, type ReactNode } from 'react';
export type BadgeProps = ComponentPropsWithRef<'span'> & {tone?: 'neutral'|'info'|'success'|'warning'|'danger'|'purple'; size?: 'sm'|'md'; dot?: boolean; live?: boolean; icon?: ReactNode; count?: number; max?: number};
export function Badge({tone='neutral',size='sm',dot=false,live=false,icon,count,max=99,children,...props}:BadgeProps) {
  const number = count === undefined || !Number.isFinite(count) ? undefined : Math.max(0, Math.floor(count));
  if (number === undefined && children == null && !icon && !dot && !live) return null;
  return <><style href="biu-badge-v1" precedence="default">{css}</style><span {...props} data-biu="badge" data-tone={tone} data-size={size} data-count={number !== undefined || undefined}>{number !== undefined ? (number > max ? `${max}+` : number.toLocaleString()) : <>{(dot || live) && <span data-biu="badge-dot" data-live={live || undefined} aria-hidden="true"/>}{icon && <span data-biu="badge-icon" aria-hidden="true">{icon}</span>}<span data-biu="badge-label">{children}</span></>}</span></>;
}
const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
@layer components.biu-base {
[data-biu="badge"]{box-sizing:border-box;display:inline-flex;align-items:center;gap:var(--biu-space-4, 4px);min-width:0;max-width:100%;height:19px;padding:0 7px;border-radius:var(--biu-radius-xs, 8px);background:rgba(20,20,22,.06);color:#555;font:500 11px/16px var(--biu-font-sans, Inter,InterVariable,ui-sans-serif,system-ui,sans-serif);vertical-align:middle;white-space:nowrap;font-variant-numeric:tabular-nums}
[data-biu="badge"][data-size="md"]{height:22px;padding:0 8px;border-radius:var(--biu-radius-xs, 8px);font-size:12px}[data-biu="badge"][data-count]{min-width:19px;justify-content:center;padding:0 5px;border-radius:999px}
[data-biu="badge"][data-tone="info"]{background:rgba(0,143,245,.098);color:#0065a8}[data-biu="badge"][data-tone="success"]{background:rgba(0,164,51,.098);color:#006d2a}[data-biu="badge"][data-tone="warning"]{background:rgba(255,156,0,.16);color:#935000}[data-biu="badge"][data-tone="danger"]{background:rgba(245,43,0,.094);color:#bb2600}[data-biu="badge"][data-tone="purple"]{background:rgba(166,81,240,.11);color:#7927bd}
[data-biu="badge-label"]{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}[data-biu="badge-dot"]{position:relative;width:6px;height:6px;margin:0 1px;border-radius:50%;background:currentColor;flex:none}html:not([data-biu-theme="comic"]) [data-biu="badge"][data-tone="neutral"] [data-biu="badge-dot"]{background:rgba(0,0,0,.3)}[data-biu="badge-dot"][data-live]::after{content:"";position:absolute;inset:0;border-radius:50%;background:inherit;animation:biu-badge-pulse 1.8s cubic-bezier(.22,1,.36,1) infinite}[data-biu="badge-icon"]{display:inline-flex;width:12px;height:12px;flex:none}[data-biu="badge-icon"] svg{width:100%;height:100%}@keyframes biu-badge-pulse{0%{transform:scale(1);opacity:.5}70%,100%{transform:scale(2.6);opacity:0}}@media(prefers-reduced-motion:reduce){html:not([data-biu-theme="comic"]) [data-biu="badge"][data-tone="neutral"] [data-biu="badge-dot"]{background:rgba(0,0,0,.3)}[data-biu="badge-dot"][data-live]::after{animation:none}}
}
`;
