'use client';
import { useCallback, useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState, type ComponentPropsWithRef, type CSSProperties, type ReactNode } from 'react';
const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export type TextAreaProps = Omit<ComponentPropsWithRef<'textarea'>, 'className'> & {
  label?: ReactNode; hint?: ReactNode; error?: ReactNode; optional?: boolean; optionalText?: string; counter?: boolean;
  minRows?: number; maxRows?: number; expandable?: boolean; expandedRows?: number;
  expanded?: boolean; expandLabel?: string; collapseLabel?: string; onExpandedChange?: (expanded: boolean) => void;
  onSubmitShortcut?: (value: string) => void; className?: string; inputClassName?: string;
};

export function TextArea({ label, hint, error, optional, optionalText = 'Optional', counter, minRows = 3, maxRows = 10, expandable, expandedRows = 16, expanded, expandLabel = 'More room', collapseLabel = 'Less room', onExpandedChange, onSubmitShortcut, className, inputClassName, id, ref, value, defaultValue, onChange, onKeyDown, maxLength, disabled, readOnly, 'aria-describedby': describedBy, ...props }: TextAreaProps) {
  const uid = useId(), inputId = id ?? `${uid}-input`, messageId = `${uid}-message`, countId = `${uid}-count`;
  const area = useRef<HTMLTextAreaElement>(null);
  const [ownValue, setOwnValue] = useState(String(defaultValue ?? ''));
  const [ownExpanded, setOwnExpanded] = useState(false);
  const isExpanded = expanded ?? ownExpanded;
  const text = value == null ? ownValue : String(value);
  const message = error || hint, showCounter = Boolean(counter && typeof maxLength === 'number');
  const invalid = Boolean(error) || (props['aria-invalid'] !== undefined && props['aria-invalid'] !== false && props['aria-invalid'] !== 'false');
  useImperativeHandle(ref, () => area.current!, []);
  useEffect(() => {
    const el = area.current, form = el?.form; if (!form || value !== undefined) return;
    let timer: ReturnType<typeof setTimeout>; const reset = () => { timer = setTimeout(() => setOwnValue(el?.value ?? ''), 0); };
    form.addEventListener('reset', reset); return () => { form.removeEventListener('reset', reset); clearTimeout(timer); };
  }, [value]);
  const effectiveMinRows = Math.max(1, minRows, isExpanded ? expandedRows : minRows);
  const effectiveMaxRows = Math.max(minRows, maxRows, isExpanded ? expandedRows : minRows);
  const limits = useRef<{ min: number; max: number } | null>(null);
  const metrics = useRef<{ line: number; padding: number } | null>(null);
  const pendingResize = useRef<{ frame: number; animate: boolean } | null>(null);
  const resize = useCallback((animate: boolean) => {
    const el = area.current, rows = limits.current;
    if (!el || !rows || (el.clientWidth === 0 && getComputedStyle(el).display === 'none')) return;
    if (!metrics.current) {
      const style = getComputedStyle(el);
      metrics.current = {
        line: parseFloat(style.lineHeight) || 20,
        padding: (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0),
      };
    }
    const { line, padding } = metrics.current;
    const min = rows.min * line + padding;
    const max = rows.max * line + padding;
    const previousHeight = el.style.height;
    const previousTransition = el.style.transition;
    const instant = !animate || !previousHeight;
    if (instant) el.style.transition = 'none';
    el.style.height = 'auto';
    const needed = el.scrollHeight;
    const target = `${Math.min(Math.max(needed, min), max)}px`;
    el.style.overflowY = needed > max + 1 ? 'auto' : 'hidden';

    if (!instant && previousHeight !== target) {
      el.style.height = previousHeight;
      void el.offsetHeight;
    }
    el.style.height = target;
    if (instant) {
      if (previousHeight !== target) void el.offsetHeight;
      el.style.transition = previousTransition;
    }
  }, []);

  const cancelResize = useCallback(() => {
    if (!pendingResize.current) return;
    cancelAnimationFrame(pendingResize.current.frame);
    pendingResize.current = null;
  }, []);

  const scheduleResize = useCallback((animate: boolean) => {
    if (pendingResize.current) {
      pendingResize.current.animate &&= animate;
      return;
    }
    const frame = requestAnimationFrame(() => {
      const pending = pendingResize.current;
      pendingResize.current = null;
      if (pending) resize(pending.animate);
    });
    pendingResize.current = { frame, animate };
  }, [resize]);

  useIsomorphicLayoutEffect(() => {
    const previous = limits.current;
    if (!previous || previous.min !== effectiveMinRows || previous.max !== effectiveMaxRows) {
      cancelResize();
      limits.current = { min: effectiveMinRows, max: effectiveMaxRows };
      resize(previous !== null);
      return;
    }

    scheduleResize(true);
  }, [text, effectiveMinRows, effectiveMaxRows, cancelResize, resize, scheduleResize]);

  useIsomorphicLayoutEffect(() => {
    const el = area.current;
    if (!el || typeof ResizeObserver === 'undefined') return cancelResize;
    let width = el.offsetWidth;
    const observer = new ResizeObserver(([entry]) => {
      const nextWidth = entry?.borderBoxSize?.[0]?.inlineSize ?? el.offsetWidth;
      if (nextWidth === width) return;
      width = nextWidth;
      if (width > 0) {
        metrics.current = null;
        scheduleResize(false);
      }
    });
    observer.observe(el, { box: 'border-box' });
    return () => {
      observer.disconnect();
      cancelResize();
    };
  }, [cancelResize, scheduleResize]);
  return <><style href="biu-text-area-v1" precedence="default">{css}</style><div className={className} data-biu="text-area" data-invalid={invalid || undefined} data-disabled={disabled || undefined} data-readonly={readOnly || undefined}>
    {label != null && <div data-biu="text-area-head"><label htmlFor={inputId}>{label}</label>{optional && <span data-biu="text-area-optional">{optionalText}</span>}</div>}
    <div data-biu="text-area-box"><textarea {...props} id={inputId} ref={area} className={inputClassName} style={{ '--ta-min-rows': effectiveMinRows, '--ta-max-rows': effectiveMaxRows, ...props.style } as CSSProperties} data-biu="text-area-input" rows={minRows} value={value} defaultValue={defaultValue} maxLength={maxLength} disabled={disabled} readOnly={readOnly} dir={props.dir ?? 'auto'} aria-label={props['aria-label'] ?? (label == null && typeof props.placeholder === 'string' ? props.placeholder : undefined)} aria-invalid={error ? true : props['aria-invalid']} aria-describedby={[describedBy, message ? messageId : null, showCounter ? countId : null].filter(Boolean).join(' ') || undefined} aria-keyshortcuts={onSubmitShortcut ? 'Meta+Enter Control+Enter' : undefined} onChange={event => { if (value === undefined) setOwnValue(event.target.value); onChange?.(event); }} onKeyDown={event => { onKeyDown?.(event); if (!event.defaultPrevented && onSubmitShortcut && !disabled && !readOnly && event.key === 'Enter' && !event.nativeEvent.isComposing && (event.metaKey || event.ctrlKey)) { event.preventDefault(); onSubmitShortcut(event.currentTarget.value); } }}/>{expandable && <button type="button" data-biu="text-area-expand" aria-label={isExpanded ? collapseLabel : expandLabel} aria-pressed={isExpanded} aria-controls={inputId} disabled={disabled} onClick={() => { if (expanded === undefined) setOwnExpanded(!isExpanded); onExpandedChange?.(!isExpanded); }}><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={isExpanded ? 'M9 3v4h4M9 7l4-4M7 13V9H3m4 0-4 4' : 'M10 2h4v4m0-4-5 5M6 14H2v-4m0 4 5-5'}/></svg></button>}</div>
    {(message || showCounter) && <div data-biu="text-area-foot">{message && <p id={messageId} data-biu="text-area-message" aria-live={error ? 'polite' : undefined}>{message}</p>}{showCounter && <span id={countId} data-biu="text-area-count" data-over={text.length > maxLength! || undefined}>{text.length.toLocaleString()}/{maxLength!.toLocaleString()}</span>}</div>}
  </div></>;
}
const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
@layer components.biu-base {
[data-biu="text-area"]{display:flex;flex-direction:column;gap:var(--biu-space-6, 6px);min-width:0;color:var(--biu-color-text, rgba(0,0,0,.88));font:13px/20px var(--biu-font-sans, Inter,InterVariable,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif)}
[data-biu="text-area-head"]{display:flex;align-items:baseline;gap:6px}[data-biu="text-area-head"] label{font-weight:500}[data-biu="text-area-optional"]{font-size:12px;color:rgba(0,0,0,.45)}
[data-biu="text-area-box"]{position:relative;border-radius:var(--biu-radius-control, 11px);background:var(--biu-color-surface, #fff);box-shadow:var(--biu-shadow-control, inset 0 1px 0 rgba(255,255,255,.85),0 0 0 .5px rgba(0,0,0,.09),0 1px 2px rgba(0,0,0,.05));transition:box-shadow var(--biu-duration-instant, 120ms) ease,background-color var(--biu-duration-instant, 120ms) ease}[data-biu="text-area-box"]:hover{box-shadow:inset 0 1px 0 rgba(255,255,255,.9),0 0 0 .5px rgba(0,0,0,.14),0 2px 4px rgba(0,0,0,.06)}[data-biu="text-area-box"]:focus-within{box-shadow:0 0 0 1px rgba(20,20,22,.28),var(--biu-shadow-focus-ring, 0 0 0 3px rgba(0,96,226,.16))}[data-biu="text-area"][data-invalid] [data-biu="text-area-box"]{box-shadow:0 0 0 1px rgba(240,68,56,.55),0 1px 2px rgba(0,0,0,.05)}[data-biu="text-area"][data-invalid] [data-biu="text-area-box"]:focus-within{box-shadow:0 0 0 1px rgba(229,72,77,.8),0 0 0 3px rgba(229,72,77,.16)}[data-biu="text-area"][data-disabled]{opacity:.55}[data-biu="text-area"][data-disabled] [data-biu="text-area-box"],[data-biu="text-area"][data-readonly] [data-biu="text-area-box"]{background:rgba(0,0,0,.02)}
[data-biu="text-area-input"]{display:block;box-sizing:border-box;width:100%;min-width:0;field-sizing:content;min-height:calc(var(--ta-min-rows, 3) * 20px + 14px);max-height:calc(var(--ta-max-rows, 10) * 20px + 14px);padding:7px 10px;border:0;border-radius:0;background:transparent;box-shadow:none;outline:none;resize:none;color:inherit;font:inherit;line-height:20px;overflow-wrap:anywhere;transition:height var(--biu-duration-standard, 220ms) var(--biu-ease-out, cubic-bezier(.22,1,.36,1))}[data-biu="text-area-input"]{scrollbar-width:thin;scrollbar-color:rgba(0,0,0,.28) transparent}[data-biu="text-area-input"]::-webkit-scrollbar{width:6px;height:6px}[data-biu="text-area-input"]::-webkit-scrollbar-thumb{background:rgba(0,0,0,.28);border-radius:999px}[data-biu="text-area-input"]::placeholder{color:rgba(0,0,0,.38)}[data-biu="text-area-box"]:has([data-biu="text-area-expand"]) [data-biu="text-area-input"]{padding-right:36px}
[data-biu="text-area-expand"]{position:absolute;top:4px;right:4px;display:grid;place-items:center;width:26px;height:26px;border:0;border-radius:5px;padding:4px;background:transparent;color:var(--biu-color-muted, rgba(0,0,0,.45));cursor:pointer;transition:background-color var(--biu-duration-instant, 120ms) ease,color var(--biu-duration-instant, 120ms) ease,transform var(--biu-duration-instant, 120ms) var(--biu-ease-out, cubic-bezier(.22,1,.36,1))}[data-biu="text-area-expand"]:hover:not(:disabled){background:rgba(0,0,0,.04);color:rgba(0,0,0,.88)}[data-biu="text-area-expand"]:active:not(:disabled){transform:scale(.92)}[data-biu="text-area-expand"]:focus-visible{outline:2px solid var(--biu-color-focus, rgba(0,96,226,.72));outline-offset:0}[data-biu="text-area-expand"] svg{width:16px;height:16px}
[data-biu="text-area-foot"]{display:flex;align-items:baseline;gap:8px}[data-biu="text-area-message"]{flex:1;min-width:0;margin:0;font-size:12px;line-height:16px;color:rgba(0,0,0,.45)}[data-biu="text-area-count"]{margin-left:auto;font-size:12px;line-height:16px;font-variant-numeric:tabular-nums;color:rgba(0,0,0,.38)}[data-biu="text-area"][data-invalid] [data-biu="text-area-message"],[data-biu="text-area-count"][data-over]{color:#c4320a}
@media(pointer:coarse){[data-biu="text-area-input"]{font-size:16px}[data-biu="text-area-expand"]{width:32px;height:32px}}@media(prefers-reduced-motion:reduce){[data-biu="text-area-box"],[data-biu="text-area-input"]{transition:none}}
html:not([data-appearance="dark"]) :is([data-biu="text-area-optional"],[data-biu="text-area-count"]),html:not([data-appearance="dark"]) [data-biu="text-area"]:not([data-invalid]) [data-biu="text-area-message"]{color:var(--biu-color-supporting, rgba(0,0,0,.61))}
html:not([data-appearance="dark"]) [data-biu="text-area-input"]::placeholder{color:rgba(0,0,0,.58)}
@media (forced-colors:active){[data-biu="text-area-box"]:focus-within{outline:2px solid Highlight;outline-offset:2px}}
}
`;
