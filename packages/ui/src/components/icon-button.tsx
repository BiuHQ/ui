'use client';
import {type ComponentPropsWithRef, type ReactNode} from 'react';
import {Button} from './button';
export type IconButtonProps = Omit<ComponentPropsWithRef<'button'>,'children'> & {label:string;icon:ReactNode;variant?:'ghost'|'secondary'|'primary';size?:'sm'|'md';pressed?:boolean};
export function IconButton({label,icon,variant='ghost',size='md',pressed,title=label,...props}:IconButtonProps){return <><style href="biu-icon-button-v1" precedence="default">{css}</style><Button {...props} data-biu-icon-button="" aria-label={label} aria-pressed={pressed} title={title} variant={variant} size={size} icon={icon}/></>}
const css=`
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
@layer components.biu-base {
html:not([data-biu-theme="comic"]) [data-biu="button"][data-biu-icon-button]:not([data-variant="primary"]){color:var(--biu-color-supporting, rgba(20,20,22,.62))}
html:not([data-biu-theme="comic"]) [data-biu="button"][data-biu-icon-button][data-variant="ghost"]:hover:not(:disabled):not([aria-pressed="true"]){background:var(--biu-color-hover, rgba(20,20,22,.05));color:var(--biu-color-text, rgba(20,20,22,.92))}
html:not([data-biu-theme="comic"]) [data-biu="button"][data-biu-icon-button][data-variant="secondary"]:hover:not(:disabled):not([aria-pressed="true"]){background:var(--biu-bg-secondary-hover, linear-gradient(180deg,#ffffff 0%,#ededf0 100%));color:var(--biu-color-text, rgba(20,20,22,.92));box-shadow:var(--biu-shadow-control-hover, inset 0 1px 0 #ffffff,inset 0 -1px 0 rgba(0,0,0,.08),0 0 0 .5px rgba(0,0,0,.16),0 4px 10px -3px rgba(0,0,0,.1))}
html:not([data-biu-theme="comic"]) [data-biu="button"][data-biu-icon-button]:is([data-variant="ghost"],[data-variant="secondary"])[aria-pressed="true"]{background:rgba(0,0,0,.06);color:rgba(0,0,0,.88)}
html:not([data-biu-theme="comic"]) [data-biu="button"][data-biu-icon-button][data-variant="secondary"][aria-pressed="true"]{box-shadow:inset 0 0 0 .5px rgba(0,0,0,.06)}
[data-biu="button"][data-biu-icon-button][data-size="md"] [data-biu="button-icon"]{width:15px;height:15px}
[data-biu="button"][data-biu-icon-button] [data-biu="button-icon"]{line-height:1}
@media(pointer:coarse){[data-biu="button"][data-biu-icon-button][data-size="sm"]{--h:24px}[data-biu="button"][data-biu-icon-button][data-size="md"]{--h:28px}[data-biu="button"][data-biu-icon-button]::after{content:"";position:absolute;inset:-4px}}
}
@layer components.biu-theme {
:where(html[data-biu-theme="comic"]) [data-biu="button"][data-biu-icon-button][aria-pressed="true"]{background:#e8e8e8;color:#171717}
}
`;
