'use client';
import React, {useState} from 'react';
export type ChipOption = string | {value:string;label?:string;icon?:React.ReactNode;count?:number;disabled?:boolean};
export type ChipGroupProps = Omit<React.ComponentProps<'div'>,'onChange'|'defaultValue'> & {options:ChipOption[];value?:string[];defaultValue?:string[];onValueChange?:(value:string[])=>void;multiple?:boolean;deselectable?:boolean;variant?:'solid'|'outline'|'soft';size?:'sm'|'md'|'lg';scrollable?:boolean;showCheck?:boolean;disabled?:boolean};
const css=`
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
@layer components.biu-base {
[data-biu="chip-group"]{--chip-bg:#f4f4f5;--chip-text:#18181b;--chip-accent:#18181b;--chip-on:#fff;display:flex;gap:var(--biu-space-6, 6px);flex-wrap:wrap;min-width:0;max-width:100%}
[data-biu="chip-group"][data-scrollable]{flex-wrap:nowrap;overflow-x:auto;padding:2px;scrollbar-width:none}
[data-biu="chip-group"][data-scrollable]::-webkit-scrollbar{display:none}
html:not([data-biu-theme="comic"]) [data-biu="chip-group"][data-scrollable]{padding:4px}
[data-biu="chip"]{display:inline-flex;align-items:center;justify-content:center;gap:0;flex:none;box-sizing:border-box;border:1px solid transparent;border-radius:var(--biu-radius-pill, 999px);background:var(--chip-bg);color:var(--chip-text);font:500 13px/1.2 var(--biu-font-sans, Inter,InterVariable,ui-sans-serif,system-ui,sans-serif);height:30px;padding:0 12px;cursor:pointer;transition:background var(--biu-duration-instant, 120ms) ease,color var(--biu-duration-instant, 120ms) ease,transform var(--biu-duration-instant, 120ms) var(--biu-ease-out, cubic-bezier(.22,1,.36,1))}
[data-biu="chip"][data-size="sm"]{height:26px;padding:0 10px;font-size:12px}[data-biu="chip"][data-size="lg"]{height:36px;padding:0 14px;font-size:14px}
[data-biu="chip"]:hover:not(:disabled){filter:brightness(.96)}[data-biu="chip"]:active:not(:disabled){transform:scale(.96)}[data-biu="chip"]:focus-visible{outline:2px solid var(--biu-color-focus, rgba(0,96,226,.72));outline-offset:2px}[data-biu="chip"]:disabled{opacity:.45;cursor:not-allowed}
[data-biu="chip"]:is([aria-checked="true"],[aria-pressed="true"])[data-variant="solid"]{background:var(--chip-accent);color:var(--chip-on)}[data-biu="chip"]:is([aria-checked="true"],[aria-pressed="true"])[data-variant="outline"]{border-color:var(--chip-accent);background:transparent;color:var(--chip-text)}[data-biu="chip"]:is([aria-checked="true"],[aria-pressed="true"])[data-variant="soft"]{background:color-mix(in srgb,var(--chip-accent) 15%,transparent);color:var(--chip-text)}
[data-biu="chip-icon"]{display:inline-grid;place-items:center;flex:none;width:14px;height:14px;margin-right:5px}[data-biu="chip-icon"] svg{width:100%;height:100%}[data-biu="chip-count"]{margin-inline-start:5px;font-variant-numeric:tabular-nums}
[data-biu="chip-check"]{display:inline-grid;place-items:center;overflow:hidden;width:0;opacity:0;transition:width var(--biu-duration-standard, 220ms) var(--biu-ease-pop, cubic-bezier(.2,1.35,.4,1)),margin var(--biu-duration-standard, 220ms) var(--biu-ease-pop, cubic-bezier(.2,1.35,.4,1)),opacity var(--biu-duration-quick, 160ms) ease}:is([aria-checked="true"],[aria-pressed="true"])>[data-biu="chip-check"]{width:18px;margin-left:-2px;opacity:1}[data-biu="chip-check"] svg{width:14px;height:14px}[data-biu="chip"][data-size="sm"]:is([aria-checked="true"],[aria-pressed="true"])>[data-biu="chip-check"]{width:15px}[data-biu="chip"][data-size="sm"] [data-biu="chip-check"] svg{width:12px;height:12px}[data-biu="chip-check"] path{stroke-dasharray:22;stroke-dashoffset:22;transition:stroke-dashoffset 200ms cubic-bezier(.4,0,.2,1)}:is([aria-checked="true"],[aria-pressed="true"])>[data-biu="chip-check"] path{stroke-dashoffset:0;transition-duration:260ms}
@media(prefers-reduced-motion:reduce){[data-biu="chip"],[data-biu="chip-check"],[data-biu="chip-check"] path{transition:none}[data-biu="chip"]:active{transform:none}}
}
@layer components.biu-appearance {
html[data-appearance="dark"] [data-biu="chip-group"]{--chip-bg:#303033;--chip-text:#eee;--chip-accent:#f4f4f4;--chip-on:#171717}
}
@layer components.biu-theme {
html[data-biu-theme="comic"] [data-biu="chip-group"]{--chip-bg:#fffdf3;--chip-text:#171717;--chip-accent:#ffe05a;--chip-on:#171717}html[data-biu-theme="comic"] [data-biu="chip"]{border:2px solid #171717;box-shadow:2px 2px 0 #171717;font-weight:700}html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="chip-group"]{--chip-bg:#303030;--chip-text:#f5edc8}html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="chip"]{border-color:#f5edc8;box-shadow:2px 2px 0 #f5edc8}
}
`;
export function ChipGroup({options,value,defaultValue=[],onValueChange,multiple=false,deselectable=true,variant='solid',size='md',scrollable=false,showCheck=true,disabled=false,...props}:ChipGroupProps){
 const [internal,setInternal]=useState(defaultValue),[focused,setFocused]=useState<string|null>(null);const selected=value??internal;const enabled=options.filter(item=>typeof item==='string'||!item.disabled).map(item=>typeof item==='string'?item:item.value);const focusValue=enabled.find(v=>selected.includes(v))??(focused&&enabled.includes(focused)?focused:enabled[0]);
 const toggleSingle=!multiple&&deselectable;
 function toggle(v:string){const exists=selected.includes(v);const next=multiple?(exists?selected.filter(x=>x!==v):[...selected,v]):exists?(deselectable?[]:selected):[v];if(next===selected)return;if(value===undefined)setInternal(next);onValueChange?.(next)}
 return <>
   <style href="biu-chip-group-v1" precedence="default">{css}</style>
   <div role={multiple||toggleSingle?'group':'radiogroup'} {...props} data-biu="chip-group" data-scrollable={scrollable||undefined}>
     {options.map(item=>{
       const option=typeof item==='string'?{value:item,label:item}:item;
       const active=selected.includes(option.value);
       return <button
         key={option.value}
         type="button"
         role={toggleSingle?undefined:multiple?'checkbox':'radio'}
         tabIndex={multiple?undefined:(option.value===focusValue?0:-1)}
         aria-pressed={toggleSingle?active:undefined}
         aria-checked={toggleSingle?undefined:active}
         data-biu="chip"
         data-size={size}
         data-variant={variant}
         disabled={disabled||option.disabled}
         onFocus={()=>setFocused(option.value)}
         onKeyDown={event=>{if(multiple||!['ArrowRight','ArrowLeft','ArrowDown','ArrowUp','Home','End'].includes(event.key))return;event.preventDefault();const buttons=Array.from(event.currentTarget.parentElement!.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'));if(!buttons.length)return;const index=Math.max(0,buttons.indexOf(event.currentTarget));const next=event.key==='Home'?buttons[0]:event.key==='End'?buttons[buttons.length-1]:buttons[(index+(event.key==='ArrowRight'||event.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length];next?.focus();if(next&&next!==event.currentTarget)next.click()}}
         onClick={()=>toggle(option.value)}
       >
         {showCheck&&<span data-biu="chip-check" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>}
         {option.icon&&<span data-biu="chip-icon" aria-hidden="true">{option.icon}</span>}
         <span>{option.label??option.value}</span>
         {option.count!==undefined&&<span data-biu="chip-count">{option.count}</span>}
       </button>;
     })}
   </div>
 </>;
}
