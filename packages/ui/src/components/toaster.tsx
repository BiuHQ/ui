'use client';
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Toast } from '@base-ui/react/toast';
const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/** A shared manager for the Toaster in this file. */
export const toast = Toast.createToastManager();
const timerVersions = new Map<string, number>();
const timerListeners = new Set<() => void>();
const originalTimeouts = new Map<string, number | undefined>();
const restartTimerLine = (id: string) => { if (!timerListeners.size) return; timerVersions.set(id, (timerVersions.get(id) ?? 0) + 1); timerListeners.forEach(listener => listener()); };
const addToast = toast.add.bind(toast);
toast.add = options => {
  const saved = options.id && originalTimeouts.has(options.id) && !Object.hasOwn(options, 'timeout') ? { ...options, timeout: originalTimeouts.get(options.id) } : options;
  if (options.id) originalTimeouts.delete(options.id);
  const id = addToast(saved); restartTimerLine(id); return id;
};
const updateToast = toast.update.bind(toast);
toast.update = (id, updates) => {
  let resetsTimeout = false;
  if (typeof updates === 'function') updateToast(id, previous => { const exposed = originalTimeouts.has(id) ? {...previous, timeout: originalTimeouts.get(id)} : previous; const next = updates(exposed); resetsTimeout = Object.hasOwn(next, 'timeout'); return next; });
  else { resetsTimeout = Object.hasOwn(updates, 'timeout'); updateToast(id, updates); }
  if (resetsTimeout) { originalTimeouts.delete(id); restartTimerLine(id); }
};

export type ToasterProps = {
  position?: 'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';
  duration?: number;
  visibleToasts?: number;
  label?: string;
  dismissLabel?: string;
  className?: string;
  style?: CSSProperties;
};

export function Toaster({ position = 'bottom-right', duration = 4000, visibleToasts = 3, label = 'Notifications', dismissLabel = 'Dismiss notification', className, style }: ToasterProps) {
  return <><style href="biu-toaster-v1" precedence="default">{css}</style><Toast.Provider toastManager={toast} timeout={duration} limit={visibleToasts}><ToastList position={position} duration={duration} label={label} dismissLabel={dismissLabel} className={className} style={style}/></Toast.Provider></>;
}

