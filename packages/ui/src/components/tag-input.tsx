'use client';
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ClipboardEvent, type KeyboardEvent, type ReactNode, type Ref } from 'react';
import { Popover } from '@base-ui/react/popover';
const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;
const capacityProblem = Symbol('tag-input-capacity');

function RollingNumber({ value }: { value: number }) {
  const previous = useRef(value);
  const before = previous.current;
  useIsomorphicLayoutEffect(() => { previous.current = value; }, [value]);
  return <span data-biu="tag-input-number" aria-hidden="true" data-direction={value < before ? 'down' : 'up'} key={value}>
    {before !== value && <span data-biu="tag-input-number-old">{before}</span>}
    <span data-biu="tag-input-number-new">{value}</span>
  </span>;
}

export type TagInputOption = { value: string; label: string; group?: string; disabled?: boolean; icon?: ReactNode; hint?: string; keywords?: string[] };

export type TagInputProps = {
  value?: string[]; defaultValue?: string[]; onChange?: (tags: string[]) => void;
  label?: ReactNode; hint?: ReactNode; error?: ReactNode; optional?: boolean; optionalText?: string; addMoreText?: string; selectedText?: string; navigationHint?: string; openText?: string; closeText?: string; removeLabel?: (label: string) => string; placeholder?: string;
  messages?: { max?: (count: number) => string; added?: (label: string) => string; addedMany?: (count: number) => string; removed?: (label: string) => string; armed?: (label: string) => string; moreSelected?: (count: number) => string };
  validate?: (tag: string) => true | string; normalize?: (tag: string) => string;
  splitOnSpace?: boolean; max?: number; avatar?: boolean; name?: string; disabled?: boolean;
  options?: readonly TagInputOption[]; emptyMessage?: string;
  comboboxBehavior?: boolean; multiple?: boolean; creatable?: boolean; onCreate?: (text: string) => TagInputOption | void; createLabel?: (text: string) => string; maxVisibleTags?: number; defaultOpen?: boolean;
  id?: string; className?: string; ref?: Ref<HTMLInputElement>; 'aria-label'?: string; 'aria-describedby'?: string;
};

