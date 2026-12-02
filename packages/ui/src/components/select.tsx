'use client';
import { useEffect, useId, useMemo, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Select as Primitive } from '@base-ui/react/select';

export type SelectOption = { value: string; label: string; disabled?: boolean; description?: ReactNode; icon?: ReactNode; hidden?: boolean };
export type SelectProps = { id?: string; label: ReactNode; options: readonly SelectOption[]; value: string | null; onValueChange: (value: string | null) => void; disabled?: boolean; size?: 'sm' | 'md' | 'lg'; placeholder?: string; hint?: ReactNode; error?: ReactNode; className?: string; popupClassName?: string; popupAlign?: 'start' | 'center' | 'end' };

function skipDisabled(event: KeyboardEvent<HTMLDivElement>) {
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
  const items = [...event.currentTarget.querySelectorAll<HTMLElement>('[data-biu="select-item"]')];
  const index = items.indexOf(document.activeElement as HTMLElement);
  if (index < 0 || items.length === 0) return;
  const direction = event.key === 'ArrowDown' ? 1 : -1;
  let next = (index + direction + items.length) % items.length;
  if (!items[next]?.hasAttribute('data-disabled')) return;
  while (next !== index && items[next]?.hasAttribute('data-disabled')) next = (next + direction + items.length) % items.length;
  event.preventDefault(); event.stopPropagation();
  items[next]?.focus();
}