function ToastList({ position, duration, label, dismissLabel, className, style }: { position: NonNullable<ToasterProps['position']>; duration: number; label: string; dismissLabel: string; className?: string; style?: CSSProperties }) {
  const { toasts } = Toast.useToastManager();
  const viewport = useRef<HTMLDivElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const waiting = useRef(new Map<string, { remaining: number; total: number; version: number }>());
  const resumed = useRef(new Map<string, { remaining: number; total: number; version: number }>());
  const [windowActive, setWindowActive] = useState(true);
  const [timerVersion, setTimerVersion] = useState(0);
  const previousIds = useRef<Set<string>>(new Set());
  useEffect(() => { const changed = () => setTimerVersion(value => value + 1); timerListeners.add(changed); return () => { timerListeners.delete(changed); }; }, []);
  useEffect(() => {
    const active = new Set(toasts.map(item => item.id));
    for (const id of previousIds.current) {
      if (!active.has(id)) { timerVersions.delete(id); originalTimeouts.delete(id); }
    }
    previousIds.current = active;
  }, [toasts]);
  useIsomorphicLayoutEffect(() => {
    const active = new Set(toasts.map(item => item.id));
    for (const id of waiting.current.keys()) if (!active.has(id)) waiting.current.delete(id);
    for (const id of resumed.current.keys()) if (!active.has(id)) resumed.current.delete(id);
    for (const item of toasts) {
      const version = timerVersions.get(item.id) ?? 0;
      const pending = waiting.current.get(item.id);
      if (item.transitionStatus === 'ending') { waiting.current.delete(item.id); resumed.current.delete(item.id); continue; }
      if (pending && pending.version !== version) { waiting.current.delete(item.id); resumed.current.delete(item.id); }
      const paused = waiting.current.get(item.id);
      if (item.limited && !paused && item.type !== 'loading') {
        const run = resumed.current.get(item.id);
        const currentDuration = item.timeout ?? duration;
        if (currentDuration > 0 && Number.isFinite(currentDuration)) {
          if (!originalTimeouts.has(item.id)) originalTimeouts.set(item.id, item.timeout);
          const element = [...(viewport.current?.querySelectorAll<HTMLElement>('[data-biu="toast"]') ?? [])].find(node => node.dataset.toastId === item.id);
          const animation = element?.querySelector<HTMLElement>('[data-biu="toast-timer"]')?.getAnimations?.()[0];
          const elapsed = typeof animation?.currentTime === 'number' ? animation.currentTime : 0;
          waiting.current.set(item.id, { remaining: Math.max(1, currentDuration - elapsed), total: run?.total ?? currentDuration, version });
          resumed.current.delete(item.id);
          updateToast(item.id, { timeout: 0 });
        }
      } else if (!item.limited && paused) {
        waiting.current.delete(item.id);
        resumed.current.set(item.id, paused);
        updateToast(item.id, { timeout: paused.remaining });
      }
    }
  }, [toasts, duration, timerVersion]);
  const hasToasts = toasts.length > 0;
  useEffect(() => { if (!hasToasts) { setWindowActive(true); return; } setWindowActive(typeof document === 'undefined' || !document.hasFocus ? true : document.hasFocus()); const onFocus = () => setWindowActive(true), onBlur = () => setWindowActive(false); window.addEventListener('focus', onFocus); window.addEventListener('blur', onBlur); return () => { window.removeEventListener('focus', onFocus); window.removeEventListener('blur', onBlur); }; }, [hasToasts]);
  useEffect(() => { if (!hasToasts) return; const onBlur = (event: FocusEvent) => { const target = event.target; if (target instanceof HTMLButtonElement && viewport.current?.contains(target) && target.matches('[data-biu="toast-action"]:disabled') && !event.relatedTarget) target.closest('[data-biu="toast"]')?.querySelector<HTMLButtonElement>('[data-biu="toast-close"]')?.focus(); }; document.addEventListener('focusout', onBlur); return () => document.removeEventListener('focusout', onBlur); }, [hasToasts]);
  useEffect(() => { if (!hasToasts) return; const onKey = (event: KeyboardEvent) => { const first = viewport.current?.querySelector<HTMLElement>('[data-biu=toast]:not([data-ending-style]):not([data-limited])'); if (event.key === 'F8' && first) { event.preventDefault(); if (!viewport.current?.contains(document.activeElement)) previousFocus.current = document.activeElement as HTMLElement; first.focus(); } }; document.addEventListener('keydown', onKey); return () => document.removeEventListener('keydown', onKey); }, [hasToasts]);
  useEffect(() => { if (!toasts.length && previousFocus.current) { if (document.activeElement === document.body || viewport.current?.contains(document.activeElement)) previousFocus.current.focus(); previousFocus.current = null; } }, [toasts.length]);
  return <Toast.Portal><Toast.Viewport ref={viewport} className={className} style={style} data-biu="toaster" data-position={position} data-window-inactive={!windowActive || undefined} aria-label={label}>
    {toasts.map(item => <Toast.Root key={item.id} toast={item} swipeDirection={[position.startsWith('top') ? 'up' : 'down', 'right']} data-biu="toast" data-toast-id={item.id} data-kind={item.type ?? 'default'}>
      <Toast.Content data-biu="toast-content">
        <span data-biu="toast-icon" aria-hidden="true">{item.type === 'loading' ? <span data-biu="toast-spinner"/> : item.type === 'error' ? <svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="7"/><path d="M10 6.5v4.5m0 2.4v.1"/></svg> : item.type === 'success' ? <svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="7"/><path d="m6.7 10 2.2 2.2 4.4-4.4"/></svg> : <svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="7"/><path d="M10 9v4m0-6v.1"/></svg>}</span>
        <span data-biu="toast-copy"><Toast.Title data-biu="toast-title"/>{item.description && <Toast.Description data-biu="toast-description"/>}</span>
        {item.actionProps && <Toast.Action data-biu="toast-action"/>}
        <Toast.Close data-biu="toast-close" aria-label={dismissLabel}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m6 6 8 8m0-8-8 8"/></svg></Toast.Close>
      </Toast.Content>
      {item.type !== 'loading' && Number.isFinite(item.timeout ?? duration) && (item.timeout ?? duration) > 0 && <span key={`${item.timeout ?? duration}-${timerVersions.get(item.id) ?? 0}`} data-biu="toast-timer" aria-hidden="true" style={{animationDuration:`${item.timeout ?? duration}ms`, '--toast-timer-start': (resumed.current.get(item.id)?.version === (timerVersions.get(item.id) ?? 0) ? (resumed.current.get(item.id)!.remaining / resumed.current.get(item.id)!.total) : 1)} as CSSProperties}/>}
    </Toast.Root>)}
  </Toast.Viewport></Toast.Portal>;
}

