'use client';
import React,{Children,cloneElement,isValidElement, type ComponentPropsWithRef, type ReactElement, type ReactNode} from 'react';
import {Button, ButtonLink, type ButtonProps} from './button';

export type ButtonGroupProps = ComponentPropsWithRef<'div'> & {
 children:ReactNode; variant?:ButtonProps['variant']; size?:ButtonProps['size']; disabled?:boolean;
 orientation?:'horizontal'|'vertical'; fullWidth?:boolean; separators?:boolean;
};
const isButtonElement=(node:unknown):boolean=>{
  if(!isValidElement<Record<string,unknown>>(node))return false;
  if(node.type===Button||node.type===ButtonLink)return true;
  const type=node.type as {name?:string;displayName?:string};
  if(typeof node.type==='function'&&(type.name==='IconButton'||type.displayName==='IconButton'))return true;
  return typeof node.type==='function'&&'label' in node.props&&'icon' in node.props&&!('children' in node.props);
};
export function ButtonGroup({children,variant,size,disabled,orientation='horizontal',fullWidth=false,separators=true,ref,...props}:ButtonGroupProps){
 return <><style href="biu-button-group-v1" precedence="default">{css}</style><div {...props} ref={ref} role="group" data-biu="button-group" data-variant={variant} data-orientation={orientation} data-full-width={fullWidth||undefined} data-separators={separators||undefined}>
 {Children.map(children,child=>{
  if(!isValidElement<{trigger?:unknown}&ButtonProps>(child))return child;
  if(isButtonElement(child))return cloneElement(child,{variant:child.props.variant??variant,size:child.props.size??size,disabled:child.props.disabled??disabled});
  const trigger=child.props.trigger;
  if(isValidElement<ButtonProps>(trigger)&&isButtonElement(trigger))return cloneElement(child,{trigger:cloneElement(trigger,{variant:trigger.props.variant??variant,size:trigger.props.size??size,disabled:trigger.props.disabled??disabled})});
  return child;
 })}
 </div></>;
}
const css=`
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
@layer components.biu-base {
[data-biu="button-group"]{display:inline-flex;vertical-align:middle;max-width:100%;min-width:0;isolation:isolate}
[data-biu="button-group"][data-orientation="vertical"]{flex-direction:column;align-items:stretch}
[data-biu="button-group"][data-full-width]{display:flex;width:100%}[data-biu="button-group"][data-full-width][data-orientation="horizontal"]>[data-biu="button"]{flex:1}
[data-biu="button-group"]>[data-biu="button"]{flex-shrink:1;border-radius:0}
[data-biu="button-group"][data-orientation="horizontal"]>[data-biu="button"]:nth-child(1 of [data-biu="button"]){border-start-start-radius:var(--biu-radius-control, 8px);border-end-start-radius:var(--biu-radius-control, 8px)}
[data-biu="button-group"][data-orientation="horizontal"]>[data-biu="button"]:nth-last-child(1 of [data-biu="button"]){border-start-end-radius:var(--biu-radius-control, 8px);border-end-end-radius:var(--biu-radius-control, 8px)}
[data-biu="button-group"][data-orientation="vertical"]>[data-biu="button"]:nth-child(1 of [data-biu="button"]){border-start-start-radius:var(--biu-radius-control, 8px);border-start-end-radius:var(--biu-radius-control, 8px)}
[data-biu="button-group"][data-orientation="vertical"]>[data-biu="button"]:nth-last-child(1 of [data-biu="button"]){border-end-start-radius:var(--biu-radius-control, 8px);border-end-end-radius:var(--biu-radius-control, 8px)}
[data-biu="button-group"]>[data-biu="button"]:is(:hover,:focus-visible,:active){z-index:1}
[data-biu="button-group"]>[data-biu="button"]:active:not(:disabled):not([data-disabled]):not([data-loading]){transform:none}
[data-biu="button-group"]>[data-biu="button"]::after{content:"";position:absolute;inset:0;border-radius:inherit;background:currentColor;opacity:0;pointer-events:none;transition:opacity 180ms ease-in-out}
[data-biu="button-group"]>[data-biu="button"]:active:not(:disabled):not([data-disabled]):not([data-loading])::after{opacity:.07}
@media(prefers-reduced-motion:reduce){[data-biu="button-group"]>[data-biu="button"]::after{transition:none}}
html:not([data-biu-theme="comic"]) [data-biu="button-group"][data-variant="primary"]{border-radius:var(--biu-radius-control, 11px);box-shadow:var(--biu-shadow-primary-rim, inset 0 1px 0 rgba(255,255,255,.24),inset 0 -1px 0 rgba(0,0,0,.34),0 0 0 .5px rgba(0,0,0,.2),0 2px 4px -1px rgba(0,0,0,.1))}
html:not([data-biu-theme="comic"]) [data-biu="button-group"][data-variant="primary"]>[data-biu="button"][data-variant="primary"]{box-shadow:inset 0 1px 0 rgba(255,255,255,.25),inset 0 -1.5px 0 rgba(0,0,0,.48)}
html:not([data-biu-theme="comic"]) [data-biu="button-group"][data-variant="primary"]>[data-biu="button"][data-variant="primary"]:hover:not(:disabled):not([data-disabled]){filter:brightness(1.1);box-shadow:inset 0 1px 0 rgba(255,255,255,.3),inset 0 -1.5px 0 rgba(0,0,0,.52)}
html:not([data-biu-theme="comic"]) [data-biu="button-group"][data-variant="secondary"]{border-radius:var(--biu-radius-control, 11px);box-shadow:var(--biu-shadow-control, inset 0 1px 0 rgba(255,255,255,.95),inset 0 -1px 0 rgba(0,0,0,.06),0 0 0 .5px rgba(0,0,0,.11),0 2px 4px -1px rgba(0,0,0,.06))}
html:not([data-biu-theme="comic"]) [data-biu="button-group"][data-variant="secondary"]>[data-biu="button"][data-variant="secondary"]{box-shadow:none}
html:not([data-biu-theme="comic"]) [data-biu="button-group"][data-variant="secondary"]>[data-biu="button"][data-variant="secondary"]:hover:not(:disabled):not([data-disabled]){background:var(--biu-bg-secondary-hover, linear-gradient(180deg,#ffffff 0%,#ededf0 100%));box-shadow:none}
[data-biu="button-group"][data-separators][data-orientation="horizontal"]>[data-biu="button"]:not(:nth-child(1 of [data-biu="button"]))::before{content:"";position:absolute;inset-inline-start:0;top:25%;height:50%;width:1px;background:currentColor;opacity:.2;pointer-events:none}
[data-biu="button-group"][data-separators][data-orientation="vertical"]>[data-biu="button"]:not(:nth-child(1 of [data-biu="button"]))::before{content:"";position:absolute;inset-block-start:0;left:20%;width:60%;height:1px;background:currentColor;opacity:.2;pointer-events:none}
}
@layer components.biu-appearance {
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="button-group"][data-variant="primary"]{border-radius:var(--biu-radius-control, 11px);box-shadow:var(--biu-shadow-primary-rim, inset 0 1px 0 #ffffff,inset 0 -1.5px 0 rgba(0,0,0,.2),0 2px 6px rgba(0,0,0,.48))}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="button-group"][data-variant="primary"]>[data-biu="button"][data-variant="primary"]{box-shadow:inset 0 1px 0 #ffffff,inset 0 -1.5px 0 rgba(0,0,0,.24)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="button-group"][data-variant="primary"]>[data-biu="button"][data-variant="primary"]:hover:not(:disabled):not([data-disabled]){filter:brightness(1.03);box-shadow:inset 0 1px 0 #ffffff,inset 0 -1.5px 0 rgba(0,0,0,.26)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="button-group"][data-variant="secondary"]{border-radius:var(--biu-radius-control, 11px);box-shadow:var(--biu-shadow-control, inset 0 1px 0 rgba(255,255,255,.09),inset 0 -1px 0 rgba(0,0,0,.45),0 0 0 .5px rgba(255,255,255,.14),0 2px 5px rgba(0,0,0,.42))}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="button-group"][data-variant="secondary"]>[data-biu="button"][data-variant="secondary"]{box-shadow:none}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="button-group"][data-variant="secondary"]>[data-biu="button"][data-variant="secondary"]:hover:not(:disabled):not([data-disabled]){background:var(--biu-bg-secondary-hover, linear-gradient(180deg,#2f2f34 0%,#232328 100%));box-shadow:none}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="button-group"][data-variant="secondary"]>[data-biu="button"][data-biu-icon-button][data-variant="secondary"]{background:var(--biu-bg-secondary, linear-gradient(180deg,#27272b 0%,#1d1d21 100%));box-shadow:none}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="button-group"][data-variant="secondary"]>[data-biu="button"][data-biu-icon-button][data-variant="secondary"]:hover:not(:disabled):not([data-disabled]){background:var(--biu-bg-secondary-hover, linear-gradient(180deg,#2f2f34 0%,#232328 100%));box-shadow:none}
}
@layer components.biu-theme {
html[data-biu-theme="comic"] [data-biu="button-group"]{box-shadow:3px 3px 0 #171717;border-radius:5px}
html[data-biu-theme="comic"] [data-biu="button-group"]>[data-biu="button"]{box-shadow:none;border-radius:0}
html[data-biu-theme="comic"] [data-biu="button-group"]>[data-biu="button"][data-variant]:hover:not(:disabled):not([data-disabled]){box-shadow:none}
html[data-biu-theme="comic"] [data-biu="button-group"]>[data-biu="button"]:active:not(:disabled):not([data-disabled]):not([data-loading]){transform:none;box-shadow:none}
html[data-biu-theme="comic"] [data-biu="button-group"][data-orientation="horizontal"]>[data-biu="button"]:not(:nth-child(1 of [data-biu="button"])){border-inline-start:0}
html[data-biu-theme="comic"] [data-biu="button-group"][data-orientation="vertical"]>[data-biu="button"]:not(:nth-child(1 of [data-biu="button"])){border-block-start:0}
html[data-biu-theme="comic"] [data-biu="button-group"][data-orientation="horizontal"]>[data-biu="button"]:nth-child(1 of [data-biu="button"]){border-start-start-radius:5px;border-end-start-radius:5px}
html[data-biu-theme="comic"] [data-biu="button-group"][data-orientation="horizontal"]>[data-biu="button"]:nth-last-child(1 of [data-biu="button"]){border-start-end-radius:5px;border-end-end-radius:5px}
html[data-biu-theme="comic"] [data-biu="button-group"][data-orientation="vertical"]>[data-biu="button"]:nth-child(1 of [data-biu="button"]){border-start-start-radius:5px;border-start-end-radius:5px}
html[data-biu-theme="comic"] [data-biu="button-group"][data-orientation="vertical"]>[data-biu="button"]:nth-last-child(1 of [data-biu="button"]){border-end-start-radius:5px;border-end-end-radius:5px}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="button-group"]{box-shadow:3px 3px 0 #f5edc8}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="button-group"]>[data-biu="button"]{box-shadow:none}
}
`;