export function Select({ id, label, options, value, onValueChange, disabled, size = 'md', placeholder = 'Select an option', hint, error, className, popupClassName, popupAlign = 'center' }: SelectProps) {
  const messageId = useId();
  const rootItems = useMemo(() => [...options], [options]);
  const message = error || hint;
  const selected = options.find(option => option.value === value);
  const [list, setList] = useState<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => { if (disabled) setOpen(false); }, [disabled]);
  const [pointerLabelFocus, setPointerLabelFocus] = useState(false);
  useEffect(() => {
    if (!list) return;
    const highlight = list.querySelector<HTMLElement>('[data-biu="select-highlight"]');
    if (!highlight) return;
    let frame = 0;
    const update = () => {
      const item = list.querySelector<HTMLElement>('[data-biu="select-item"][data-highlighted]:not([data-disabled])');
      if (!item) { highlight.removeAttribute('data-visible'); highlight.removeAttribute('data-ready'); return; }
      highlight.style.transform = `translateY(${item.offsetTop}px)`;
      highlight.style.height = `${item.offsetHeight}px`;
      if (!highlight.hasAttribute('data-visible')) {
        highlight.setAttribute('data-visible', '');
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => highlight.setAttribute('data-ready', ''));
      }
    };
    const observer = new MutationObserver(update);
    observer.observe(list, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-highlighted', 'data-disabled'] });
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    resize?.observe(list);
    update();
    return () => { observer.disconnect(); resize?.disconnect(); cancelAnimationFrame(frame); };
  }, [list]);
  return <><style href="biu-select-v1" precedence="default">{css}</style>
    <Primitive.Root value={value} onValueChange={next => onValueChange(next)} disabled={disabled} open={open && !disabled} onOpenChange={setOpen} items={rootItems}>
      <div className={className} data-biu="select" data-size={size} data-disabled={disabled || undefined}><div data-biu="select-head"><Primitive.Label data-biu="select-label" onPointerDown={() => setPointerLabelFocus(true)}>{label}</Primitive.Label></div>
        <Primitive.Trigger id={id} data-biu="select-trigger" data-size={size} data-pointer-label-focus={pointerLabelFocus || undefined} onBlur={() => setPointerLabelFocus(false)} onKeyDown={() => setPointerLabelFocus(false)} onPointerDown={() => setPointerLabelFocus(false)} aria-invalid={error ? true : undefined} aria-describedby={message ? messageId : undefined}>
          {selected?.icon && <span data-biu="select-option-icon" aria-hidden="true">{selected.icon}</span>}
          <Primitive.Value data-biu="select-value" placeholder={placeholder}/><Primitive.Icon data-biu="select-icon"><svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg></Primitive.Icon>
        </Primitive.Trigger>
        {message && <p id={messageId} data-biu="select-message" data-invalid={error ? '' : undefined}>{message}</p>}
      </div>
      <Primitive.Portal><Primitive.Positioner sideOffset={4} align={popupAlign} alignItemWithTrigger={false} data-biu="select-positioner"><Primitive.Popup className={popupClassName} data-biu="select-popup" onKeyDownCapture={skipDisabled}><Primitive.List ref={setList} data-biu="select-list"><span data-biu="select-highlight" aria-hidden="true"/>{options.filter(option=>!option.hidden).map(option=><Primitive.Item key={option.value} value={option.value} disabled={option.disabled} data-biu="select-item">{option.icon && <span data-biu="select-option-icon" aria-hidden="true">{option.icon}</span>}<span data-biu="select-item-text"><Primitive.ItemText>{option.label}</Primitive.ItemText>{option.description && <span data-biu="select-description">{option.description}</span>}</span><span data-biu="select-check" aria-hidden="true"><svg viewBox="0 0 16 16" fill="none"><path pathLength="1" d="m3.5 8 3 3 6-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg></span></Primitive.Item>)}</Primitive.List></Primitive.Popup></Primitive.Positioner></Primitive.Portal>
    </Primitive.Root></>;
}
const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
@layer components.biu-base {
[data-biu="select"]{display:flex;flex-direction:column;gap:var(--biu-space-6, 6px);min-width:0;font:13px/20px var(--biu-font-sans, Inter,InterVariable,ui-sans-serif,system-ui,sans-serif);color:rgba(0,0,0,.88)}
[data-biu="select-head"]{display:flex;align-items:baseline;min-width:0} [data-biu="select-label"]{align-self:flex-start;max-width:100%;overflow-wrap:anywhere;font-weight:500;color:#000}
[data-biu="select"][data-disabled]{opacity:.55} [data-biu="select-message"]{margin:0;font-size:12px;line-height:16px;color:rgba(0,0,0,.46)} [data-biu="select-message"][data-invalid]{color:#c4320a}
[data-biu="select-trigger"][aria-invalid="true"]{box-shadow:0 0 0 1px rgba(240,68,56,.55),0 1px 2px rgba(0,0,0,.05)}
[data-biu="select-trigger"][data-size="sm"]{height:var(--biu-control-sm, 28px);padding-left:8px;border-radius:var(--biu-radius-control, 11px)} [data-biu="select-trigger"][data-size="lg"]{height:var(--biu-control-lg, 36px);padding-left:12px;border-radius:var(--biu-radius-control, 11px);font-size:14px}
[data-biu="select-value"]{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis} [data-biu="select-value"][data-placeholder]{color:var(--biu-color-muted, rgba(0,0,0,.58))}
[data-biu="select-trigger"]{display:flex;align-items:center;justify-content:space-between;gap:var(--biu-space-8, 8px);box-sizing:border-box;width:100%;height:var(--biu-control-md, 32px);min-width:0;padding:0 10px 0 12px;border:0;border-radius:var(--biu-radius-control, 11px);background:var(--biu-bg-secondary, linear-gradient(180deg,#ffffff 0%,#f4f4f6 100%));box-shadow:var(--biu-shadow-control, inset 0 1px 0 rgba(255,255,255,.95),inset 0 -1px 0 rgba(0,0,0,.06),0 0 0 .5px rgba(0,0,0,.11),0 2px 4px -1px rgba(0,0,0,.06));font:inherit;color:inherit;text-align:left;cursor:pointer;transition:box-shadow var(--biu-duration-quick, 170ms) var(--biu-ease-out, cubic-bezier(.22,1,.36,1)),transform var(--biu-duration-instant, 120ms) var(--biu-ease-out, cubic-bezier(.22,1,.36,1))}
[data-biu="select-trigger"]:hover:not([aria-invalid="true"]){background:var(--biu-bg-secondary-hover, linear-gradient(180deg,#ffffff 0%,#ededf0 100%));box-shadow:var(--biu-shadow-control-hover, inset 0 1px 0 #ffffff,inset 0 -1px 0 rgba(0,0,0,.08),0 0 0 .5px rgba(0,0,0,.16),0 4px 10px -3px rgba(0,0,0,.1))} [data-biu="select-trigger"][data-popup-open]:not([aria-invalid="true"]){box-shadow:0 0 0 1.5px rgba(20,20,22,.42),var(--biu-shadow-focus-ring, 0 0 0 4px rgba(20,20,22,.09))}
[data-biu="select-trigger"]:active:not(:disabled){transform:translateY(1px) scale(.985)}
[data-biu="select-trigger"]:focus-visible:not([data-pointer-label-focus]){outline:2px solid var(--biu-color-focus, rgba(20,20,22,.75));outline-offset:2px}
[data-biu="select-trigger"][data-pointer-label-focus]:focus{outline:none}
[data-biu="select-trigger"]:disabled{cursor:not-allowed;background:var(--biu-color-subtle, #f6f6f6)}
[data-biu="select-icon"]{display:grid;width:16px;height:16px;place-items:center;color:var(--biu-color-muted, rgba(0,0,0,.45));transition:transform var(--biu-duration-slow, 260ms) cubic-bezier(.4,0,.2,1)} [data-popup-open] [data-biu="select-icon"]{transform:rotate(180deg)} [data-biu="select-icon"] svg{width:16px;height:16px}
[data-biu="select-positioner"]{z-index:1000;outline:0} [data-biu="select-popup"]{box-sizing:border-box;min-width:var(--anchor-width);max-height:var(--available-height);overflow:auto;padding:4px;border-radius:var(--biu-radius-panel, 16px);background:var(--biu-color-surface, #fff);box-shadow:var(--biu-shadow-popup, 0 0 0 .5px rgba(0,0,0,.1),0 14px 34px -8px rgba(0,0,0,.18),0 4px 10px -3px rgba(0,0,0,.08));font:13px/20px var(--biu-font-sans, Inter,InterVariable,ui-sans-serif,system-ui,sans-serif);color:var(--biu-color-text, rgba(20,20,22,.92));transform-origin:var(--transform-origin);transition:opacity var(--biu-duration-quick, 170ms) var(--biu-ease-out, cubic-bezier(.22,1,.36,1)),transform var(--biu-duration-quick, 170ms) var(--biu-ease-out, cubic-bezier(.22,1,.36,1))} [data-biu="select-popup"][data-starting-style],[data-biu="select-popup"][data-ending-style]{opacity:0;transform:translateY(-6px) scale(.93)}
[data-biu="select-popup"][data-side="top"][data-starting-style],[data-biu="select-popup"][data-side="top"][data-ending-style]{transform:translateY(6px) scale(.93)}
[data-biu="select-popup"]{scrollbar-width:thin;scrollbar-color:rgba(0,0,0,.28) transparent}[data-biu="select-popup"]::-webkit-scrollbar{width:6px;height:6px}[data-biu="select-popup"]::-webkit-scrollbar-thumb{background:rgba(0,0,0,.28);border-radius:999px}
[data-biu="select-list"]{position:relative} [data-biu="select-highlight"]{position:absolute;top:0;left:0;right:0;border-radius:var(--biu-radius-control, 11px);background:var(--biu-color-hover, rgba(24,24,27,.045));pointer-events:none;opacity:0} [data-biu="select-highlight"][data-visible]{opacity:1} [data-biu="select-highlight"][data-ready]{transition:transform var(--biu-duration-base, 200ms) var(--biu-ease-out, cubic-bezier(.22,1,.36,1)),height var(--biu-duration-base, 200ms) var(--biu-ease-out, cubic-bezier(.22,1,.36,1)),opacity 100ms}
[data-biu="select-item"]{position:relative;display:flex;align-items:center;gap:var(--biu-space-8, 8px);min-height:32px;box-sizing:border-box;padding:6px 8px;border-radius:var(--biu-radius-control, 11px);outline:0;cursor:pointer;user-select:none} [data-biu="select-item"][data-disabled]{opacity:.4;cursor:default} [data-biu="select-item"][data-disabled]:focus-visible{opacity:1;outline:2px solid var(--biu-color-focus, rgba(20,20,22,.75));outline-offset:-2px} [data-biu="select-item"][data-disabled]:focus-visible>*{opacity:.4} [data-biu="select-item"][data-selected] [data-biu="select-item-text"]{font-weight:500}
[data-biu="select-item-text"]{display:grid;flex:1;min-width:0} [data-biu="select-item-text"]>*{overflow:hidden;white-space:nowrap;text-overflow:ellipsis} [data-biu="select-description"]{font-size:12px;line-height:16px;color:rgba(0,0,0,.46);font-weight:400}
[data-biu="select-option-icon"],[data-biu="select-check"]{display:grid;place-items:center;flex:none;width:16px;height:16px} [data-biu="select-option-icon"]{color:rgba(0,0,0,.45)} [data-biu="select-option-icon"] svg,[data-biu="select-option-icon"] img,[data-biu="select-check"] svg{width:100%;height:100%} [data-biu="select-check"] path{stroke-dasharray:1;stroke-dashoffset:1;transition:stroke-dashoffset 200ms cubic-bezier(.4,0,.2,1)} [data-biu="select-item"][data-selected] [data-biu="select-check"] path{stroke-dashoffset:0;transition-duration:260ms}
@media(pointer:coarse){[data-biu="select-trigger"]{height:38px;font-size:16px} [data-biu="select-trigger"][data-size="sm"]{height:34px;font-size:16px} [data-biu="select-trigger"][data-size="lg"]{height:40px;font-size:16px} [data-biu="select-item"]{min-height:40px;font-size:15px}} @media(prefers-reduced-motion:reduce){[data-biu="select-trigger"],[data-biu="select-icon"],[data-biu="select-popup"],[data-biu="select-highlight"]{transition:none!important} [data-biu="select-check"] path{transition:none}}
html:not([data-appearance="dark"]) :is([data-biu="select-description"],[data-biu="select-message"]:not([data-invalid])){color:var(--biu-color-supporting, rgba(0,0,0,.61))}
html:not([data-appearance="dark"]) [data-biu="select-value"][data-placeholder]{color:rgba(0,0,0,.58)}
}
@layer components.biu-appearance {
html[data-appearance="dark"] [data-biu="select-message"]:not([data-invalid]){color:#b3b3b3}
html[data-appearance="dark"] [data-biu="select-value"][data-placeholder]{color:var(--biu-color-muted, #a6a6a6)}
html[data-appearance="dark"] [data-biu="select-trigger"]:disabled{background:var(--biu-color-subtle, rgba(255,255,255,.06));color:rgba(255,255,255,.45)}
}
`;
