'use client';
import React, {useEffect, useImperativeHandle, useLayoutEffect, useRef} from 'react';
const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export type PaginationLabels = {
  navigation: string;
  rowsPerPage: string;
  previousPage: string;
  nextPage: string;
  page: (page: number) => string;
  pageOf: (current: string, count: string) => string;
  range: (start: string, end: string, total: string) => string;
  emptyRange: string;
};

export type PaginationProps = Omit<React.ComponentProps<'nav'>, 'onChange'> & {
  page: number;
  onPageChange: (page: number) => void;
  total?: number;
  pageSize?: number;
  pageCount?: number;
  pageSizes?: number[];
  onPageSizeChange?: (size: number) => void;
  siblings?: number;
  compact?: boolean;
  disabled?: boolean;
  locale?: string;
  labels?: Partial<PaginationLabels>;
};

const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
@layer components.biu-base {
[data-biu="pagination"]{--p-text:rgba(0,0,0,.61);--p-strong:#222;--p-hover:rgba(0,0,0,.05);--p-selected:#fff;--p-active:#171717;--p-active-text:#fff;--p-border:rgba(0,0,0,.12);display:flex;align-items:center;justify-content:space-between;gap:var(--biu-space-12, 12px);flex-wrap:wrap;color:var(--p-text);font:400 13px/20px var(--biu-font-sans, Inter,InterVariable,ui-sans-serif,system-ui,sans-serif);font-variant-numeric:tabular-nums}
[data-biu="pagination"] *{box-sizing:border-box}
[data-biu="pagination-info"],[data-biu="pagination-pages"],[data-biu="pagination-size"]{display:flex;align-items:center;gap:8px;min-width:0;max-width:100%}
[data-biu="pagination-info"],[data-biu="pagination-size"]{flex-wrap:wrap}
[data-biu="pagination-info"]>span,[data-biu="pagination-size"]>span{white-space:nowrap}
[data-biu="pagination-select-wrap"]{position:relative;display:inline-flex;align-items:center}
[data-biu="pagination-select-icon"]{position:absolute;right:8px;width:13px;height:13px;pointer-events:none;opacity:.65}
[data-biu="pagination-pages"]{list-style:none;margin:0;padding:0;gap:2px;flex-wrap:wrap;max-width:100%}
[data-biu="pagination"] button,[data-biu="pagination"] select{font:inherit;color:inherit;cursor:pointer}
[data-biu="pagination"] button{position:relative;display:grid;place-items:center;min-width:28px;height:var(--biu-control-md, 32px);padding:0 6px;border:1px solid transparent;border-radius:var(--biu-radius-control, 11px);background:transparent;transition:color var(--biu-duration-instant, 120ms) ease,background-color var(--biu-duration-instant, 120ms) ease,transform var(--biu-duration-instant, 120ms) var(--biu-ease-out, cubic-bezier(.22,1,.36,1))}
[data-biu="pagination"] button:hover:not(:disabled):not([aria-current="page"]){background:var(--p-hover);color:var(--p-strong)}
[data-biu="pagination"] button[aria-current="page"]{color:var(--p-active-text)}
[data-biu="pagination-indicator"]{position:absolute;inset:0;border-radius:var(--biu-radius-control, 11px);background:var(--biu-bg-primary, var(--p-active));box-shadow:var(--biu-shadow-primary-rim, inset 0 1px 0 rgba(255,255,255,.2),0 2px 4px rgba(0,0,0,.18));pointer-events:none}
[data-biu="pagination-label"]{position:relative}
[data-biu="pagination"] button:active:not(:disabled){transform:translateY(1px) scale(.95)}
[data-biu="pagination"] button:focus-visible,[data-biu="pagination"] select:focus-visible{outline:2px solid var(--biu-color-focus, rgba(20,20,22,.75));outline-offset:2px}
[data-biu="pagination"] button:disabled,[data-biu="pagination"] select:disabled{opacity:.4;cursor:not-allowed}
[data-biu="pagination"] select{appearance:none;-webkit-appearance:none;height:var(--biu-control-md, 32px);min-width:54px;padding:0 26px 0 10px;border:0;border-radius:var(--biu-radius-control, 11px);background:var(--biu-bg-secondary, var(--p-selected));box-shadow:var(--biu-shadow-control, 0 0 0 .5px rgba(0,0,0,.12),0 2px 4px -1px rgba(0,0,0,.06));color:var(--p-strong);line-height:var(--biu-control-md, 32px)}
[data-biu="pagination"] svg{width:14px;height:14px}
[data-biu="pagination-gap"]{min-width:22px;text-align:center}
html[data-appearance="dark"] [data-biu="pagination"]{--p-text:#b7b7b7;--p-strong:#f2f2f2;--p-hover:#383838;--p-selected:#292929;--p-active:#f2f2f2;--p-active-text:#171717;--p-border:#555}
html[data-biu-theme="comic"] [data-biu="pagination"]{--p-text:#282828;--p-strong:#171717;--p-hover:#f7d7ec;--p-selected:#ffe05a;--p-active:#ffe05a;--p-active-text:#171717;--p-border:#171717;font-weight:700}
html[data-biu-theme="comic"] [data-biu="pagination-indicator"],html[data-biu-theme="comic"] [data-biu="pagination"] select{border:2px solid var(--p-border);border-radius:5px;box-shadow:2px 2px 0 var(--p-border)}
html[data-biu-theme="comic"] [data-biu="pagination-indicator"]{background:var(--p-active)}
html[data-biu-theme="comic"] [data-biu="pagination"] select{background:var(--p-selected)}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="pagination"]{--p-text:#f5edc8;--p-strong:#171717;--p-hover:#555;--p-selected:#ffe05a;--p-border:#f5edc8}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="pagination"] button:hover:not(:disabled):not([aria-current]){color:#fff}
@media(prefers-reduced-motion:reduce){[data-biu="pagination"] button{transition:none}[data-biu="pagination"] button:active:not(:disabled){transform:none}}
@media(max-width:480px){[data-biu="pagination"]{justify-content:flex-start}[data-biu="pagination-info"]{width:100%;justify-content:space-between}}
}
`;

export function Pagination({page,onPageChange,total,pageSize=20,pageCount,pageSizes,onPageSizeChange,siblings=1,compact=false,disabled=false,locale='en-US',labels,ref,...props}: PaginationProps) {
  const t: PaginationLabels = {
    navigation: 'Pagination',
    rowsPerPage: 'Rows per page',
    previousPage: 'Previous page',
    nextPage: 'Next page',
    page: (n) => `Page ${n}`,
    pageOf: (c, totalPages) => `Page ${c} of ${totalPages}`,
    range: (start, end, totalItems) => `${start}–${end} of ${totalItems}`,
    emptyRange: '0 of 0',
    ...labels,
  };
  const navigation = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => navigation.current!, []);
  const previous = useRef<{page:number; rect:{left:number;top:number;width:number;height:number}} | null>(null);
  const navFocus = useRef<'prev' | 'next' | null>(null);
  const safeSize = Number.isFinite(pageSize) ? pageSize : 20;
  const safeTotal = total !== undefined && Number.isFinite(total) ? total : undefined;
  const safePageCount = pageCount !== undefined && Number.isFinite(pageCount) ? pageCount : 1;
  const safePage = Number.isFinite(page) ? page : 1;
  const size = Math.max(1, Math.floor(safeSize));
  const count = Math.max(1, safeTotal === undefined ? Math.floor(safePageCount) : Math.ceil(Math.max(0,safeTotal)/size));
  const current = Math.min(count, Math.max(1, Math.floor(safePage)));
  useIsomorphicLayoutEffect(() => {
    const button = navigation.current?.querySelector<HTMLButtonElement>('button[aria-current="page"]');
    const indicator = button?.querySelector<HTMLElement>('[data-biu="pagination-indicator"]');
    if (!button || !indicator) { previous.current = null; return; }
    const bounds = button.getBoundingClientRect();
    const list = button.closest('[data-biu="pagination-pages"]')!.getBoundingClientRect();
    const rect = {left:bounds.left-list.left, top:bounds.top-list.top, width:bounds.width, height:bounds.height};
    const old = previous.current;
    previous.current = {page: current, rect};
    if (old && old.page !== current && old.rect.width && rect.width && !window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) {
      const animation = indicator.animate([{transform:`translate(${old.rect.left-rect.left}px, ${old.rect.top-rect.top}px) scale(${old.rect.width/rect.width}, ${old.rect.height/rect.height})`}, {transform:'none'}], {duration:350, easing:'cubic-bezier(.22,1,.36,1)'});
      return () => animation.cancel();
    }
  }, [current, count, compact, siblings]);
  useEffect(() => {
    const dir = navFocus.current;
    navFocus.current = null;
    if (!dir || disabled || total === 0) return;
    if (dir === 'next' ? current !== count : current !== 1) return;
    const active = document.activeElement;
    const trigger = navigation.current?.querySelector(`button[data-nav="${dir}"]`);
    if (active !== trigger && active !== document.body) return;
    const currentPage = navigation.current?.querySelector<HTMLButtonElement>('button[aria-current="page"]:not(:disabled)');
    const fallback = dir === 'next' ? 'prev' : 'next';
    (currentPage ?? navigation.current?.querySelector<HTMLButtonElement>(`button[data-nav="${fallback}"]:not(:disabled)`))?.focus();
  }, [current, count, disabled, compact, total]);
  const shown = new Set<number>([1,count]);
  const radius = Math.max(0,Math.floor(siblings));
  const start = Math.max(2, Math.min(current-radius, count-(radius*2+2)));
  const end = Math.min(count-1, Math.max(current+radius, radius*2+3));
  for (let n=start;n<=end;n++) shown.add(n);
  const numbers = [...shown].sort((a,b)=>a-b);
  const options = [...new Set([...(pageSizes ?? []),size])].filter(n=>Number.isFinite(n)&&n>0).sort((a,b)=>a-b);
  const format = (n:number) => n.toLocaleString(locale);
  const range = total === undefined ? t.pageOf(format(current), format(count)) : total <= 0 ? t.emptyRange : t.range(format((current-1)*size+1), format(Math.min(current*size,total)), format(total));
  const arrow = (right:boolean) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={right?'m9 6 6 6-6 6':'m15 6-6 6 6 6'}/></svg>;
  return <><style href="biu-pagination-v1" precedence="default">{css}</style><nav aria-label={t.navigation} {...props} data-biu="pagination" ref={navigation}>
    <div data-biu="pagination-info">{!!pageSizes?.length && onPageSizeChange && <label data-biu="pagination-size"><span>{t.rowsPerPage}</span><span data-biu="pagination-select-wrap"><select value={size} disabled={disabled} onChange={event=>{const next=Number(event.target.value);onPageSizeChange(next);const nextPage=Math.floor((current-1)*size/next)+1;if(nextPage!==current)onPageChange(nextPage)}}>{options.map(n=><option key={n} value={n}>{n}</option>)}</select><svg data-biu="pagination-select-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m4.5 6.5 3.5 3.5 3.5-3.5"/></svg></span></label>}<span aria-live="polite" aria-atomic="true">{range}</span></div>
    <ul data-biu="pagination-pages"><li><button type="button" data-nav="prev" aria-label={t.previousPage} disabled={disabled||current===1||total===0} onClick={event=>{if(document.activeElement===event.currentTarget)navFocus.current='prev';onPageChange(current-1)}}>{arrow(false)}</button></li>{!compact && numbers.map((n,i)=><React.Fragment key={n}>{i>0 && n-numbers[i-1]>1 && <li data-biu="pagination-gap" aria-hidden="true">…</li>}<li><button type="button" aria-label={t.page(n)} aria-current={n===current?'page':undefined} disabled={disabled||total===0} onClick={()=>{if(n!==current)onPageChange(n)}}>{n===current && <span data-biu="pagination-indicator" aria-hidden="true"/>}<span data-biu="pagination-label">{n}</span></button></li></React.Fragment>)}<li><button type="button" data-nav="next" aria-label={t.nextPage} disabled={disabled||current===count||total===0} onClick={event=>{if(document.activeElement===event.currentTarget)navFocus.current='next';onPageChange(current+1)}}>{arrow(true)}</button></li></ul>
  </nav></>;
}
