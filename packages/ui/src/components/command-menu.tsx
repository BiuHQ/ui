'use client';
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Combobox } from '@base-ui/react/combobox';
import { ScrollArea } from './scroll-area';
const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export type CommandItem = { id: string; label: string; hint?: string; icon?: ReactNode; keys?: string[]; keywords?: string[]; disabled?: boolean };
export type CommandGroup = { id: string; label: string; commands: readonly CommandItem[] };
export type CommandMenuProps = {
  groups: readonly CommandGroup[];
  onRun: (id: string, query?: string) => void;
  onClose?: () => void;
  placeholder?: string;
  label?: string;
  listLabel?: string;
  askLabel?: (query: string) => string;
  askFallback?: boolean;
  assistantGroupLabel?: string;
  emptyText?: string;
  sectionHint?: string;
  openHint?: string;
  autoFocus?: boolean;
  className?: string;
};

export function CommandMenu({ groups, onRun, onClose, placeholder = 'Type a command or search…', label = 'Command', listLabel = 'Commands', askLabel = query => `Ask assistant about “${query}”`, askFallback = true, assistantGroupLabel = 'Assistant', emptyText = 'No commands found.', sectionHint = 'to jump between sections', openHint = 'to open', autoFocus = false, className }: CommandMenuProps) {
  const root = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null), list = useRef<HTMLDivElement>(null), highlight = useRef<HTMLSpanElement>(null);
  const [query, setQuery] = useState(''), [active, setActive] = useState<string | null>(null), [lit, setLit] = useState(true), [announcement, setAnnouncement] = useState('');
  const term = query.trim().toLocaleLowerCase();
  const filtered = groups.map(group => ({...group, commands: group.commands.filter(item => !term || [item.label, item.hint ?? '', ...(item.keywords ?? [])].some(text => text.toLocaleLowerCase().includes(term)))})).filter(group => group.commands.length);
  const latestRef = useRef({ groups, filtered, onRun });
  latestRef.current = { groups, filtered, onRun };
  const ask = term && askFallback ? {id:'__biu_ask__', label:askLabel(query.trim()), icon:<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true"><path d="M8 2l1.5 4.5L14 8l-4.5 1.5L8 14 6.5 9.5 2 8l4.5-1.5z"/></svg>} : null;
  const visible = [...(ask ? [{...ask, group:'__biu_assistant__'}] : []), ...filtered.flatMap(group => group.commands.filter(item => !item.disabled).map(item => ({...item, group:group.id})))];
  const current = visible.find(item => item.id === active) ?? visible[0];
  const menuGroups = [...(ask ? [{value: '__biu_assistant__', label: assistantGroupLabel, items: [ask]}] : []), ...groups.map(group => ({value: group.id, label: group.label, items: group.commands.filter(item => !item.disabled)}))];
  const run = (id: string) => { const item = visible.find(entry => entry.id === id); if (!item) return; onRun(id === '__biu_ask__' ? 'ask' : id, id === '__biu_ask__' ? query.trim() : undefined); setAnnouncement(item.label); };
  useEffect(() => { if (!query || !visible.length) return; const frame = requestAnimationFrame(() => { if (document.activeElement === input.current && !input.current?.getAttribute('aria-activedescendant')) { input.current?.dispatchEvent(new globalThis.KeyboardEvent('keydown', {key:'ArrowDown', bubbles:true})); setLit(true); } }); return () => cancelAnimationFrame(frame); }, [query]);
  useEffect(() => { if (!announcement) return; const timer = setTimeout(() => setAnnouncement(''), 2000); return () => clearTimeout(timer); }, [announcement]);
  useEffect(() => {
    const hotkey = (event: globalThis.KeyboardEvent) => {
      if (event.defaultPrevented || !(event.metaKey || event.ctrlKey) || event.altKey || !root.current?.getClientRects().length) return;
      if (event.key.toLowerCase() === 'k') { event.preventDefault(); input.current?.focus(); setLit(true); }
      else if (/^[1-5]$/.test(event.key) && root.current?.contains(document.activeElement)) {
        event.preventDefault();
        const { groups: currentGroups, filtered: currentFiltered, onRun: currentOnRun } = latestRef.current;
        const ordered = [...currentFiltered.filter(g => g.id === 'suggestions'), ...currentFiltered.filter(g => g.id !== 'suggestions')];
        let item = ordered.flatMap(g => g.commands).find(cmd => !cmd.disabled && cmd.keys?.includes(event.key));
        if (!item) {
          const allSuggestions = currentGroups.find(g => g.id === 'suggestions')?.commands;
          const keyIsAssigned = allSuggestions?.some(cmd => cmd.keys?.includes(event.key));
          const filteredSuggestions = currentFiltered.find(g => g.id === 'suggestions')?.commands;
          const candidate = filteredSuggestions?.[Number(event.key) - 1];
          if (!keyIsAssigned && candidate && !candidate.disabled && !candidate.keys?.some(key => /^\d$/.test(key))) {
            item = candidate;
          }
        }
        if (item) { currentOnRun(item.id); setAnnouncement(item.label); }
      }
    };
    document.addEventListener('keydown', hotkey); return () => document.removeEventListener('keydown', hotkey);
  }, []);
  useIsomorphicLayoutEffect(() => {
    const bar = highlight.current, container = list.current;
    if (!bar || !container || !current) return;
    const target = [...container.querySelectorAll<HTMLElement>('[data-biu="command-item"]')].find(node => node.dataset.commandId === current.id);
    if (!target) return;
    const update = () => { bar.style.transform = `translateY(${target.offsetTop}px)`; bar.style.height = `${target.offsetHeight}px`; };
    update(); const frame = requestAnimationFrame(() => bar.setAttribute('data-ready',''));
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update); observer?.observe(target); observer?.observe(container);
    return () => { cancelAnimationFrame(frame); observer?.disconnect(); };
  }, [current?.id, query, groups]);
  function keyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); if (query) setQuery(''); else onClose?.(); }
    else if ((event.key === 'PageUp' || event.key === 'PageDown') && visible.length) {
      const sectionIds = [...new Set(visible.map(item => item.group))];
      if (sectionIds.length > 1) {
        event.preventDefault();
        const at = sectionIds.indexOf(current?.group ?? sectionIds[0]);
        const next = sectionIds[(at + (event.key === 'PageUp' ? -1 : 1) + sectionIds.length) % sectionIds.length];
        const target = visible.findIndex(item => item.group === next);
        const targetItem = visible[target];
        const targetNode = targetItem
          ? [...(list.current?.querySelectorAll<HTMLElement>('[data-biu="command-item"]') ?? [])].find(
              node => node.dataset.commandId === targetItem.id,
            )
          : null;
        if (targetNode) {
          targetNode.dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
          targetNode.scrollIntoView?.({ block: 'nearest' });
          setLit(true);
        }
      }
    }
  }
  const row = (item: CommandItem) => <Combobox.Item key={item.id} value={item} disabled={item.disabled} data-biu="command-item" data-command-id={item.id} data-highlighted={current?.id === item.id && lit || undefined} data-biu-active={current?.id === item.id && lit || undefined}><span data-biu="command-icon" aria-hidden="true">{item.icon}</span><span data-biu="command-text"><span>{item.label}</span>{item.hint && <span data-biu="command-hint">{item.hint}</span>}</span>{item.keys && <span data-biu="command-keys" aria-hidden="true">{item.keys.map((key,i)=><kbd key={i}>{key}</kbd>)}</span>}</Combobox.Item>;
  return <><style href="biu-command-menu-v1" precedence="default">{css}</style><div ref={root} data-biu="command-menu" className={className}>
    <Combobox.Root items={menuGroups} inline open autoHighlight loopFocus value={null} inputValue={query} itemToStringLabel={(item: CommandItem) => item.label} isItemEqualToValue={(a: CommandItem, b: CommandItem) => a.id === b.id} filter={(item: CommandItem, value: string) => item.id === '__biu_ask__' || [item.label, item.hint ?? '', ...(item.keywords ?? [])].some(text => text.toLocaleLowerCase().includes(value.trim().toLocaleLowerCase()))} onInputValueChange={(value, details) => { if (details.reason === 'input-change') { setQuery(value); setLit(true); } }} onItemHighlighted={(item, details) => { if (item) { setActive(item.id); if (details.reason !== 'none') setLit(true); } }} onValueChange={item => {if (item) run(item.id);}}>
    <label data-biu="command-search"><svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="7" cy="7" r="4.5"/><path d="m10.5 10.5 3 3"/></svg><Combobox.Input ref={input} autoFocus={autoFocus} onFocus={() => { if (!input.current?.getAttribute('aria-activedescendant') && visible.length) input.current?.dispatchEvent(new globalThis.KeyboardEvent('keydown', {key:'ArrowDown', bubbles:true})); }} aria-label={label} autoComplete="off" placeholder={placeholder} onKeyDown={keyDown}/><kbd aria-hidden="true">↵</kbd></label>
    <ScrollArea data-slot="command-list-scroll" maxHeight={360}>
      <Combobox.List ref={list} data-biu="command-list" aria-label={listLabel} onPointerLeave={()=>{setLit(false);highlight.current?.removeAttribute('data-ready')}}><span ref={highlight} data-biu="command-highlight" data-visible={lit && Boolean(current) || undefined} aria-hidden="true"/>{ask && <Combobox.Group data-biu="command-group"><Combobox.GroupLabel data-biu="command-group-label">{assistantGroupLabel}</Combobox.GroupLabel>{row(ask)}</Combobox.Group>}{filtered.map(group => <Combobox.Group key={group.id} data-biu="command-group"><Combobox.GroupLabel data-biu="command-group-label">{group.label}</Combobox.GroupLabel>{group.commands.map(item => item.disabled ? <div key={item.id} role="option" aria-disabled="true" data-disabled="" data-biu="command-item"><span data-biu="command-icon" aria-hidden="true">{item.icon}</span><span data-biu="command-text">{item.label}</span></div> : row(item))}</Combobox.Group>)}{!visible.length && !filtered.length && <div data-biu="command-empty">{emptyText}</div>}</Combobox.List>
    </ScrollArea>
    </Combobox.Root>
    <div data-biu="command-footer">{announcement ? <span data-biu="command-feedback"><span aria-hidden="true">✓</span> {announcement}</span> : <span><kbd>PgUp</kbd> <kbd>PgDn</kbd> {sectionHint}</span>}<span aria-hidden="true">{onClose ? <><kbd>Esc</kbd> to close</> : <><kbd>⌘</kbd><kbd>K</kbd> {openHint}</>}</span></div><span data-biu="command-status" role="status" aria-live="polite">{announcement}</span>
  </div></>;
}

