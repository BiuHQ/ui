'use client';
import { useEffect, useId, useLayoutEffect, useRef, useImperativeHandle, type ComponentPropsWithRef, type ReactNode } from 'react';
const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export type CheckboxProps = Omit<ComponentPropsWithRef<'input'>, 'type' | 'size'> & {
  label?: ReactNode;
  description?: ReactNode;
  indeterminate?: boolean;
  error?: ReactNode;
  variant?: 'plain' | 'card';
};

export function Checkbox({label, description, indeterminate = false, error, variant = 'plain', className, id, disabled, onChange, ref, 'aria-describedby': describedBy, ...props}: CheckboxProps) {
  const autoId = useId();
  const inputId = id ?? `${autoId}-input`;
  const descriptionId = `${autoId}-description`;
  const labelId = `${autoId}-label`;
  const errorId = `${autoId}-error`;
  const input = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => input.current!, []);
  useIsomorphicLayoutEffect(() => { if (input.current) input.current.indeterminate = indeterminate; }, [indeterminate]);
  const hasError = error != null && typeof error !== 'boolean' && error !== '';
  const invalid = hasError || (props['aria-invalid'] !== undefined && props['aria-invalid'] !== false && props['aria-invalid'] !== 'false');
  return <><style href="biu-checkbox-v1" precedence="default">{css}</style><div data-biu="checkbox" data-variant={variant} data-invalid={invalid || undefined} data-disabled={disabled || undefined} className={className}>
    <label data-biu="checkbox-row" htmlFor={inputId}>
      <span data-biu="checkbox-control"><input {...props} ref={input} id={inputId} type="checkbox" disabled={disabled} data-biu="checkbox-input" aria-labelledby={props['aria-labelledby'] ?? (!props['aria-label'] && label != null ? labelId : undefined)} aria-invalid={hasError ? true : props['aria-invalid']} aria-describedby={[describedBy, description ? descriptionId : null, hasError ? errorId : null].filter(Boolean).join(' ') || undefined} onChange={event=>{
        if (props.checked !== undefined) event.currentTarget.indeterminate = indeterminate;
        onChange?.(event);
      }}/><span data-biu="checkbox-box" aria-hidden="true"><svg viewBox="0 0 16 16"><path data-biu="checkbox-tick" d="M4 8.5 6.75 11.25 12 5"/><path data-biu="checkbox-dash" d="M4.5 8h7"/></svg></span></span>
      {(label != null || description != null) && <span data-biu="checkbox-text">{label != null && <span data-biu="checkbox-label" id={labelId}>{label}</span>}{description != null && <span data-biu="checkbox-description" id={descriptionId}>{description}</span>}</span>}
    </label>{hasError && <p data-biu="checkbox-error" id={errorId} aria-live="polite">{error}</p>}
  </div></>;
}
const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
@layer components.biu-base {
[data-biu="checkbox"]{display:flex;flex-direction:column;gap:var(--biu-space-4, 4px);min-width:0;font:13px/20px var(--biu-font-sans, Inter,InterVariable,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif);color:var(--biu-color-text, rgba(0,0,0,.88));-webkit-font-smoothing:antialiased}
[data-biu="checkbox-row"]{display:flex;align-items:flex-start;gap:10px;min-width:0;cursor:pointer;-webkit-tap-highlight-color:transparent}
[data-biu="checkbox"][data-variant="plain"] [data-biu="checkbox-row"]{width:fit-content;max-width:100%}
[data-biu="checkbox"][data-disabled] [data-biu="checkbox-row"]{cursor:not-allowed;opacity:.5}
[data-biu="checkbox-control"]{position:relative;display:grid;flex:none;place-items:center;width:18px;height:20px}
[data-biu="checkbox-input"]{position:absolute;inset:-6px;width:calc(100% + 12px);height:calc(100% + 12px);margin:0;opacity:0;cursor:inherit}
[data-biu="checkbox-box"]{display:grid;place-items:center;width:18px;height:18px;box-sizing:border-box;border-radius:6px;background:var(--biu-color-surface, #fff);box-shadow:inset 0 0 0 1.5px rgba(20,20,22,.18),0 1px 1px rgba(0,0,0,.04);color:#fff;pointer-events:none;transition:background-color 200ms ease,box-shadow var(--biu-duration-instant, 120ms) ease,transform var(--biu-duration-quick, 160ms) var(--biu-ease-pop, cubic-bezier(.2,1.35,.4,1))}
[data-biu="checkbox-row"]:hover [data-biu="checkbox-input"]:where(:not(:checked):not(:indeterminate):not(:disabled))+[data-biu="checkbox-box"]{box-shadow:inset 0 0 0 1.5px rgba(20,20,22,.34),0 1px 1px rgba(0,0,0,.04)}
[data-biu="checkbox-input"]:active:not(:disabled)+[data-biu="checkbox-box"]{transform:scale(.9)} [data-biu="checkbox-input"]:is(:checked,:indeterminate)+[data-biu="checkbox-box"]{background:var(--biu-color-primary, rgba(20,20,22,.9));box-shadow:none} [data-biu="checkbox-input"]:focus-visible+[data-biu="checkbox-box"]{outline:2px solid var(--biu-color-focus, rgba(20,20,22,.75));outline-offset:2px} [data-biu="checkbox"][data-invalid] [data-biu="checkbox-input"]:not(:checked)+[data-biu="checkbox-box"]{box-shadow:inset 0 0 0 1.5px #c4320a}
[data-biu="checkbox-box"] svg{display:block;width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round} [data-biu="checkbox-tick"]{stroke-dasharray:16;stroke-dashoffset:16;transition:stroke-dashoffset 200ms cubic-bezier(.4,0,.2,1)} [data-biu="checkbox-dash"]{stroke-dasharray:10;stroke-dashoffset:10;transition:stroke-dashoffset 200ms cubic-bezier(.4,0,.2,1)} [data-biu="checkbox-input"]:checked:not(:indeterminate)+[data-biu="checkbox-box"] [data-biu="checkbox-tick"]{stroke-dashoffset:0;transition-duration:260ms} [data-biu="checkbox-input"]:indeterminate+[data-biu="checkbox-box"] [data-biu="checkbox-dash"]{stroke-dashoffset:0;transition-duration:260ms}
[data-biu="checkbox-text"]{display:grid;min-width:0} [data-biu="checkbox-label"],[data-biu="checkbox-description"],[data-biu="checkbox-error"]{overflow-wrap:anywhere} [data-biu="checkbox-description"]{font-size:12px;line-height:16px;color:rgba(0,0,0,.45)} [data-biu="checkbox-error"]{margin:0 0 0 26px;font-size:12px;line-height:16px;color:#c4320a}
[data-biu="checkbox"][data-variant="card"] [data-biu="checkbox-row"]{padding:10px 12px;border-radius:var(--biu-radius-panel, 16px);background:var(--biu-color-surface, #fff);box-shadow:var(--biu-shadow-control, 0 0 0 .5px rgba(0,0,0,.08),0 1px 1px -1px rgba(0,0,0,.1),0 1px 2px rgba(0,0,0,.05));transition:box-shadow 200ms ease,background-color 200ms ease} [data-biu="checkbox"][data-variant="card"] [data-biu="checkbox-row"]:has([data-biu="checkbox-input"]:checked){background:rgba(0,0,0,.025);box-shadow:0 0 0 .5px rgba(0,0,0,.1),0 1px 2px rgba(0,0,0,.05)} html:not([data-biu-theme="comic"]) [data-biu="checkbox"][data-variant="card"]:not([data-disabled]) [data-biu="checkbox-row"]:hover{box-shadow:0 0 0 .5px rgba(0,0,0,.08),0 4px 12px -6px rgba(0,0,0,.09),0 1px 2px rgba(0,0,0,.05)} [data-biu="checkbox"][data-variant="card"] [data-biu="checkbox-label"]{font-weight:500} [data-biu="checkbox"][data-variant="card"] [data-biu="checkbox-error"]{margin-left:2px}
@media(pointer:coarse){[data-biu="checkbox"]{font-size:15px;line-height:22px}[data-biu="checkbox-control"]{width:20px;height:22px}[data-biu="checkbox-box"]{width:20px;height:20px;border-radius:5.5px}[data-biu="checkbox-box"] svg{width:18px;height:18px}}
@media(prefers-reduced-motion:reduce){[data-biu="checkbox"] *{transition-duration:1ms!important;animation-duration:1ms!important}}
html:not([data-appearance="dark"]) [data-biu="checkbox-description"]{color:var(--biu-color-supporting, rgba(0,0,0,.61))}
}
`;