const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
@layer components.biu-base {
[data-biu="toaster"]{position:fixed;z-index:1100;bottom:24px;right:24px;width:356px;max-width:calc(100vw - 24px);height:var(--toast-frontmost-height,0px);outline:none;list-style:none}
[data-biu="toaster"][data-position^="top"]{top:24px;bottom:auto}
[data-biu="toaster"][data-position$="left"]{left:24px;right:auto}
[data-biu="toaster"][data-position$="center"]{left:50%;right:auto;transform:translateX(-50%)}
[data-biu="toast"]{position:absolute;z-index:calc(100 - var(--toast-index));bottom:0;left:0;right:0;box-sizing:border-box;border-radius:var(--biu-radius-panel, 16px);background:var(--biu-color-surface, #fff);color:var(--biu-color-text, rgba(20,20,22,.92));box-shadow:var(--biu-shadow-popup, 0 0 0 .5px rgba(0,0,0,.1),0 14px 34px -8px rgba(0,0,0,.18),0 4px 10px -3px rgba(0,0,0,.08));font:13px/19px var(--biu-font-sans, Inter,InterVariable,ui-sans-serif,system-ui,sans-serif);transform:translateY(calc(var(--toast-index) * -8px)) scale(calc(1 - var(--toast-index) * .04));transform-origin:bottom;transition:transform 320ms var(--biu-ease-out, cubic-bezier(.22,1,.36,1)),opacity var(--biu-duration-standard, 230ms) ease,translate var(--biu-duration-standard, 230ms) var(--biu-ease-out, cubic-bezier(.22,1,.36,1));touch-action:none}
[data-biu="toaster"][data-position^="top"] [data-biu="toast"]{top:0;bottom:auto;transform-origin:top;transform:translateY(calc(var(--toast-index) * 8px)) scale(calc(1 - var(--toast-index) * .04))}
[data-biu="toast"][data-expanded]{transform:translateY(calc(-1 * var(--toast-offset-y) - var(--toast-index) * 10px))}
[data-biu="toaster"][data-position^="top"] [data-biu="toast"][data-expanded]{transform:translateY(calc(var(--toast-offset-y) + var(--toast-index) * 10px))}
[data-biu="toast"][data-starting-style],[data-biu="toast"][data-ending-style],[data-biu="toast"][data-limited]{opacity:0}
[data-biu="toast"]:is([data-starting-style],[data-ending-style]){translate:0 8px}
[data-biu="toaster"][data-position^="top"] [data-biu="toast"]:is([data-starting-style],[data-ending-style]){translate:0 -8px}
[data-biu="toast"][data-swiping]{transition:none;transform:translate(var(--toast-swipe-movement-x),var(--toast-swipe-movement-y))}
[data-biu="toaster"][data-position^="top"] [data-biu="toast"][data-swiping]{transition:none;transform:translate(var(--toast-swipe-movement-x),var(--toast-swipe-movement-y))}
[data-biu="toast"]:focus-visible{outline:2px solid var(--biu-color-focus, rgba(0,96,226,.7));outline-offset:3px}
[data-biu="toast-content"]{display:flex;align-items:flex-start;gap:var(--biu-space-8, 8px);box-sizing:border-box;padding:12px 14px 12px 12px}
[data-biu="toast-icon"]{display:grid;place-items:center;flex:none;width:16px;height:20px;color:rgba(0,0,0,.447)}
[data-biu="toast"][data-kind="success"] [data-biu="toast-icon"]{color:#1e8a4f}[data-biu="toast"][data-kind="error"] [data-biu="toast-icon"]{color:#f04438}
[data-biu="toast-icon"] svg,[data-biu="toast-close"] svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
[data-biu="toast-copy"]{flex:1;min-width:0}[data-biu="toast-title"]{margin:0;font-size:13px;line-height:20px;font-weight:500;color:#000;overflow-wrap:anywhere}[data-biu="toast-description"]{margin:0;color:rgba(0,0,0,.61);font-size:13px;line-height:20px;overflow-wrap:anywhere}
[data-biu="toast-action"],[data-biu="toast-close"]{border:0;cursor:pointer;font:inherit}
[data-biu="toast-action"]{flex:0 1 auto;align-self:center;min-width:0;max-width:50%;height:28px;margin:-4px 0;padding:0 10px;border-radius:var(--biu-radius-control, 11px);background:var(--biu-color-surface, #fff);color:#000;box-shadow:var(--biu-shadow-card, 0 0 0 .5px rgba(0,0,0,.06),0 1px 1px -1px rgba(0,0,0,.1),0 1px 2px rgba(0,0,0,.05));font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
[data-biu="toast-action"]:hover:not(:disabled),[data-biu="toast-close"]:hover{box-shadow:0 0 0 .5px rgba(0,0,0,.1),0 1px 1px -1px rgba(0,0,0,.12),0 1px 3px rgba(0,0,0,.07)}
[data-biu="toast-action"]:disabled{opacity:.4;cursor:default}
[data-biu="toast-close"]{position:absolute;top:-8px;left:-8px;z-index:1;display:grid;place-items:center;width:24px;height:24px;padding:0;border-radius:50%;background:var(--biu-color-surface, #fff);box-shadow:var(--biu-shadow-card, 0 0 0 .5px rgba(0,0,0,.06),0 1px 1px -1px rgba(0,0,0,.1),0 1px 2px rgba(0,0,0,.05));color:var(--biu-color-muted, rgba(0,0,0,.6))}
[data-biu="toast-action"]:focus-visible,[data-biu="toast-close"]:focus-visible{outline:2px solid var(--biu-color-focus, rgba(0,96,226,.7));outline-offset:2px}
@media(hover:hover){[data-biu="toast-close"]{opacity:0;transform:scale(.8);transition:opacity 160ms,transform 200ms}[data-biu="toaster"]:hover [data-biu="toast-close"],[data-biu="toaster"]:focus-within [data-biu="toast-close"]{opacity:1;transform:none}}
@media(pointer:coarse){[data-biu="toast-close"]{width:28px;height:28px;opacity:1;transform:none}}
[data-biu="toast-spinner"]{width:14px;height:14px;border:1.5px solid #bbb;border-top-color:#555;border-radius:50%;animation:biu-toast-spin .7s linear infinite}@keyframes biu-toast-spin{to{transform:rotate(360deg)}}
[data-biu="toast-timer"]{position:absolute;bottom:1px;left:12px;right:12px;height:1px;border-radius:1px;background:rgba(0,0,0,.1);transform-origin:left center;animation:biu-toast-timer linear forwards;pointer-events:none}
[data-biu="toaster"]:is([data-expanded],[data-window-inactive]) [data-biu="toast-timer"]{animation-play-state:paused}
@keyframes biu-toast-timer{from{transform:scaleX(var(--toast-timer-start,1))}to{transform:scaleX(0)}}
@media(max-width:480px){[data-biu="toaster"]{left:12px!important;right:12px!important;bottom:12px;width:auto;max-width:none;transform:none!important}[data-biu="toaster"][data-position^="top"]{top:12px;bottom:auto}}
@media(prefers-reduced-motion:reduce){[data-biu="toast"],[data-biu="toast-spinner"],[data-biu="toast-close"]{transition:none;animation:none}[data-biu="toast-timer"]{display:none}}
}
`;