export function TagInput({ value, defaultValue = [], onChange, label, hint, error, optional, optionalText = 'Optional', addMoreText = 'Add more…', selectedText = 'selected', navigationHint = '↑ ↓ to move · ↵ to select', openText = 'Open options', closeText = 'Close options', removeLabel = text => `Remove ${text}`, messages, placeholder, validate, normalize = text => text.trim(), splitOnSpace = false, max, avatar, name, disabled, options, emptyMessage = 'No options found.', comboboxBehavior = false, multiple = true, creatable = false, onCreate, createLabel = text => `Create “${text}”`, maxVisibleTags, defaultOpen = false, id, className, ref, 'aria-label': ariaLabel, 'aria-describedby': describedBy }: TagInputProps) {
  const uid = useId(), inputId = id ?? `${uid}-input`, messageId = `${uid}-message`, countId = `${uid}-count`, overflowId = `${uid}-overflow`;
  const [own, setOwn] = useState(defaultValue), [draft, setDraft] = useState(''), [problem, setProblem] = useState<string | typeof capacityProblem>(''), [armed, setArmed] = useState(false), [flash, setFlash] = useState(''), [announcement, setAnnouncement] = useState('');
  const [entering, setEntering] = useState<string[]>([]);
  const input = useRef<HTMLInputElement>(null), box = useRef<HTMLDivElement>(null), root = useRef<HTMLDivElement>(null), popup = useRef<HTMLDivElement>(null);
  const flashFrame = useRef(0), focusTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => { cancelAnimationFrame(flashFrame.current); clearTimeout(focusTimer.current); }, []);
  const keyboardNavigation = useRef(false);
  const [popupNode, setPopupNode] = useState<HTMLDivElement | null>(null);
  const measureBox = useRef<HTMLDivElement>(null);
  const [fitCount, setFitCount] = useState<number | null>(null);
  const attachPopup = useCallback((node: HTMLDivElement | null) => { popup.current = node; setPopupNode(node); }, []);
  const [open, setOpen] = useState(defaultOpen), [active, setActive] = useState(0), [created, setCreated] = useState<TagInputOption[]>([]);
  const allOptions = useMemo(() => options ? [...options, ...created.filter(item => !options.some(option => option.value === item.value))] : undefined, [options, created]);
  const optionMap = useMemo(() => new Map(allOptions?.map(option => [option.value, option])), [allOptions]);
  const optionsSignature = useMemo(() => allOptions?.map(option => `${option.value}:${option.label}`).join('\u0000'), [allOptions]);
  const initialTags = useRef([...defaultValue]);
  useEffect(() => {
    if (!flash && !entering.length) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setFlash(''); setEntering([]); return; }
    const timer = setTimeout(() => { setFlash(''); setEntering([]); }, 720);
    return () => clearTimeout(timer);
  }, [flash, entering]);
  useEffect(() => {
    const form = input.current?.form;
    if (!form) return;
    const reset = () => { if (value === undefined) setOwn([...initialTags.current]); setDraft(''); setProblem(''); setArmed(false); setFlash(''); setAnnouncement(''); setOpen(false); };
    form.addEventListener('reset', reset);
    return () => form.removeEventListener('reset', reset);
  }, [value]);
  const tags = value ?? own;
  const atCapacity = max != null && tags.length >= max;
  const localError = problem === capacityProblem
    ? (atCapacity ? messages?.max?.(max) ?? `Up to ${max} at a time.` : '')
    : problem;
  const message = error || localError || hint, invalid = Boolean(error || localError);
  useEffect(() => {
    if (!atCapacity && problem === capacityProblem) setProblem('');
  }, [atCapacity, problem]);
  const query = draft.trim().toLocaleLowerCase();
  const visibleOptions = allOptions?.filter(option => [option.label, ...(option.keywords ?? [])].some(text => text.toLocaleLowerCase().includes(query))) ?? [];
  const createOption: TagInputOption | undefined = creatable && query && !allOptions?.some(option => option.label.toLocaleLowerCase() === query || option.value.toLocaleLowerCase() === query) ? {value: draft.trim(), label: createLabel(draft.trim())} : undefined;
  if (createOption) visibleOptions.push(createOption);
  const enabledOptions = visibleOptions.filter(option => !option.disabled);
  const activeOption = enabledOptions[Math.min(active, enabledOptions.length - 1)];
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node) && !popup.current?.contains(event.target as Node)) { setOpen(false); setDraft(''); } };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  useEffect(() => { if (disabled) setOpen(false); }, [disabled]);
  useEffect(() => { if (!open) keyboardNavigation.current = false; }, [open]);
  useEffect(() => {
    if (!open || !activeOption || !options || !keyboardNavigation.current) return;
    const item = document.getElementById(`${uid}-option-${visibleOptions.indexOf(activeOption)}`);
    const list = item?.closest<HTMLElement>('[role="listbox"]');
    if (!item || !list) return;
    const scrollActiveIntoView = () => {
      if (!keyboardNavigation.current || !item.isConnected) return;
      const itemRect = item.getBoundingClientRect(), listRect = list.getBoundingClientRect();
      const footer = list.querySelector<HTMLElement>('[data-biu="tag-input-menu-footer"]');
      const bottom = footer ? Math.min(listRect.bottom, footer.getBoundingClientRect().top) : listRect.bottom;
      if (itemRect.top < listRect.top) list.scrollTop -= listRect.top - itemRect.top;
      else if (itemRect.bottom > bottom) list.scrollTop += itemRect.bottom - bottom;
    };
    const opening = (list.getAnimations?.() ?? []).some(animation => 'transitionProperty' in animation && animation.transitionProperty === 'height' && animation.playState === 'running');
    if (!opening) { scrollActiveIntoView(); return; }
    const onEnd = (event: TransitionEvent) => { if (event.target === list && event.propertyName === 'height') scrollActiveIntoView(); };
    list.addEventListener('transitionend', onEnd);
    return () => list.removeEventListener('transitionend', onEnd);
  }, [open, activeOption, options, uid]);
  useIsomorphicLayoutEffect(() => {
    const highlight = popupNode?.querySelector<HTMLElement>('[data-biu="tag-input-highlight"]');
    const item = popupNode?.querySelector<HTMLElement>('[data-biu="tag-input-option"][data-active]');
    if (!highlight) return;
    if (!item) { highlight.removeAttribute('data-visible'); highlight.removeAttribute('data-ready'); return; }
    const update = () => { highlight.style.transform = `translateY(${item.offsetTop}px)`; highlight.style.height = `${item.offsetHeight}px`; };
    update();
    highlight.setAttribute('data-visible', '');
    const frame = requestAnimationFrame(() => highlight.setAttribute('data-ready', ''));
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    if (popupNode) observer?.observe(popupNode);
    observer?.observe(item);
    return () => { cancelAnimationFrame(frame); observer?.disconnect(); };
  }, [open, popupNode, activeOption?.value, optionsSignature]);
  useIsomorphicLayoutEffect(() => {
    const list = popupNode?.querySelector<HTMLElement>('[data-biu="tag-input-list"]');
    if (!popupNode || !list) return;
    const updateHeight = () => {
      const style = getComputedStyle(popupNode);
      const extra = ['paddingTop','paddingBottom','borderTopWidth','borderBottomWidth'].reduce((sum, key) => sum + (parseFloat(style[key as 'paddingTop']) || 0), 0);
      const footer = popupNode.querySelector<HTMLElement>('[data-biu="tag-input-menu-footer"]');
      const height = `${list.scrollHeight + (footer?.offsetHeight ?? 0) + extra}px`;
      popupNode.style.setProperty('--biu-tag-content-height', height);
      popupNode.closest<HTMLElement>('[data-biu="tag-input-positioner"]')?.style.setProperty('--biu-tag-content-height', height);
    };
    updateHeight();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(updateHeight);
    observer?.observe(list);
    return () => observer?.disconnect();
  }, [popupNode, draft, options]);
  useIsomorphicLayoutEffect(() => {
    if (!comboboxBehavior || !box.current || !measureBox.current) return;
    const field = box.current, measure = measureBox.current;
    const update = () => {
      const width = field.clientWidth;
      if (!width) { setFitCount(null); return; }
      const style = getComputedStyle(field);
      const inner = width - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0);
      const widths = [...measure.querySelectorAll<HTMLElement>('[data-biu-measure-chip]')].map(item => item.getBoundingClientRect().width);
      const overflow = measure.querySelector<HTMLElement>('[data-biu-measure-overflow]')?.getBoundingClientRect().width ?? 0;
      const limit = Math.min(tags.length, maxVisibleTags == null ? tags.length : Math.max(0, maxVisibleTags));
      const gap = 4, inputWidth = 36, toggleWidth = 24;
      let used = inputWidth + toggleWidth + gap, count = 0;
      for (let i = 0; i < limit; i++) {
        const needsOverflow = i + 1 < tags.length;
        if (used + widths[i] + gap + (needsOverflow ? overflow + gap : 0) > inner) break;
        used += widths[i] + gap; count++;
      }
      setFitCount(count);
    };
    let cancelled = false;
    const safeUpdate = () => { if (!cancelled) update(); };
    update();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(safeUpdate);
    observer?.observe(field); observer?.observe(measure);
    if (!observer) window.addEventListener('resize', safeUpdate);
    document.fonts?.ready.then(safeUpdate);
    return () => { cancelled = true; observer?.disconnect(); window.removeEventListener('resize', safeUpdate); };
  }, [comboboxBehavior, tags.join('\u0000'), optionsSignature, maxVisibleTags]);
  const separator = splitOnSpace ? /[,;\s]+/ : /[,;\n\r]+/;
  function update(next: string[]) { if (value === undefined) setOwn(next); onChange?.(next); }
  function commit(raw: string) {
    const next = [...tags], rejected: string[] = []; let issue: string | typeof capacityProblem = '', added = 0;
    for (const entry of raw.split(separator).map(normalize).filter(Boolean)) {
      const valid = validate?.(entry) ?? true;
      if (valid !== true) { rejected.push(entry); issue ||= valid; }
      else if (next.includes(entry)) { cancelAnimationFrame(flashFrame.current); setFlash(''); flashFrame.current = requestAnimationFrame(() => setFlash(entry)); }
      else if (max != null && next.length >= max) { rejected.push(entry); issue ||= capacityProblem; }
      else { next.push(entry); added++; }
    }
    if (added) { setEntering(next.filter(tag => !tags.includes(tag))); update(next); setAnnouncement(added === 1 ? (messages?.added?.(next[next.length - 1]) ?? `${next[next.length - 1]} added`) : (messages?.addedMany?.(added) ?? `${added} added`)); }
    setDraft(rejected.join(splitOnSpace ? ' ' : ', ')); setProblem(issue); setArmed(false);
  }
  function remove(tag: string, restore = true) { const next = tags.filter(item => item !== tag); update(next); setAnnouncement(messages?.removed?.(tag) ?? `${tag} removed`); setArmed(false); if (restore) input.current?.focus(); }
  function toggleOption(option: TagInputOption) {
    if (option.disabled) return;
    let nextOptions = allOptions;
    if (option === createOption) {
      if (atCapacity) { setProblem(capacityProblem); return; }
      const result = onCreate?.(draft.trim());
      option = result || {value:draft.trim(), label:draft.trim()};
      if (!option.value) return;
      setCreated(previous => [...previous.filter(item => item.value !== option.value), option]);
      nextOptions = options ? [...options, ...created.filter(item => !options.some(o => o.value === item.value) && item.value !== option.value), ...(options.some(o => o.value === option.value) ? [] : [option])] : [option];
    }
    if (tags.includes(option.value)) remove(option.value);
    else if (atCapacity) { setProblem(capacityProblem); return; }
    else { setEntering([option.value]); update(multiple ? [...tags, option.value] : [option.value]); setAnnouncement(messages?.added?.(option.label) ?? `${option.label} added`); }
    setDraft(''); setProblem(''); setActive(Math.max(0, nextOptions?.filter(item => !item.disabled).findIndex(item => item.value === option.value) ?? 0)); if (!multiple) setOpen(false); input.current?.focus();
  }
  const visibleCount = comboboxBehavior ? Math.min(tags.length, maxVisibleTags == null ? tags.length : Math.max(0, maxVisibleTags), fitCount ?? tags.length) : (maxVisibleTags == null ? tags.length : Math.max(0,maxVisibleTags));
  const shownTags = comboboxBehavior && armed && tags.length > visibleCount ? [...tags.slice(0, Math.max(0, visibleCount - 1)), tags[tags.length - 1]] : tags.slice(0, visibleCount);
  const hiddenCount = tags.length - shownTags.length;
  function chips() { return [...(box.current?.querySelectorAll<HTMLElement>('[data-biu="tag-input-chip"]') ?? [])]; }
  function onKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (armed && event.key !== 'Backspace') setArmed(false);
    if (options) {
      if (event.key === 'Backspace' && !draft && tags.length) { event.preventDefault(); if (!comboboxBehavior || armed) remove(tags[tags.length-1]); else { setArmed(true); setAnnouncement(messages?.armed?.(allOptions?.find(option => option.value === tags[tags.length-1])?.label ?? tags[tags.length-1]) ?? `${allOptions?.find(option => option.value === tags[tags.length-1])?.label ?? tags[tags.length-1]} selected. Press Backspace again to remove.`); } return; }
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { keyboardNavigation.current = true; event.preventDefault(); if (!open) { setOpen(true); setActive(event.key === 'ArrowUp' ? Math.max(enabledOptions.length - 1, 0) : 0); } else if (enabledOptions.length) setActive(index => { const clamped = Math.min(index, enabledOptions.length - 1); return (clamped + (event.key === 'ArrowDown' ? 1 : -1) + enabledOptions.length) % enabledOptions.length; }); return; }
      if (open && (event.key === 'Home' || event.key === 'End')) { keyboardNavigation.current = true; event.preventDefault(); setActive(event.key === 'Home' ? 0 : Math.max(enabledOptions.length - 1, 0)); return; }
      if (event.key === 'Enter') { event.preventDefault(); if (!open) setOpen(true); else if (activeOption) toggleOption(activeOption); return; }
      if (event.key === 'Escape' && open) { event.preventDefault(); setOpen(false); if (!comboboxBehavior) setDraft(''); return; }
      if (event.key === 'Tab') { setOpen(false); setDraft(''); return; }
    }
    const separatorKey = event.key === ',' || event.key === ';' || (splitOnSpace && event.key === ' ');
    if (!options && (event.key === 'Enter' || event.key === 'Tab' || separatorKey) && draft.trim()) { if (event.key !== 'Tab') event.preventDefault(); commit(draft); return; }
    if (!options && separatorKey) { event.preventDefault(); return; }
    if (event.key === 'Backspace' && !draft && tags.length) { event.preventDefault(); if (armed) remove(tags[tags.length-1]); else setArmed(true); return; }
    if (event.key === 'ArrowLeft' && event.currentTarget.selectionStart === 0 && tags.length) { event.preventDefault(); chips().at(-1)?.focus(); return; }
    if (event.key === 'Escape' && draft) { event.preventDefault(); setDraft(''); setProblem(''); }
    setArmed(false);
  }
  function onChipKey(event: KeyboardEvent<HTMLSpanElement>, shownIndex: number, tag: string) {
    if (disabled) return;
    const all = chips();
    if (event.key === 'ArrowLeft') { event.preventDefault(); all[Math.max(0,shownIndex-1)]?.focus(); }
    else if (event.key === 'ArrowRight') { event.preventDefault(); (all[shownIndex+1] ?? input.current)?.focus(); }
    else if (event.key === 'Backspace' || event.key === 'Delete') { event.preventDefault(); const next = all[shownIndex+1]; remove(tag, false); clearTimeout(focusTimer.current); focusTimer.current = setTimeout(() => next?.isConnected ? next.focus() : input.current?.focus(), 0); }
  }
  function onPaste(event: ClipboardEvent<HTMLInputElement>) { if (options) return; const text = event.clipboardData.getData('text'); if (!separator.test(text.trim())) return; event.preventDefault(); commit([draft,text].filter(Boolean).join(splitOnSpace ? ' ' : ',')); }
  return <><style href="biu-tag-input-v1" precedence="default">{css}</style><Popover.Root open={open} onOpenChange={(next, details) => { if (!next) { const target = details.event.target; if (target instanceof Element && target.closest('[data-biu="tag-input-toggle"]') && root.current?.contains(target)) { details.cancel(); return; } setOpen(false);if (!comboboxBehavior) setDraft('');} }}><div ref={root} className={className} data-biu="tag-input" data-combobox={comboboxBehavior || undefined} data-invalid={invalid || undefined} data-disabled={disabled || undefined}>
    {label != null && <div data-biu="tag-input-head"><label htmlFor={inputId}>{label}</label>{optional && <span data-biu="tag-input-optional">{optionalText}</span>}</div>}
    <div data-biu="tag-input-anchor">{comboboxBehavior && <div ref={measureBox} data-biu="tag-input-measure" aria-hidden="true" inert>{tags.map(tag => { const opt = optionMap.get(tag); return <span key={tag} data-biu="tag-input-chip" data-biu-measure="" data-biu-measure-chip=""><span data-biu="tag-input-measure-chip" style={{display:'inline-flex',alignItems:'center',gap:5}}>{opt?.icon && <span data-biu="tag-input-chip-icon">{opt.icon}</span>}<span data-biu="tag-input-text">{opt?.label ?? tag}</span><span data-biu="tag-input-remove"/></span></span>; })}<span data-biu="tag-input-overflow" data-biu-measure-overflow=""><span data-biu="tag-input-measure-overflow">+{tags.length}</span></span></div>}<div ref={box} data-biu="tag-input-box" onPointerDown={event => { if (event.target === event.currentTarget && !disabled) {event.preventDefault();input.current?.focus();} }}>
      {shownTags.map((tag, shownIndex)=>{ const opt = optionMap.get(tag), tagLabel = opt?.label ?? tag; return <span key={tag} data-biu="tag-input-chip" tabIndex={disabled ? undefined : -1} title={tag} data-entering={entering.includes(tag) || undefined} data-armed={armed && tag === tags[tags.length-1] || undefined} data-flash={flash === tag || undefined} onAnimationEnd={()=>{setFlash('');setEntering(current=>current.filter(item=>item!==tag));}} onKeyDown={event=>onChipKey(event,shownIndex,tag)}>{avatar && <span data-biu="tag-input-avatar" aria-hidden="true">{Array.from(tag)[0]?.toUpperCase()}</span>}{comboboxBehavior && opt?.icon && <span data-biu="tag-input-chip-icon" aria-hidden="true">{opt.icon}</span>}<span data-biu="tag-input-text">{tagLabel}</span>{!disabled && <button type="button" data-biu="tag-input-remove" aria-label={removeLabel(tagLabel)} tabIndex={-1} onClick={()=>remove(tag)}><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m5 5 6 6m0-6-6 6"/></svg></button>}</span>; })}
      {hiddenCount > 0 && <span data-biu="tag-input-overflow">
        <span aria-hidden="true">+<RollingNumber value={hiddenCount}/></span>
        <span id={overflowId} className="biu-sr-only">{messages?.moreSelected?.(hiddenCount) ?? `${hiddenCount} more selected`}</span>
      </span>}
      <input ref={node => {input.current=node;if(typeof ref === 'function') ref(node); else if(ref) ref.current=node;}} id={inputId} data-biu="tag-input-field" autoComplete="off" spellCheck={false} role={options ? "combobox" : undefined} aria-autocomplete={options ? "list" : undefined} aria-expanded={options ? open : undefined} aria-controls={options && open ? `${uid}-list` : undefined} aria-activedescendant={open && activeOption ? `${uid}-option-${visibleOptions.indexOf(activeOption)}` : undefined} value={draft} disabled={disabled} placeholder={tags.length ? addMoreText : placeholder ?? 'Add…'} aria-label={ariaLabel ?? (label == null ? placeholder ?? 'Add tags' : undefined)} aria-invalid={invalid || undefined} aria-describedby={[describedBy,message ? messageId : null,max != null ? countId : null, hiddenCount > 0 ? overflowId : null].filter(Boolean).join(' ') || undefined} onPointerDown={()=>{if(options && !disabled && !open) setOpen(true);}} onFocus={()=>{if(options && !disabled) setOpen(true);}} onChange={event=>{setDraft(event.target.value);setProblem('');setArmed(false);setActive(0);if(options) setOpen(true);}} onKeyDown={onKey} onPaste={onPaste} onBlur={event=>{setArmed(false);if(options){if (!event.relatedTarget && !event.currentTarget.ownerDocument.hasFocus()) return;if(!root.current?.contains(event.relatedTarget as Node) && !popup.current?.contains(event.relatedTarget as Node)){setOpen(false);setDraft('');}} else if(draft.trim())commit(draft);}}/>{options && <button type="button" tabIndex={-1} disabled={disabled} data-biu="tag-input-toggle" data-open={open || undefined} aria-label={open ? closeText : openText} onPointerDown={event=>event.preventDefault()} onClick={()=>{input.current?.focus();setOpen(!open);}}><svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg></button>}
    </div>{options && <Popover.Portal><Popover.Positioner anchor={invalid ? root : box} align="start" sideOffset={4} data-biu="tag-input-positioner"><Popover.Popup ref={attachPopup} initialFocus={false} finalFocus={false} data-biu="tag-input-popup" id={`${uid}-list`} role="listbox" aria-multiselectable={multiple || undefined} aria-label={typeof label === 'string' ? label : ariaLabel ?? 'Options'} onPointerDown={event=>event.preventDefault()}>
      <div data-biu="tag-input-list"><span data-biu="tag-input-highlight" aria-hidden="true"/>{visibleOptions.length === 0 ? <div data-biu="tag-input-empty">{emptyMessage}</div> : visibleOptions.map((option,index)=><div key={option === createOption ? `__create__:${option.value}` : option.value}>{option.group && (index === 0 || visibleOptions[index-1].group !== option.group) && <div data-biu="tag-input-group">{option.group}</div>}<div id={`${uid}-option-${index}`} role="option" aria-label={option.hint ? `${option.label}, ${option.hint}` : option.label} aria-selected={tags.includes(option.value)} aria-disabled={option.disabled || undefined} data-biu="tag-input-option" data-active={activeOption === option || undefined} data-disabled={option.disabled || undefined} onPointerMove={()=>{keyboardNavigation.current = false;if(!option.disabled)setActive(enabledOptions.indexOf(option));}} onClick={()=>toggleOption(option)}>{option.icon && <span data-biu="tag-input-option-icon" aria-hidden="true">{option.icon}</span>}<span data-biu="tag-input-option-label"><span data-biu="tag-input-option-name" title={option.label}>{(() => { const matchAt = query && option !== createOption ? option.label.toLocaleLowerCase().indexOf(query) : -1; return matchAt >= 0 ? <>{option.label.slice(0,matchAt)}<mark>{option.label.slice(matchAt,matchAt+query.length)}</mark>{option.label.slice(matchAt+query.length)}</> : option.label; })()}</span>{option.hint && <small data-biu="tag-input-option-hint" title={option.hint}>{option.hint}</small>}</span><svg data-biu="tag-input-check" data-checked={tags.includes(option.value) || undefined} viewBox="0 0 16 16" fill="none" aria-hidden="true"><path pathLength="1" d="m3.5 8 3 3 6-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg></div></div>)}
      </div>{comboboxBehavior && <div data-biu="tag-input-menu-footer"><span data-biu="tag-input-selected-count"><RollingNumber value={tags.length}/><span className="biu-sr-only">{tags.length}</span><span>{selectedText}</span></span><span>{navigationHint}</span></div>}</Popover.Popup></Popover.Positioner></Popover.Portal>}</div>{name && tags.map(tag=><input key={tag} type="hidden" name={name} value={tag} disabled={disabled}/>)}
    {(message || max != null) && <div data-biu="tag-input-foot">{message && <p id={messageId} data-biu="tag-input-message" aria-live={invalid ? 'polite' : undefined}>{message}</p>}{max != null && <span id={countId} data-biu="tag-input-count">{tags.length}/{max}</span>}</div>}<span data-biu="tag-input-status" role="status">{announcement}</span>
  </div></Popover.Root></>;
}
const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
@layer components.biu-base {
[data-biu="tag-input"][data-disabled] [data-biu="tag-input-chip"]:not(:has([data-biu="tag-input-avatar"])){padding-inline:8px}
[data-biu="tag-input"]{display:flex;flex-direction:column;gap:var(--biu-space-6, 6px);min-width:0;color:var(--biu-color-text, rgba(0,0,0,.88));font:13px/20px var(--biu-font-sans, Inter,InterVariable,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif)}
[data-biu="tag-input-anchor"]{position:relative;min-width:0}[data-biu="tag-input-measure"]{position:fixed;left:-10000px;top:0;visibility:hidden;pointer-events:none;display:flex;gap:var(--biu-space-4, 4px);width:max-content;max-width:none}[data-biu="tag-input-measure"] [data-biu="tag-input-chip"]{flex:none;max-width:none;animation:none}[data-biu="tag-input"]:has([data-biu="tag-input-measure"]) [data-biu="tag-input-box"]{flex-wrap:nowrap;overflow:hidden}[data-biu="tag-input"]:has([data-biu="tag-input-measure"]) [data-biu="tag-input-field"]{flex:1 1 36px;min-width:0}[data-biu="tag-input-head"]{display:flex;align-items:baseline;gap:6px}[data-biu="tag-input-head"] label{font-weight:500}[data-biu="tag-input-optional"]{font-size:12px;color:rgba(0,0,0,.45)}
[data-biu="tag-input-box"]{display:flex;flex-wrap:wrap;align-items:center;gap:var(--biu-space-4, 4px);box-sizing:border-box;min-width:0;min-height:var(--biu-control-md, 32px);max-height:156px;overflow-y:auto;padding:3px 5px;border-radius:var(--biu-radius-control, 11px);background:var(--biu-color-surface, #fff);box-shadow:var(--biu-shadow-control, inset 0 1px 0 rgba(255,255,255,.95),inset 0 -1px 0 rgba(0,0,0,.06),0 0 0 .5px rgba(0,0,0,.11),0 2px 4px -1px rgba(0,0,0,.06));cursor:text;transition:box-shadow var(--biu-duration-quick, 170ms) var(--biu-ease-out, cubic-bezier(.22,1,.36,1));scrollbar-width:thin;scrollbar-color:rgba(0,0,0,.28) transparent}[data-biu="tag-input-box"]:hover{box-shadow:var(--biu-shadow-control-hover, inset 0 1px 0 #ffffff,inset 0 -1px 0 rgba(0,0,0,.08),0 0 0 .5px rgba(0,0,0,.16),0 4px 10px -3px rgba(0,0,0,.1))}[data-biu="tag-input-box"]:focus-within{box-shadow:0 0 0 1.5px rgba(20,20,22,.42),var(--biu-shadow-focus-ring, 0 0 0 4px rgba(20,20,22,.09))}[data-biu="tag-input"][data-invalid] [data-biu="tag-input-box"]{box-shadow:0 0 0 1px rgba(240,68,56,.55),0 1px 2px rgba(0,0,0,.05)}[data-biu="tag-input"][data-disabled]{opacity:.55}html:not([data-biu-theme="comic"]) [data-biu="tag-input"][data-combobox] [data-biu="tag-input-box"]{border-radius:var(--biu-radius-control, 11px)}html:not([data-biu-theme="comic"]):not([data-appearance="dark"]) [data-biu="tag-input"][data-combobox]:not([data-invalid]) [data-biu="tag-input-box"]{box-shadow:var(--biu-shadow-control, inset 0 1px 0 rgba(255,255,255,.95),inset 0 -1px 0 rgba(0,0,0,.06),0 0 0 .5px rgba(0,0,0,.11),0 2px 4px -1px rgba(0,0,0,.06))}html:not([data-biu-theme="comic"]):not([data-appearance="dark"]) [data-biu="tag-input"][data-combobox]:not([data-invalid]) [data-biu="tag-input-box"]:hover{box-shadow:var(--biu-shadow-control-hover, inset 0 1px 0 #ffffff,inset 0 -1px 0 rgba(0,0,0,.08),0 0 0 .5px rgba(0,0,0,.16),0 4px 10px -3px rgba(0,0,0,.1))}html:not([data-biu-theme="comic"]):not([data-appearance="dark"]) [data-biu="tag-input"][data-combobox]:not([data-invalid]) [data-biu="tag-input-box"]:focus-within{box-shadow:0 0 0 1.5px rgba(20,20,22,.42),var(--biu-shadow-focus-ring, 0 0 0 4px rgba(20,20,22,.09))}[data-biu="tag-input"][data-disabled] [data-biu="tag-input-box"]{background:rgba(0,0,0,.02);cursor:not-allowed}
[data-biu="tag-input-chip"]{display:inline-flex;align-items:center;min-width:0;gap:5px;box-sizing:border-box;max-width:100%;height:24px;padding:0 4px 0 8px;border-radius:var(--biu-radius-xs, 8px);background:rgba(20,20,22,.055);box-shadow:inset 0 0 0 .5px rgba(0,0,0,.08);font-size:12.5px;outline:none}[data-biu="tag-input-chip"][data-entering]{animation:biu-tag-in 200ms var(--biu-ease-pop, cubic-bezier(.2,1.35,.4,1))}[data-biu="tag-input-chip"]:has([data-biu="tag-input-avatar"]){padding-left:3px}[data-biu="tag-input-chip"]:focus-visible{outline:2px solid var(--biu-color-focus, rgba(0,96,226,.7));outline-offset:2px}[data-biu="tag-input-chip"][data-armed]{background:rgba(0,0,0,.1)}[data-biu="tag-input-chip"][data-flash]{animation:biu-tag-flash 700ms ease}
[data-biu="tag-input-avatar"]{display:grid;place-items:center;flex:none;width:18px;height:18px;border-radius:50%;background:rgba(0,0,0,.08);font-size:10px;font-weight:500;color:rgba(0,0,0,.61)}[data-biu="tag-input-chip-icon"]{display:grid;place-items:center;flex:none;width:16px;height:16px}[data-biu="tag-input-chip-icon"] svg,[data-biu="tag-input-chip-icon"] img,[data-biu="tag-input-chip-icon"]>span{max-width:16px;max-height:16px}[data-biu="tag-input-chip-icon"] [data-biu="combobox-avatar"]{--biu-combobox-avatar-font-size:7px;--biu-combobox-avatar-background:#fff}[data-biu="tag-input-chip"]:has([data-biu="combobox-avatar"]) [data-biu="tag-input-text"]{font-size:12px;line-height:16px}[data-biu="tag-input-text"]{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}[data-biu="tag-input-remove"]{display:grid;place-items:center;flex:none;width:18px;height:18px;padding:0;border:0;border-radius:4px;background:transparent;color:var(--biu-color-muted, rgba(0,0,0,.45));cursor:pointer}[data-biu="tag-input-remove"]:hover{background:rgba(0,0,0,.1);color:rgba(0,0,0,.88)}[data-biu="tag-input-remove"] svg{width:14px;height:14px;stroke-linecap:round}
[data-biu="tag-input-field"]{flex:1 0 80px;min-width:0;box-sizing:border-box;height:24px;padding:0 6px;border:0;outline:0;background:transparent;box-shadow:none;color:inherit;font:inherit}[data-biu="tag-input-field"]::placeholder{color:rgba(0,0,0,.38)}[data-biu="tag-input-foot"]{display:flex;gap:var(--biu-space-8, 8px);align-items:baseline}[data-biu="tag-input-message"]{flex:1;margin:0;font-size:12px;line-height:16px;color:rgba(0,0,0,.45)}[data-biu="tag-input"][data-invalid] [data-biu="tag-input-message"]{color:#c4320a}[data-biu="tag-input-count"]{margin-left:auto;font-size:12px;color:rgba(0,0,0,.38)}[data-biu="tag-input-status"]{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
[data-biu="tag-input-toggle"]{display:grid;place-items:center;flex:none;width:24px;height:24px;padding:4px;border:0;border-radius:6px;background:transparent;color:var(--biu-color-muted, rgba(0,0,0,.45));cursor:pointer;transition:background-color 150ms ease}[data-biu="tag-input-toggle"]:hover:not(:disabled){background:rgba(0,0,0,.03)}[data-biu="tag-input-toggle"] svg{width:16px;height:16px;transition:transform var(--biu-duration-slow, 260ms) cubic-bezier(.4,0,.2,1)}[data-biu="tag-input-toggle"][data-open] svg{transform:rotate(180deg)}[data-biu="tag-input-positioner"]{z-index:1000;outline:0;width:var(--anchor-width);max-width:var(--available-width);height:min(var(--biu-tag-content-height,240px),240px,40vh,calc(100vh - 8px));pointer-events:none}[data-biu="tag-input-popup"]{position:absolute;top:0;left:0;pointer-events:auto;width:100%;max-width:var(--available-width);height:min(var(--biu-tag-content-height,240px),240px,40vh,var(--available-height));max-height:var(--available-height);overflow:auto;box-sizing:border-box;padding:4px;border-radius:var(--biu-radius-panel, 16px);background:var(--biu-color-surface, #fff);box-shadow:var(--biu-shadow-popup, 0 0 0 .5px rgba(0,0,0,.1),0 14px 34px -8px rgba(0,0,0,.18),0 4px 10px -3px rgba(0,0,0,.08));font:13px/20px var(--biu-font-sans, Inter,InterVariable,ui-sans-serif,system-ui,sans-serif);color:var(--biu-color-text, rgba(20,20,22,.92));transition:height var(--biu-duration-base, 200ms) var(--biu-ease-out, cubic-bezier(.22,1,.36,1)),opacity var(--biu-duration-quick, 170ms) ease;scrollbar-width:none;-ms-overflow-style:none}[data-biu="tag-input-positioner"][data-side="top"] [data-biu="tag-input-popup"]{top:auto;bottom:0}[data-biu="tag-input-popup"]::-webkit-scrollbar{display:none}[data-biu="tag-input-popup"][data-starting-style],[data-biu="tag-input-popup"][data-ending-style]{height:0;opacity:0}[data-biu="tag-input-group"]{padding:6px 8px 3px;font-size:11px;line-height:16px;color:var(--biu-color-muted, rgba(0,0,0,.45));font-weight:500}[data-biu="tag-input-highlight"]{position:absolute;top:0;left:4px;right:4px;border-radius:var(--biu-radius-control, 9px);background:var(--biu-color-hover, rgba(20,20,22,.05));pointer-events:none;opacity:0}[data-biu="tag-input-highlight"][data-visible]{opacity:1}[data-biu="tag-input-highlight"][data-ready]{transition:transform var(--biu-duration-base, 200ms) var(--biu-ease-out, cubic-bezier(.22,1,.36,1)),height var(--biu-duration-base, 200ms) var(--biu-ease-out, cubic-bezier(.22,1,.36,1)),opacity 100ms}[data-biu="tag-input-option"]{position:relative;display:flex;align-items:center;justify-content:space-between;gap:var(--biu-space-8, 8px);min-height:32px;padding:6px 8px;border-radius:var(--biu-radius-control, 8px);box-sizing:border-box;cursor:pointer;user-select:none}[data-biu="tag-input-option-label"]{display:flex;align-items:center;gap:var(--biu-space-8, 8px);flex:1;min-width:0}[data-biu="tag-input-option-name"]{flex:none;max-width:55%;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}[data-biu="tag-input-option-hint"]{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;line-height:16px;color:rgba(0,0,0,.45)}[data-biu="tag-input-option-label"] mark{background:transparent;color:inherit;font-weight:750}[data-biu="tag-input-overflow"]{display:inline-flex;flex:none;align-items:center;box-sizing:border-box;height:24px;padding:0 8px;border-radius:6px;background:rgba(0,0,0,.06);font-size:12px;white-space:nowrap;color:rgba(0,0,0,.61)}[data-biu="tag-input-number"]{display:inline-grid;overflow:hidden;vertical-align:bottom;line-height:1.25}[data-biu="tag-input-number"]>span{grid-area:1/1;white-space:nowrap}[data-biu="tag-input-number-old"]{animation:biu-tag-number-out 220ms ease both}[data-biu="tag-input-number-old"]+[data-biu="tag-input-number-new"]{animation:biu-tag-number-in 220ms cubic-bezier(.22,1,.36,1) both}[data-biu="tag-input-number"][data-direction="down"] [data-biu="tag-input-number-old"]{animation-name:biu-tag-number-out-down}[data-biu="tag-input-number"][data-direction="down"] [data-biu="tag-input-number-old"]+[data-biu="tag-input-number-new"]{animation-name:biu-tag-number-in-down}@keyframes biu-tag-number-in{from{opacity:0;transform:translateY(100%)}to{opacity:1;transform:translateY(0)}}@keyframes biu-tag-number-out{from{opacity:1;transform:translateY(0)}to{opacity:0;transform:translateY(-100%)}}@keyframes biu-tag-number-in-down{from{opacity:0;transform:translateY(-100%)}to{opacity:1;transform:translateY(0)}}@keyframes biu-tag-number-out-down{from{opacity:1;transform:translateY(0)}to{opacity:0;transform:translateY(100%)}}[data-biu="tag-input-check"] path{stroke-dasharray:1;stroke-dashoffset:1;transition:stroke-dashoffset 200ms cubic-bezier(.4,0,.2,1)}[data-biu="tag-input-check"][data-checked] path{stroke-dashoffset:0;transition-duration:260ms}.biu-sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}[data-biu="tag-input-selected-count"]{display:inline-flex;align-items:baseline;gap:3px;white-space:nowrap}[data-biu="tag-input-selected-count"] [data-biu="tag-input-number"]{line-height:inherit;vertical-align:baseline}[data-biu="tag-input-menu-footer"]{position:sticky;bottom:-4px;z-index:1;display:flex;justify-content:space-between;gap:var(--biu-space-8, 8px);padding:6px 8px 4px;background:inherit;font-size:11px;color:rgba(0,0,0,.45)}[data-biu="tag-input-option-icon"]{display:grid;place-items:center;flex:none;width:16px;height:16px}[data-biu="tag-input-option-icon"] svg{width:100%;height:100%}[data-biu="tag-input-option"][data-disabled]{opacity:.4;cursor:default}[data-biu="tag-input-option"] svg{width:16px;height:16px;flex:none}[data-biu="tag-input-empty"]{padding:10px 8px;color:var(--biu-color-muted, rgba(0,0,0,.45));text-align:center}@keyframes biu-tag-in{from{opacity:0;transform:scale(.88)}to{opacity:1;transform:scale(1)}}@keyframes biu-tag-flash{50%{background:rgba(0,96,226,.2)}}@media(pointer:coarse){[data-biu="tag-input-option-hint"]{flex:1 1 0;white-space:normal;overflow:visible;overflow-wrap:anywhere}[data-biu="tag-input"]{font-size:16px}[data-biu="tag-input-chip"]{height:30px;font-size:14px}[data-biu="tag-input-overflow"]{height:30px}[data-biu="tag-input-field"]{height:30px}[data-biu="tag-input-remove"]{width:26px;height:26px}}@media(prefers-reduced-motion:reduce){[data-biu="tag-input"] *,[data-biu="tag-input-popup"],[data-biu="tag-input-popup"] *{animation:none!important;transition:none!important}[data-biu="tag-input-number-old"]{display:none}}
html:not([data-appearance="dark"]) :is([data-biu="tag-input-optional"],[data-biu="tag-input-count"],[data-biu="tag-input-option-hint"],[data-biu="tag-input-menu-footer"],[data-biu="tag-input-group"],[data-biu="tag-input-empty"]),html:not([data-appearance="dark"]) [data-biu="tag-input"]:not([data-invalid]) [data-biu="tag-input-message"]{color:var(--biu-color-supporting, rgba(0,0,0,.61))}
html:not([data-appearance="dark"]) [data-biu="tag-input-field"]::placeholder{color:rgba(0,0,0,.58)}
}
`;
