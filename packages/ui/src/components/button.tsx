'use client';
import { Fragment, isValidElement, useEffect, useImperativeHandle, useLayoutEffect, useRef, type ComponentPropsWithRef, type ReactNode } from 'react';
const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export type ButtonProps = ComponentPropsWithRef<'button'> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'destructive';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: ReactNode;
  iconRight?: ReactNode;
};

const iconIds = new WeakMap<object, number>();
let nextIconId = 0;
function sameRecord(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) || Array.isArray(b)) return false;
  const left = a as Record<string, unknown>, right = b as Record<string, unknown>;
  const keys = Object.keys(left);
  return keys.length === Object.keys(right).length && keys.every(key => Object.hasOwn(right, key) && Object.is(left[key], right[key]));
}
function sameLabel(a: ReactNode, b: ReactNode): boolean {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((part, index) => sameLabel(part, b[index]));
  if (!isValidElement(a) || !isValidElement(b) || a.type !== b.type || a.key !== b.key || (typeof a.type !== 'string' && a.type !== Fragment)) return false;
  const left = a.props as Record<string, unknown>, right = b.props as Record<string, unknown>;
  const keys = Object.keys(left);
  return keys.length === Object.keys(right).length && keys.every(key => Object.hasOwn(right, key) && (key === 'children' ? sameLabel(left[key] as ReactNode, right[key] as ReactNode) : key === 'style' ? sameRecord(left[key], right[key]) : Object.is(left[key], right[key])));
}
function iconKey(node: ReactNode): string {
  if (!isValidElement(node)) return node == null ? 'none' : String(node);
  const type = node.type;
  if (typeof type === 'string' || typeof type === 'symbol') return `${String(type)}:${node.key ?? ''}`;
  const identity = type as object;
  if (!iconIds.has(identity)) iconIds.set(identity, ++nextIconId);
  return `${iconIds.get(identity)}:${node.key ?? ''}`;
}

export function Button({ variant = 'primary', size = 'md', loading = false, icon, iconRight, children, disabled, onClick, type = 'button', ref, ...props }: ButtonProps) {
  const hasLabel = children != null && children !== false && children !== '';
  const textLabel = typeof children === 'string' || typeof children === 'number' ? String(children) : undefined;
  const needsLabelSpinner = loading && !icon && hasLabel && textLabel === undefined;
  const element = useRef<HTMLButtonElement>(null);
  const leftKey = iconKey(icon);
  const rightKey = iconKey(iconRight);
  const previous = useRef({ children, leftKey, rightKey, width: 0 });
  const labelChanged = !sameLabel(previous.current.children, children);
  const iconsChanged = previous.current.leftKey !== leftKey || previous.current.rightKey !== rightKey;
  const contentChanged = labelChanged || iconsChanged;
  useImperativeHandle(ref, () => element.current!, []);
  useIsomorphicLayoutEffect(() => {
    const button = element.current;
    if (!button) return;
    const from = previous.current.width;
    if (!from || contentChanged) {
      const width = button.getBoundingClientRect().width;
      previous.current = { children, leftKey, rightKey, width };
      if (contentChanged && from && Math.abs(from - width) >= .5 && !window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) {
        button.animate([{ width: `${from}px` }, { width: `${width}px` }], { duration: 480, easing: 'cubic-bezier(0.25, 1, 0.5, 1)' });
      }
    }
  }, [contentChanged, leftKey, rightKey, size, variant]);
  return <>
    <style href="biu-button-v1" precedence="default">{css}</style>
    <button {...props} ref={element} type={type} disabled={disabled} data-biu="button" data-variant={variant} data-size={size}
      data-loading={loading || undefined} data-label-changed={labelChanged || undefined} data-icons-changed={iconsChanged || undefined} data-icon-only={!hasLabel && Boolean(icon || iconRight) || undefined}
      data-icon-left={hasLabel && Boolean(icon || needsLabelSpinner) || undefined} data-icon-right={hasLabel && Boolean(iconRight) || undefined}
      aria-busy={loading || undefined} aria-disabled={loading || undefined}
      onClick={event => { if (loading) { event.preventDefault(); return; } onClick?.(event); }}>
      {icon && <span key={`left-${leftKey}`} data-biu="button-icon" aria-hidden="true">{loading ? <svg data-biu="button-spinner" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="9" opacity=".25"/><path d="M12 3a9 9 0 0 1 9 9"/></svg> : icon}</span>}
      {needsLabelSpinner && <span data-biu="button-icon" aria-hidden="true"><svg data-biu="button-spinner" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="9" opacity=".25"/><path d="M12 3a9 9 0 0 1 9 9"/></svg></span>}
      {hasLabel && <span key={textLabel ?? 'label'} data-biu="button-label" data-text={textLabel}>{children}</span>}
      {iconRight && <span key={`right-${rightKey}`} data-biu="button-icon" aria-hidden="true">{loading && !icon && !hasLabel ? <svg data-biu="button-spinner" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="9" opacity=".25"/><path d="M12 3a9 9 0 0 1 9 9"/></svg> : iconRight}</span>}
    </button>
  </>;
}