const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
@layer components.biu-base {
[data-biu="command-menu"]{box-sizing:border-box;width:min(600px,100%);max-width:100%;overflow:hidden;border-radius:var(--biu-radius-dialog, 20px);background:var(--biu-color-surface, #fff);color:var(--biu-color-text, rgba(20,20,22,.92));box-shadow:var(--biu-shadow-dialog, 0 0 0 .5px rgba(0,0,0,.1),0 28px 60px -14px rgba(0,0,0,.26),0 6px 16px -4px rgba(0,0,0,.1));font:13px/20px var(--biu-font-sans, Inter,InterVariable,ui-sans-serif,system-ui,sans-serif)}
[data-biu="command-menu"] *{box-sizing:border-box}[data-biu="command-search"]{cursor:text;display:flex;align-items:center;gap:10px;height:48px;padding:0 12px 0 14px;border-bottom:1px solid rgba(0,0,0,.06);color:#888}[data-biu="command-search"] svg{width:16px;height:16px;flex:none;stroke:currentColor;stroke-width:1.3;stroke-linecap:round}[data-biu="command-search"] input{flex:1;min-width:0;padding:0;border:0;outline:0;background:transparent;color:inherit;font:inherit}[data-biu="command-search"] input::placeholder{color:#aaa}[data-biu="command-search"] input{color:#171717}
[data-slot="command-list-scroll"] [data-biu="scroll-viewport"]{overscroll-behavior:contain}
[data-biu="command-list"]{position:relative;padding:0 4px 4px}
[data-biu="command-group"]{position:static}[data-biu="command-group-label"]{display:block;padding:10px 8px 4px;color:#888;text-transform:uppercase;font-size:11px;line-height:16px;letter-spacing:.04em}
[data-biu="command-highlight"]{position:absolute;top:0;left:4px;right:4px;border-radius:var(--biu-radius-control, 11px);background:var(--biu-color-hover, rgba(20,20,22,.05));opacity:0;pointer-events:none}[data-biu="command-highlight"][data-visible]{opacity:1}[data-biu="command-highlight"][data-ready]{transition:transform var(--biu-duration-base, 200ms) var(--biu-ease-out, cubic-bezier(.22,1,.36,1)),height var(--biu-duration-base, 200ms) var(--biu-ease-out, cubic-bezier(.22,1,.36,1)),opacity 100ms}
[data-biu="command-item"]{position:relative;display:flex;align-items:center;gap:var(--biu-space-8, 8px);width:100%;min-height:36px;border:0;border-radius:var(--biu-radius-control, 11px);padding:0 8px;background:transparent;color:inherit;text-align:left;font:inherit;cursor:pointer}[data-biu="command-item"][data-disabled]{opacity:.4;cursor:default}[data-biu="command-icon"]{display:grid;place-items:center;flex:none;width:20px;height:20px;color:#777}[data-biu="command-icon"] svg{max-width:100%;max-height:100%}[data-biu="command-text"]{display:flex;align-items:baseline;gap:var(--biu-space-8, 8px);min-width:0;flex:1;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}[data-biu="command-text"]>span:first-child{min-width:0;overflow:hidden;text-overflow:ellipsis}[data-biu="command-hint"]{overflow:hidden;text-overflow:ellipsis;color:#999;font-size:12px}[data-biu="command-keys"]{display:flex;gap:3px;flex:none;color:#999}[data-biu="command-menu"] kbd{display:inline-grid;place-items:center;min-width:20px;height:20px;padding:0 5px;border:1px solid rgba(0,0,0,.1);border-radius:6px;box-shadow:inset 0 -1px 0 rgba(0,0,0,.08);color:inherit;font-family:var(--biu-font-mono, ui-monospace,monospace);font-size:10px;line-height:16px}
[data-biu="command-item"]:active:not([data-disabled]){transform:scale(.99)}
[data-biu="command-footer"]{display:flex;align-items:center;justify-content:space-between;gap:var(--biu-space-8, 8px);padding:9px 12px;border-top:1px solid rgba(0,0,0,.06);color:#999;font-size:11px;line-height:18px}[data-biu="command-footer"] span{display:flex;align-items:center;gap:4px}[data-biu="command-empty"]{padding:18px 10px;text-align:center;color:#888}[data-biu="command-status"]{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
html:not([data-appearance="dark"]) :is([data-biu="command-group-label"],[data-biu="command-hint"],[data-biu="command-keys"],[data-biu="command-footer"],[data-biu="command-empty"]){color:rgba(0,0,0,.61)}
html:not([data-appearance="dark"]) [data-biu="command-search"] input::placeholder{color:rgba(0,0,0,.61)}
@media(max-width:480px){[data-biu="command-hint"],[data-biu="command-keys"],[data-biu="command-footer"]>span:last-child{display:none}[data-biu="command-footer"] span{white-space:nowrap}}
@media(prefers-reduced-motion:reduce){[data-biu="command-highlight"]{transition:none!important}}
}
`;
