'use client';
import React, {useImperativeHandle,useRef, type CSSProperties, type ReactNode, type Ref, type UIEventHandler} from 'react';
import {ScrollArea as BaseScrollArea} from '@base-ui/react/scroll-area';
import {DirectionProvider} from '@base-ui/react/direction-provider';

export type ScrollAreaProps = Omit<React.ComponentProps<'div'>,'onScroll'> & {
 children:ReactNode; orientation?:'vertical'|'horizontal'|'both'; type?:'hover'|'scroll'|'always'; fade?:boolean;
 maxHeight?:number|string; viewportRef?:Ref<HTMLDivElement>; onScroll?:UIEventHandler<HTMLDivElement>;
};
export function ScrollArea({children,orientation='vertical',type='hover',fade=false,maxHeight,viewportRef,onScroll,style,dir,'aria-label':label,'aria-labelledby':labelledBy,...props}:ScrollAreaProps){
 const viewport=useRef<HTMLDivElement>(null);useImperativeHandle(viewportRef,()=>viewport.current!,[]);
 const handleKeyDown=(event:React.KeyboardEvent<HTMLDivElement>)=>{
  props.onKeyDown?.(event);
  if(event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if(event.key!=='ArrowLeft' && event.key!=='ArrowRight') return;
  const view=viewport.current;
  if(orientation==='vertical' || !view || event.target!==view || view.scrollWidth<=view.clientWidth) return;
  // Safari does not scroll this focused viewport horizontally with the arrow keys.
  view.scrollLeft+=event.key==='ArrowRight'?40:-40;
  event.preventDefault();
 };
 const pageTrack=(event:React.PointerEvent<HTMLDivElement>)=>{props.onPointerDownCapture?.(event);if(event.defaultPrevented||event.button!==0)return;const target=event.target as Element,bar=target.closest<HTMLElement>('[data-biu="scroll-bar"]');if(!bar||bar.closest('[data-biu="scroll-area"]')!==event.currentTarget||target.closest('[data-biu="scroll-thumb"]')||!viewport.current)return;const thumb=bar.querySelector<HTMLElement>('[data-biu="scroll-thumb"]');if(!thumb)return;const rect=thumb.getBoundingClientRect(),vertical=bar.dataset.orientation==='vertical',coordinate=vertical?event.clientY:event.clientX,start=vertical?rect.top:rect.left,end=vertical?rect.bottom:rect.right;if(coordinate>=start&&coordinate<=end)return;const amount=(coordinate<start?-1:1)*(vertical?viewport.current.clientHeight:viewport.current.clientWidth)*.9;event.preventDefault();event.stopPropagation();viewport.current.scrollBy({[vertical?'top':'left']:amount,behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches?'auto':'smooth'});};
 const viewStyle:CSSProperties={overflowX:orientation==='vertical'?'hidden':'scroll',overflowY:orientation==='horizontal'?'hidden':'scroll'};
 const scroll=<BaseScrollArea.Root {...props} dir={dir} data-biu="scroll-area" data-orientation={orientation} data-type={type} data-fade={fade||undefined} onKeyDown={handleKeyDown} onPointerDownCapture={pageTrack} style={{...style,maxHeight:maxHeight??style?.maxHeight}}>
  <BaseScrollArea.Viewport data-biu="scroll-viewport" aria-label={label} aria-labelledby={labelledBy} role={label||labelledBy?'region':undefined} ref={viewport} onScroll={onScroll} style={viewStyle}><BaseScrollArea.Content data-biu="scroll-content" style={{minWidth:orientation==='vertical'?0:'fit-content'}}>{children}</BaseScrollArea.Content></BaseScrollArea.Viewport>
  {orientation!=='horizontal'&&<BaseScrollArea.Scrollbar data-biu="scroll-bar" orientation="vertical"><BaseScrollArea.Thumb data-biu="scroll-thumb"/></BaseScrollArea.Scrollbar>}
  {orientation!=='vertical'&&<BaseScrollArea.Scrollbar data-biu="scroll-bar" orientation="horizontal"><BaseScrollArea.Thumb data-biu="scroll-thumb"/></BaseScrollArea.Scrollbar>}
  {orientation==='both'&&<BaseScrollArea.Corner data-biu="scroll-corner"/>}
 </BaseScrollArea.Root>;
 return <><style href="biu-scroll-area-v1" precedence="default">{css}</style>{dir?<DirectionProvider direction={dir==='rtl'?'rtl':'ltr'}>{scroll}</DirectionProvider>:scroll}</>;
}
const css=`
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
@layer components.biu-base {
@property --biu-sa-y-start{syntax:"<length>";inherits:false;initial-value:0px}@property --biu-sa-y-end{syntax:"<length>";inherits:false;initial-value:0px}@property --biu-sa-x-start{syntax:"<length>";inherits:false;initial-value:0px}@property --biu-sa-x-end{syntax:"<length>";inherits:false;initial-value:0px}
[data-biu="scroll-area"]{--sa-thumb:rgba(0,0,0,.2);--sa-thumb-hover:rgba(0,0,0,.34);position:relative;min-width:0;min-height:0;max-width:100%}
[data-biu="scroll-viewport"]{width:100%;height:100%;max-height:inherit;scrollbar-width:none;outline:none}
[data-biu="scroll-area"][data-fade] [data-biu="scroll-viewport"]{--biu-sa-y-start:min(24px,var(--scroll-area-overflow-y-start,0px));--biu-sa-y-end:min(24px,var(--scroll-area-overflow-y-end,0px));--biu-sa-x-start:min(24px,var(--scroll-area-overflow-x-start,0px));--biu-sa-x-end:min(24px,var(--scroll-area-overflow-x-end,0px));transition:--biu-sa-y-start 160ms ease,--biu-sa-y-end 160ms ease,--biu-sa-x-start 160ms ease,--biu-sa-x-end 160ms ease}
[data-biu="scroll-viewport"]::-webkit-scrollbar{display:none}[data-biu="scroll-area"]:has(>[data-biu="scroll-viewport"]:focus-visible){outline:2px solid var(--biu-color-focus, rgba(0,96,226,.7));outline-offset:-2px}
[data-biu="scroll-area"][data-fade][data-orientation="vertical"] [data-biu="scroll-viewport"]{mask-image:linear-gradient(to bottom,transparent 0,#000 var(--biu-sa-y-start),#000 calc(100% - var(--biu-sa-y-end)),transparent 100%)}
[data-biu="scroll-area"][data-fade][data-orientation="horizontal"] [data-biu="scroll-viewport"]{mask-image:linear-gradient(to right,transparent 0,#000 var(--biu-sa-x-start),#000 calc(100% - var(--biu-sa-x-end)),transparent 100%)}
[data-biu="scroll-area"][data-fade][data-orientation="both"] [data-biu="scroll-viewport"]{mask-image:linear-gradient(to bottom,transparent 0,#000 var(--biu-sa-y-start),#000 calc(100% - var(--biu-sa-y-end)),transparent 100%),linear-gradient(to right,transparent 0,#000 var(--biu-sa-x-start),#000 calc(100% - var(--biu-sa-x-end)),transparent 100%);mask-composite:intersect}
[data-biu="scroll-area"][data-fade][data-orientation="both"]:is([dir="rtl"],:dir(rtl)) [data-biu="scroll-viewport"]{mask-image:linear-gradient(to bottom,transparent 0,#000 var(--biu-sa-y-start),#000 calc(100% - var(--biu-sa-y-end)),transparent 100%),linear-gradient(to left,transparent 0,#000 var(--biu-sa-x-start),#000 calc(100% - var(--biu-sa-x-end)),transparent 100%);mask-composite:intersect}
[data-biu="scroll-area"][data-fade][data-orientation="horizontal"]:is([dir="rtl"],:dir(rtl)) [data-biu="scroll-viewport"]{mask-image:linear-gradient(to left,transparent 0,#000 var(--biu-sa-x-start),#000 calc(100% - var(--biu-sa-x-end)),transparent 100%)}
[data-biu="scroll-bar"]{z-index:2;box-sizing:border-box;display:flex;align-items:center;justify-content:center;opacity:0;pointer-events:none;transition:opacity 280ms cubic-bezier(.22,1,.36,1);touch-action:none;user-select:none}[data-biu="scroll-bar"][data-orientation="vertical"]{width:10px;margin:2px 0;align-items:flex-start;justify-content:flex-end;padding-inline-end:2px}[data-biu="scroll-bar"][data-orientation="horizontal"]{height:10px;margin:0 2px;justify-content:flex-start;align-items:flex-end;padding-bottom:2px}[data-biu="scroll-area"][data-type="always"] [data-biu="scroll-bar"],[data-biu="scroll-area"][data-type="hover"] [data-biu="scroll-bar"][data-hovering],[data-biu="scroll-bar"][data-scrolling]{opacity:1;pointer-events:auto}
[data-biu="scroll-bar"][data-scrolling]{transition-duration:120ms}[data-biu="scroll-thumb"]{background:var(--sa-thumb);border-radius:999px;transition:background-color 150ms,width 150ms cubic-bezier(.22,1,.36,1),height 150ms cubic-bezier(.22,1,.36,1)}[data-biu="scroll-bar"][data-orientation="vertical"] [data-biu="scroll-thumb"]{width:5px}[data-biu="scroll-bar"][data-orientation="horizontal"] [data-biu="scroll-thumb"]{height:5px}[data-biu="scroll-bar"][data-orientation="vertical"]:hover [data-biu="scroll-thumb"]{width:7px;background:var(--sa-thumb-hover)}[data-biu="scroll-bar"][data-orientation="horizontal"]:hover [data-biu="scroll-thumb"]{height:7px;background:var(--sa-thumb-hover)}
html[data-appearance="dark"] [data-biu="scroll-area"]{--sa-thumb:rgba(255,255,255,.2);--sa-thumb-hover:rgba(255,255,255,.34)}html[data-biu-theme="comic"] [data-biu="scroll-area"]{--sa-thumb:#171717;--sa-thumb-hover:#171717}html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="scroll-area"]{--sa-thumb:#f5edc8;--sa-thumb-hover:#ffe05a}
@media(prefers-reduced-motion:reduce){[data-biu="scroll-bar"],[data-biu="scroll-thumb"],[data-biu="scroll-area"][data-fade] [data-biu="scroll-viewport"]{transition:none}}
}
`;
