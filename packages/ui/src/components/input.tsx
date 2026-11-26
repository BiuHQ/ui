'use client';
import { useEffect, useId, useImperativeHandle, useRef, useState, type ComponentPropsWithRef, type ReactNode } from 'react';

export type InputProps = ComponentPropsWithRef<'input'>;

export function Input({ type = 'text', ref, ...props }: InputProps) {
  return <><style href="biu-input-v1" precedence="default">{css}</style><input {...props} ref={ref} type={type} data-biu="input" /></>;
}

export type TextFieldProps = Omit<ComponentPropsWithRef<'input'>, 'size' | 'prefix'> & {
  label?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  prefix?: ReactNode;
  suffix?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  optional?: boolean; optionalText?: string; actionLabels?: { clear?: string; showPassword?: string; hidePassword?: string; copy?: string; copied?: string };
  clearable?: boolean;
  copyable?: boolean;
  counter?: boolean;
  onClear?: () => void;
  inputClassName?: string;
};

export function TextField({ label, hint, error, prefix, suffix, size = 'md', optional, optionalText = 'Optional', actionLabels, clearable, copyable, counter, onClear, className, inputClassName, id, type = 'text', value, defaultValue, onChange, onKeyDown, disabled, readOnly, maxLength, ref, 'aria-describedby': describedBy, ...props }: TextFieldProps) {
  const uid = useId();
  const inputId = id ?? `${uid}-input`;
  const messageId = `${uid}-message`;
  const counterId = `${uid}-count`;
  const input = useRef<HTMLInputElement>(null);
  const [own, setOwn] = useState(String(defaultValue ?? ''));
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const text = value == null ? own : String(value);
  const invalid = Boolean(error) || (props['aria-invalid'] !== undefined && props['aria-invalid'] !== false && props['aria-invalid'] !== 'false');
  const message = error || hint;
  const showCounter = Boolean(counter && typeof maxLength === 'number');
  const showClear = Boolean(clearable && !disabled && !readOnly && text.length);
  useImperativeHandle(ref, () => input.current!, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    const form = input.current?.form;
    if (!form || value !== undefined) return;
    let resetTimer: ReturnType<typeof setTimeout>;
    const reset = () => { resetTimer = setTimeout(() => setOwn(input.current?.value ?? ''), 0); };
    form.addEventListener('reset', reset);
    return () => { form.removeEventListener('reset', reset); clearTimeout(resetTimer); };
  }, [value]);
  const clear = () => {
    const el = input.current;
    if (!el) return;
    if (value === undefined || onChange) {
      const tracker = (el as HTMLInputElement & { _valueTracker?: { setValue(v: string): void } })._valueTracker;
      const previous = el.value;
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(el, '');
      tracker?.setValue(previous);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }
    el.focus();
    onClear?.();
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(input.current?.value ?? ''); }
    catch { input.current?.select(); return; }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1600);
  };
  return <><style href="biu-input-v1" precedence="default">{css}</style><div className={className} data-biu="text-field" data-size={size} data-invalid={invalid || undefined} data-disabled={disabled || undefined} data-readonly={readOnly || undefined}>
    {label != null && <div data-biu="text-field-head"><label data-biu="text-field-label" htmlFor={inputId}>{label}</label>{optional && <span data-biu="text-field-optional">{optionalText}</span>}</div>}
    <div data-biu="text-field-box" onPointerDown={event => { if (event.target === input.current || (event.target as HTMLElement).closest('button') || disabled) return; event.preventDefault(); input.current?.focus(); }}>
      {prefix != null && <span data-biu="text-field-affix">{prefix}</span>}
      <input {...props} ref={input} id={inputId} className={inputClassName} type={type === 'password' && revealed ? 'text' : type} value={value} defaultValue={defaultValue} disabled={disabled} readOnly={readOnly} maxLength={maxLength} data-biu="input" aria-invalid={error ? true : props['aria-invalid']} aria-describedby={[describedBy,message ? messageId : null,showCounter ? counterId : null].filter(Boolean).join(' ') || undefined} onChange={event => { if (value === undefined) setOwn(event.target.value); onChange?.(event); }} onKeyDown={event => { if (event.key === 'Escape' && showClear) { event.preventDefault(); clear(); } onKeyDown?.(event); }}/>
      {suffix != null && <span data-biu="text-field-affix">{suffix}</span>}
      {showClear && <button type="button" data-biu="text-field-action" aria-label={actionLabels?.clear ?? 'Clear'} tabIndex={-1} onClick={clear}><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5" fill="currentColor"/><path d="m6 6 4 4m0-4-4 4" stroke="white" strokeWidth="1.4"/></svg></button>}
      {type === 'password' && !disabled && <button type="button" data-biu="text-field-action" aria-label={revealed ? (actionLabels?.hidePassword ?? 'Hide password') : (actionLabels?.showPassword ?? 'Show password')} aria-pressed={revealed} onClick={() => setRevealed(!revealed)}><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><path d="M1 8s2.5-4 7-4 7 4 7 4-2.5 4-7 4-7-4-7-4Z"/><circle cx="8" cy="8" r="2"/>{revealed && <path d="M2 2 14 14"/>}</svg></button>}
      {copyable && <><button type="button" data-biu="text-field-action" aria-label={copied ? (actionLabels?.copied ?? 'Copied') : (actionLabels?.copy ?? 'Copy')} onClick={copy} disabled={disabled || !text}><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">{copied ? <path d="m3 8 3 3 7-7"/> : <><rect x="5" y="5" width="8" height="8" rx="2"/><path d="M10 5V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h1"/></>}</svg></button><span data-biu="text-field-sr" role="status">{copied ? (actionLabels?.copied ?? 'Copied') : ''}</span></>}
    </div>
    {(message || showCounter) && <div data-biu="text-field-foot">{message && <p id={messageId} data-biu="text-field-message" aria-live={error ? 'polite' : undefined}>{message}</p>}{showCounter && <span id={counterId} data-biu="text-field-count" data-over={text.length > maxLength! || undefined}>{text.length.toLocaleString()}/{maxLength!.toLocaleString()}</span>}</div>}
  </div></>;
}

const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
@layer components.biu-base {
[data-biu="input"] { box-sizing:border-box;display:block;width:100%;min-width:0;height:var(--biu-control-md, 32px);margin:0;padding:0 10px;border:0;border-radius:var(--biu-radius-control, 11px);background:var(--biu-color-surface, #fff);box-shadow:var(--biu-shadow-control, inset 0 1px 0 rgba(255,255,255,.85),0 0 0 .5px rgba(0,0,0,.09),0 1px 2px rgba(0,0,0,.05));font:400 13px/20px var(--biu-font-sans, Inter,InterVariable,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif);color:var(--biu-color-text, rgba(20,20,22,.9));outline:0;transition:box-shadow var(--biu-duration-instant, 120ms) ease,background-color var(--biu-duration-instant, 120ms) ease; }
[data-biu="input"]::placeholder {color:rgba(0,0,0,.38)}
[data-biu="input"]:hover:where(:not(:disabled):not([aria-invalid="true"]):not([data-biu="text-field-box"] [data-biu="input"])){box-shadow:0 0 0 .5px rgba(0,0,0,.15),0 1px 2px rgba(0,0,0,.08)}
[data-biu="input"]:focus{box-shadow:0 0 0 1px rgba(20,20,22,.28),var(--biu-shadow-focus-ring, 0 0 0 3px rgba(0,96,226,.16))}
[data-biu="input"][aria-invalid="true"]{box-shadow:0 0 0 1px rgba(240,68,56,.55),0 1px 2px rgba(0,0,0,.05)} [data-biu="input"][aria-invalid="true"]:focus:where(:not([data-biu="text-field-box"] [data-biu="input"])){box-shadow:0 0 0 1px rgba(229,72,77,.8),0 0 0 3px rgba(229,72,77,.16)}
[data-biu="input"]:disabled{background:rgba(0,0,0,.02);box-shadow:0 0 0 .5px rgba(0,0,0,.06);opacity:.55;cursor:not-allowed}
@media (pointer:coarse){[data-biu="input"]{height:38px;font-size:16px}}
[data-biu="text-field"]{--tf-height:var(--biu-control-md, 32px);--tf-padding:10px;--tf-font:13px;display:flex;flex-direction:column;gap:var(--biu-space-6, 6px);min-width:0;color:var(--biu-color-text, rgba(20,20,22,.9));font:13px/20px var(--biu-font-sans, Inter,InterVariable,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif)} [data-biu="text-field"][data-size="sm"]{--tf-height:var(--biu-control-sm, 28px);--tf-padding:8px} [data-biu="text-field"][data-size="lg"]{--tf-height:var(--biu-control-lg, 36px);--tf-padding:12px;--tf-font:14px}
[data-biu="text-field-head"]{display:flex;align-items:baseline;gap:6px} [data-biu="text-field-label"]{font-weight:500;overflow-wrap:anywhere} [data-biu="text-field-optional"]{font-size:12px;color:rgba(0,0,0,.45)}
[data-biu="text-field-box"]{display:flex;align-items:center;gap:var(--biu-space-6, 6px);box-sizing:border-box;height:var(--tf-height);min-width:0;padding:0 var(--tf-padding);border-radius:var(--biu-radius-control, 11px);background:var(--biu-color-surface, #fff);box-shadow:var(--biu-shadow-control, inset 0 1px 0 rgba(255,255,255,.85),0 0 0 .5px rgba(0,0,0,.09),0 1px 2px rgba(0,0,0,.05));transition:box-shadow var(--biu-duration-instant, 120ms) ease;cursor:text} [data-biu="text-field-box"]:hover{box-shadow:inset 0 1px 0 rgba(255,255,255,.9),0 0 0 .5px rgba(0,0,0,.14),0 2px 4px rgba(0,0,0,.06)} [data-biu="text-field-box"]:focus-within{box-shadow:0 0 0 1px rgba(20,20,22,.28),var(--biu-shadow-focus-ring, 0 0 0 3px rgba(0,96,226,.16))} [data-biu="text-field"][data-invalid] [data-biu="text-field-box"]{box-shadow:0 0 0 1px rgba(240,68,56,.55),0 1px 2px rgba(0,0,0,.05)} [data-biu="text-field"][data-invalid] [data-biu="text-field-box"]:focus-within{box-shadow:0 0 0 1px rgba(229,72,77,.8),0 0 0 3px rgba(229,72,77,.16)} [data-biu="text-field"][data-disabled]{opacity:.55} [data-biu="text-field"][data-disabled] [data-biu="text-field-box"],[data-biu="text-field"][data-readonly] [data-biu="text-field-box"]{background:rgba(0,0,0,.02)}
[data-biu="text-field-box"] [data-biu="input"]{flex:1;width:0;height:100%;padding:0;border:0;border-radius:0;background:transparent;box-shadow:none;outline:0;font:inherit;font-size:var(--tf-font);opacity:1}
[data-biu="text-field-affix"]{flex:0 1 auto;max-width:55%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:rgba(0,0,0,.45)} [data-biu="text-field-action"]{display:grid;place-items:center;flex:none;width:20px;height:20px;padding:2px;border:0;border-radius:5px;background:transparent;color:var(--biu-color-muted, rgba(0,0,0,.45));cursor:pointer;transition:background-color var(--biu-duration-instant, 120ms) ease,color var(--biu-duration-instant, 120ms) ease,transform var(--biu-duration-instant, 120ms) var(--biu-ease-out, cubic-bezier(.22,1,.36,1))} [data-biu="text-field-action"]:hover:not(:disabled){background:rgba(0,0,0,.04);color:rgba(0,0,0,.88)} [data-biu="text-field-action"]:active:not(:disabled){transform:scale(.92)} [data-biu="text-field-action"]:focus-visible{outline:2px solid var(--biu-color-focus, rgba(0,96,226,.72));outline-offset:0} [data-biu="text-field-action"]:disabled{opacity:.4;cursor:default} [data-biu="text-field-action"] svg{width:16px;height:16px}
[data-biu="text-field-foot"]{display:flex;gap:var(--biu-space-8, 8px);align-items:baseline} [data-biu="text-field-message"]{flex:1;min-width:0;margin:0;font-size:12px;line-height:16px;color:rgba(0,0,0,.45)} [data-biu="text-field"][data-invalid] [data-biu="text-field-message"],[data-biu="text-field-count"][data-over]{color:#c4320a} [data-biu="text-field-count"]{margin-left:auto;font-size:12px;line-height:16px;font-variant-numeric:tabular-nums;color:rgba(0,0,0,.38)} [data-biu="text-field-sr"]{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
@media(pointer:coarse){[data-biu="text-field"]{--tf-height:38px;--tf-font:16px}[data-biu="text-field"][data-size="sm"]{--tf-height:34px}[data-biu="text-field"][data-size="lg"]{--tf-height:40px;--tf-font:16px}[data-biu="text-field-action"]{width:28px;height:28px}} @media (prefers-reduced-motion:reduce){[data-biu="input"],[data-biu="text-field-box"]{transition:none}}
html:not([data-appearance="dark"]) :is([data-biu="text-field-optional"],[data-biu="text-field-affix"],[data-biu="text-field-count"]),html:not([data-appearance="dark"]) [data-biu="text-field"]:not([data-invalid]) [data-biu="text-field-message"]{color:var(--biu-color-supporting, rgba(0,0,0,.61))}
html:not([data-appearance="dark"]) [data-biu="input"]::placeholder{color:rgba(0,0,0,.58)}
@media (forced-colors:active){[data-biu="input"]:focus-visible,[data-biu="text-field-box"]:focus-within{outline:2px solid Highlight;outline-offset:2px}}
}
`;