export type ButtonLinkProps = ComponentPropsWithRef<'a'> & {variant?: ButtonProps['variant']; size?: ButtonProps['size']; icon?: ReactNode; iconRight?: ReactNode; disabled?: boolean};
export function ButtonLink({variant='primary',size='md',icon,iconRight,disabled=false,href,tabIndex,onClick,children,ref,...props}:ButtonLinkProps) {
  const hasLabel = children != null && children !== false && children !== '';
  return <><style href="biu-button-v1" precedence="default">{css}</style><a {...props} ref={ref} href={disabled ? undefined : href} role={disabled ? 'link' : props.role} aria-disabled={disabled || undefined} data-disabled={disabled || undefined} tabIndex={disabled ? undefined : tabIndex} data-biu="button" data-variant={variant} data-size={size} data-icon-only={!hasLabel && Boolean(icon || iconRight) || undefined} data-icon-left={hasLabel && Boolean(icon) || undefined} data-icon-right={hasLabel && Boolean(iconRight) || undefined} onClick={event => { if (disabled) { event.preventDefault(); event.stopPropagation(); return; } onClick?.(event); }}>{icon && <span data-biu="button-icon" aria-hidden="true">{icon}</span>}{hasLabel && <span data-biu="button-label">{children}</span>}{iconRight && <span data-biu="button-icon" aria-hidden="true">{iconRight}</span>}</a></>;
}

const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
@layer components.biu-base {
[data-biu="button"] { --h:var(--biu-control-md, 32px);--px:12px;--gap:6px;--fs:13px;--lh:20px;--icon:16px; position:relative;display:inline-flex;align-items:center;justify-content:center;gap:var(--gap);box-sizing:border-box;height:var(--h);padding:0 var(--px);margin:0;border:0;border-radius:var(--biu-radius-control, 11px);font-family:var(--biu-font-sans, Inter,InterVariable,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif);font-size:var(--fs);font-weight:500;line-height:var(--lh);max-width:100%;min-width:0;white-space:nowrap;cursor:pointer;user-select:none;-webkit-tap-highlight-color:transparent;-webkit-font-smoothing:antialiased;overflow:hidden;transition:background-color var(--biu-duration-instant, 120ms) ease,color var(--biu-duration-instant, 120ms) ease,filter var(--biu-duration-quick, 170ms) ease,box-shadow var(--biu-duration-quick, 170ms) var(--biu-ease-out, cubic-bezier(.22,1,.36,1)),transform var(--biu-duration-instant, 120ms) var(--biu-ease-out, cubic-bezier(.22,1,.36,1)),opacity var(--biu-duration-instant, 120ms) ease; }
a[data-biu="button"]{text-decoration:none}
[data-biu="button"][data-size="sm"] {--h:var(--biu-control-sm, 28px);--px:10px;--gap:4px;--fs:12px;--lh:16px;--icon:14px}
[data-biu="button"][data-size="lg"] {--h:var(--biu-control-lg, 36px);--px:15px}
@media (pointer:coarse) { [data-biu="button"][data-size="sm"]{--h:32px} [data-biu="button"][data-size="md"]{--h:36px} [data-biu="button"][data-size="lg"]{--h:40px} }
[data-biu="button"][data-icon-left]{padding-left:calc(var(--px) - 2px)} [data-biu="button"][data-icon-right]{padding-right:calc(var(--px) - 2px)} [data-biu="button"][data-icon-only]{width:var(--h);padding:0}
[data-biu="button"][data-variant="primary"]{background:var(--biu-bg-primary, linear-gradient(180deg,#3e3e45 0%,#242429 52%,#17171a 100%));color:var(--biu-color-on-primary, #fcfcfc);box-shadow:var(--biu-shadow-primary-rim, inset 0 1px 0 rgba(255,255,255,.24),inset 0 -1px 0 rgba(0,0,0,.34),0 0 0 .5px rgba(0,0,0,.2),0 2px 4px -1px rgba(0,0,0,.1))}
[data-biu="button"][data-variant="primary"]:hover:not(:disabled):not([data-disabled]){filter:brightness(1.12);box-shadow:var(--biu-shadow-primary-hover, inset 0 1px 0 rgba(255,255,255,.28),inset 0 -1px 0 rgba(0,0,0,.38),0 0 0 .5px rgba(0,0,0,.26),0 3px 8px -3px rgba(0,0,0,.14))}
[data-biu="button"][data-variant="primary"]:active:not(:disabled):not([data-disabled]):not([data-loading]){filter:brightness(.98);box-shadow:var(--biu-shadow-primary-active, inset 0 1px 2px rgba(0,0,0,.38),0 0 0 .5px rgba(0,0,0,.22))}
[data-biu="button"][data-variant="secondary"]{background:var(--biu-bg-secondary, linear-gradient(180deg,#ffffff 0%,#f4f4f6 100%));color:var(--biu-color-text, rgba(20,20,22,.92));box-shadow:var(--biu-shadow-control, inset 0 1px 0 rgba(255,255,255,.95),inset 0 -1px 0 rgba(0,0,0,.06),0 0 0 .5px rgba(0,0,0,.11),0 2px 4px -1px rgba(0,0,0,.06))} [data-biu="button"][data-variant="secondary"]:hover:not(:disabled):not([data-disabled]){background:var(--biu-bg-secondary-hover, linear-gradient(180deg,#ffffff 0%,#ededf0 100%));box-shadow:var(--biu-shadow-control-hover, inset 0 1px 0 #ffffff,inset 0 -1px 0 rgba(0,0,0,.08),0 0 0 .5px rgba(0,0,0,.16),0 4px 10px -3px rgba(0,0,0,.1))}
[data-biu="button"][data-variant="secondary"]:active:not(:disabled):not([data-disabled]):not([data-loading]){box-shadow:var(--biu-shadow-control-active, inset 0 1px 2px rgba(0,0,0,.08),0 0 0 .5px rgba(0,0,0,.14))}
[data-biu="button"][data-variant="ghost"]{background:transparent;color:var(--biu-color-supporting, rgba(20,20,22,.62))} [data-biu="button"][data-variant="ghost"]:hover:not(:disabled):not([data-disabled]){background:var(--biu-color-hover, rgba(20,20,22,.05));color:var(--biu-color-text, rgba(20,20,22,.92))}
[data-biu="button"][data-variant="destructive"]{background:var(--biu-tone-danger-bg, rgba(229,57,45,.11));color:var(--biu-tone-danger-fg, #b42318)} [data-biu="button"][data-variant="destructive"]:hover:not(:disabled):not([data-disabled]){background:rgba(229,57,45,.17)}
[data-biu="button"]:active:not(:disabled):not([data-disabled]):not([data-loading]){transform:translateY(1.5px) scale(.97)} [data-biu="button"]:focus-visible{outline:2px solid var(--biu-color-focus, rgba(20,20,22,.75));outline-offset:2px} [data-biu="button"]:disabled,[data-biu="button"][data-disabled]{opacity:.4;cursor:default} [data-biu="button"][data-loading]{cursor:default}
[data-biu="button"][data-icon-right] [data-biu="button-icon"]:last-child{transition:transform var(--biu-duration-quick, 170ms) var(--biu-ease-out, cubic-bezier(.22,1,.36,1))}
@media(hover:hover){[data-biu="button"][data-icon-right]:hover:not(:disabled):not([data-disabled]) [data-biu="button-icon"]:last-child{transform:translateX(2px)}}
[data-biu="button"][data-label-changed] [data-biu="button-label"]{animation:biu-button-label-in var(--biu-duration-standard, 230ms) var(--biu-ease-out, cubic-bezier(.22,1,.36,1)) both} @keyframes biu-button-label-in{from{opacity:0;filter:blur(2px);transform:translateY(20%)}} [data-biu="button"][data-icons-changed] [data-biu="button-icon"]{animation:biu-button-icon-in var(--biu-duration-standard, 230ms) var(--biu-ease-pop, cubic-bezier(.2,1.35,.4,1)) both} @keyframes biu-button-icon-in{from{opacity:0;transform:scale(.72)}}
[data-biu="button-icon"]{display:grid;place-items:center;flex:none;width:var(--icon);height:var(--icon);line-height:1;overflow:hidden} [data-biu="button-icon"]>svg,[data-biu="button-icon"]>img{display:block;width:100%;height:100%;object-fit:contain} [data-biu="button-label"]{position:relative;min-width:0;overflow:hidden;text-overflow:ellipsis}
[data-biu="button"][data-loading] [data-biu="button-label"]{color:inherit;opacity:.85} [data-biu="button"][data-loading] [data-biu="button-label"]::after{content:attr(data-text);content:attr(data-text) / "";position:absolute;inset:0;color:inherit;-webkit-text-fill-color:transparent;background:linear-gradient(90deg,transparent 38%,currentColor 50%,transparent 62%) 100% 0 / 300% 100% no-repeat;-webkit-background-clip:text;background-clip:text;pointer-events:none;animation:biu-button-shimmer 1040ms linear infinite}
[data-biu="button-spinner"]{animation:biu-button-spin 900ms linear infinite} @keyframes biu-button-spin{to{transform:rotate(360deg)}} @keyframes biu-button-shimmer{from{background-position:100% 0}to{background-position:0% 0}} @media(prefers-reduced-motion:reduce){[data-biu="button"],[data-biu="button"] *,[data-biu="button"] *::after{transition:none!important;animation:none!important} [data-biu="button"][data-loading] [data-biu="button-label"]::after{opacity:0} [data-biu="button-spinner"] path{opacity:0} [data-biu="button-spinner"] circle{opacity:.75;stroke-dasharray:4 4}}
}
`;
