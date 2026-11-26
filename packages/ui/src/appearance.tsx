'use client';
import { useEffect, useLayoutEffect, useRef } from 'react';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;
const appearanceStack: { token: object; dark: boolean }[] = [];
let rootInitialAppearance: string | null = null;

function syncRootAppearance() {
  const root = document.documentElement;
  if (!appearanceStack.length) {
    if (rootInitialAppearance === null) root.removeAttribute('data-appearance');
    else root.setAttribute('data-appearance', rootInitialAppearance);
    rootInitialAppearance = null;
    return;
  }
  const activeDark = appearanceStack[appearanceStack.length - 1].dark;
  if (activeDark) root.setAttribute('data-appearance', 'dark');
  else root.removeAttribute('data-appearance');
}

export function BiuAppearance({ dark = false }: { dark?: boolean }) {
  const token = useRef<object | null>(null);
  if (!token.current) token.current = {};
  useIsomorphicLayoutEffect(() => {
    const entry = appearanceStack.find(item => item.token === token.current);
    if (entry) {
      entry.dark = dark;
    } else {
      if (!appearanceStack.length) rootInitialAppearance = document.documentElement.getAttribute('data-appearance');
      appearanceStack.push({ token: token.current!, dark });
    }
    syncRootAppearance();
  }, [dark]);
  useIsomorphicLayoutEffect(() => () => {
    const index = appearanceStack.findIndex(item => item.token === token.current);
    if (index >= 0) appearanceStack.splice(index, 1);
    syncRootAppearance();
  }, []);
  return dark ? <style href="biu-dark-v1" precedence="biu-appearance">{css}</style> : null;
}

const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
@layer components.biu-appearance {
html[data-appearance="dark"]{color-scheme:dark}
html[data-appearance="dark"] body{background:#111215;color:rgba(248,250,252,.92)}
html[data-appearance="dark"] [data-biu="input"]::-webkit-calendar-picker-indicator{filter:invert(1) opacity(.75)}
html[data-appearance="dark"] [data-biu="alert-cancel"]{background:#414141;color:#fff;box-shadow:0 0 0 1px #696969}
html[data-appearance="dark"] [data-biu="alert-cancel"]:hover:not(:disabled){background:#515151;color:#fff}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="alert-cancel"]{background:var(--biu-bg-secondary, linear-gradient(180deg,#27272b 0%,#1d1d21 100%));color:rgba(255,255,255,.93);box-shadow:var(--biu-shadow-control, inset 0 1px 0 rgba(255,255,255,.09),inset 0 -1px 0 rgba(0,0,0,.45),0 0 0 .5px rgba(255,255,255,.14),0 2px 5px rgba(0,0,0,.42))}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="alert-cancel"]:hover:not(:disabled){background:var(--biu-bg-secondary-hover, linear-gradient(180deg,#2f2f34 0%,#232328 100%));color:rgba(255,255,255,.95)}
html[data-appearance="dark"] [data-biu="alert-confirm"]:not([data-danger]){background:#eee;color:#171717}
html[data-appearance="dark"] [data-biu="alert-error"]{color:#ffb4aa}

html[data-appearance="dark"] [data-biu="filter-menu"]{background:#1c1c1e;color:rgba(255,255,255,.9);box-shadow:0 0 0 .5px rgba(255,255,255,.1),0 1px 2px rgba(0,0,0,.4)}
html[data-appearance="dark"] :is([data-biu="filter-chip"],[data-biu="filter-more"]){background:#505050;color:#fff}
html[data-appearance="dark"] [data-biu="filter-highlight"]{background:var(--biu-color-hover, rgba(255,255,255,.07))}
html[data-appearance="dark"] :is([data-biu="filter-hints"],[data-biu="filter-count"],[data-biu="filter-group"] small,[data-biu="filter-clear"]){color:#bbb}

html[data-appearance="dark"]:not([data-biu-theme="comic"]) :is([data-biu="filter-chip"],[data-biu="filter-more"]){background:rgba(255,255,255,.08);color:rgba(255,255,255,.9)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="filter-highlight"]{background:var(--biu-color-hover, rgba(255,255,255,.07))}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="filter-clear"]{color:rgba(255,255,255,.62)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) :is([data-biu="filter-hints"],[data-biu="filter-count"],[data-biu="filter-group"] small){color:rgba(255,255,255,.62)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="filter-hints"]{border-color:rgba(255,255,255,.08)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="filter-menu"] button:focus-visible,html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="filter-option"]:focus-visible{outline-color:rgba(77,141,255,.8)}
}
@layer components.biu-theme {
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="button"][data-biu-icon-button][aria-pressed="true"]{background:#666;color:#fff}
}
@layer components.biu-appearance {

html[data-appearance="dark"] [data-biu="dropdown-popup"]{background:#1b1b1e;color:rgba(255,255,255,.9);box-shadow:0 0 0 .5px rgba(255,255,255,.14),0 12px 32px -8px rgba(0,0,0,.6)}
html[data-appearance="dark"] [data-biu="dropdown-highlight"]{background:#515151}
html[data-appearance="dark"] [data-biu="dropdown-item"][data-danger]{color:#ffaaa0}
html[data-appearance="dark"] [data-biu="dropdown-highlight"][data-danger]{background:#68332f}
html[data-appearance="dark"] :is([data-biu="dropdown-shortcut"],[data-biu="dropdown-title"],[data-biu="dropdown-label"] small){color:#b3b3b3}
html[data-appearance="dark"] [data-biu="dropdown-separator"]{background:#ffffff20}

html[data-appearance="dark"] [data-biu="badge"]{background:#454545;color:#eee}
html[data-appearance="dark"] [data-biu="badge"][data-tone="info"]{background:#153d58;color:#9bd7ff}
html[data-appearance="dark"] [data-biu="badge"][data-tone="success"]{background:#164632;color:#9ce7ba}
html[data-appearance="dark"] [data-biu="badge"][data-tone="warning"]{background:#503719;color:#ffd293}
html[data-appearance="dark"] [data-biu="badge"][data-tone="danger"]{background:#502723;color:#ffb2a3}
html[data-appearance="dark"] [data-biu="badge"][data-tone="purple"]{background:#472a59;color:#e0bbff}

html[data-appearance="dark"] [data-biu="card"]{background:#1b1b1e;color:rgba(255,255,255,.9);box-shadow:0 0 0 .5px rgba(255,255,255,.1),0 1px 2px rgba(0,0,0,.4)}
@media(hover:hover){html[data-appearance="dark"] [data-biu="card"][data-interactive]:hover:not([data-selected]){box-shadow:0 0 0 .5px rgba(255,255,255,.16),0 2px 6px rgba(0,0,0,.4)}}
html[data-appearance="dark"] [data-biu="card"][data-selected]{background:color-mix(in srgb,rgba(255,255,255,.9) 6%,#1b1b1e);box-shadow:0 0 0 .5px rgba(255,255,255,.2),0 1px 2px rgba(0,0,0,.4)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="card-title"]{color:#fff}
html[data-appearance="dark"] :is([data-biu="card-description"],[data-biu="card-footer"]){color:rgba(255,255,255,.62)}

html[data-appearance="dark"] :is([data-biu="text-field"],[data-biu="text-area"],[data-biu="tag-input"],[data-biu="select"],[data-biu="checkbox"],[data-biu="switch"],[data-biu="tabs"]){color:#eee}
html[data-appearance="dark"] :is([data-biu="input"],[data-biu="text-field-box"],[data-biu="text-area-box"],[data-biu="tag-input-box"],[data-biu="select-trigger"],[data-biu="checkbox-box"],[data-biu="switch-track"]){background:#303030;color:#f2f2f2;border-color:#696969;box-shadow:0 0 0 1px #696969}
html[data-appearance="dark"] [data-biu="text-field-box"] [data-biu="input"]{background:transparent;box-shadow:none;color:#f2f2f2}
html[data-appearance="dark"] :is([data-biu="text-area-input"],[data-biu="tag-input-field"]){background:transparent;color:#f2f2f2}
html[data-appearance="dark"] :is([data-biu="input"],[data-biu="tag-input-field"],textarea)::placeholder{color:#a6a6a6}
html[data-appearance="dark"] [data-biu="select-value"][data-placeholder]{color:#a6a6a6}
html[data-appearance="dark"] :is([data-biu="select-popup"],[data-biu="tag-input-popup"],[data-biu="popover-popup"],[data-biu="dialog-popup"]){background:#303030;color:#f2f2f2;box-shadow:0 0 0 1px #696969,0 12px 30px #0007}
html[data-appearance="dark"] [data-biu="select-icon"]{color:#d9d9d9}
html[data-appearance="dark"] :is([data-biu="tag-input-highlight"],[data-biu="select-highlight"]){background:#515151}
html[data-appearance="dark"] :is([data-biu="tag-input-chip"],[data-biu="tag-input-overflow"],[data-biu="tabs-list"],[data-biu="dialog-header-icon"]){background:#484848;color:#f2f2f2}
html[data-appearance="dark"] :is([data-biu="tag-input-group"],[data-biu="tag-input-option-hint"],[data-biu="tag-input-menu-footer"],[data-biu="checkbox-description"],[data-biu="switch-description"],[data-biu="select-description"],[data-biu="select-message"]:not([data-invalid]),[data-biu="dialog-description"],[data-biu="text-field-message"],[data-biu="text-area-message"]){color:#b3b3b3}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="select-item"][data-highlighted]:not([data-disabled]) [data-biu="select-description"]{color:#d9d9d9}
html[data-appearance="dark"] :is([data-biu="button"][data-variant="secondary"],[data-biu="button"][data-variant="ghost"]){background:#414141;color:#f3f3f3;box-shadow:0 0 0 1px #696969}
html[data-appearance="dark"] [data-biu="button"][data-variant="primary"]{background:#eeeeee;color:#181818}
html[data-appearance="dark"] [data-biu="button"][data-variant="primary"]:hover:not(:disabled){background:#d8d8d8;color:#181818}
html[data-appearance="dark"] [data-biu="button"][data-variant="secondary"]:hover:not(:disabled),html[data-appearance="dark"] [data-biu="button"][data-variant="ghost"]:hover:not(:disabled){background:#515151;color:#f3f3f3}
html[data-appearance="dark"] [data-biu="button"][data-variant="destructive"]{background:#643a38;color:#ffbdb5}
html[data-appearance="dark"] [data-biu="switch-input"]:checked+[data-biu="switch-track"]{background:#d5d5d5}
html[data-appearance="dark"] [data-biu="switch-input"]:checked+[data-biu="switch-track"] [data-biu="switch-thumb"]{background:#303030}
html[data-appearance="dark"] [data-biu="tabs-indicator"]{background:#696969}
html[data-appearance="dark"] [data-biu="tabs"][data-variant="tray"] [data-biu="tabs-indicator"]{background:#696969;box-shadow:none}
html[data-appearance="dark"] [data-biu="tabs"][data-variant="tray"][data-scroll-buttons] [data-biu="tabs-scroll-wrap"]{background:#303030}
html[data-appearance="dark"] [data-biu="tabs"][data-variant="underline"] [data-biu="tabs-list"]{background:transparent}
html[data-appearance="dark"] [data-biu="tabs"][data-variant="underline"] [data-biu="tabs-indicator"]{background:#eee}
html[data-appearance="dark"] [data-biu="tabs-icon"]{color:inherit}
html[data-appearance="dark"] [data-biu="tabs-tab"][data-active] [data-biu="tabs-icon"]{color:inherit}
html[data-appearance="dark"] [data-biu="tabs-count"]{background:#555;color:#eee}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="badge"]{background:rgba(255,255,255,.08);color:rgba(255,255,255,.62)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="badge"][data-tone="info"]{background:rgba(0,119,255,.22745);color:#70b8ff}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="badge"][data-tone="success"]{background:rgba(0,240,74,.12157);color:#5fc88a}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="badge"][data-tone="warning"]{background:rgba(251,106,0,.1451);color:#ffb35c}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="badge"][data-tone="danger"]{background:rgba(255,53,35,.16863);color:#ff8a7a}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="badge"][data-tone="purple"]{background:rgba(185,138,240,.16);color:#c9a2f5}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="badge"][data-tone="neutral"] [data-biu="badge-dot"]{background:rgba(255,255,255,.34)}
html[data-appearance="dark"] [data-biu="tabs-badge"]{background:#244260;color:#a9d2ff}
@media(hover:hover){html[data-appearance="dark"] [data-biu="tabs"][data-variant="underline"] [data-biu="tabs-tab"]:not([data-active]):not([aria-disabled="true"]):hover{color:#fff}}
html[data-appearance="dark"] [data-biu="tabs-scroll-left"]{background:linear-gradient(90deg,#303030 45%,transparent);color:#eee}
html[data-appearance="dark"] [data-biu="tabs-scroll-right"]{background:linear-gradient(270deg,#303030 45%,transparent);color:#eee}
html[data-appearance="dark"] :is([data-biu="tabs-tab"][data-active],[data-biu="tag-input-toggle"],[data-biu="text-field-action"],[data-biu="dialog-close"]){color:#f2f2f2}
html[data-appearance="dark"] [data-biu="tooltip-popup"]{background:rgba(250,250,250,.94);color:#111113;box-shadow:0 4px 12px -4px rgba(0,0,0,.6)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="tooltip-shortcut"]{color:rgba(0,0,0,.5)}
html[data-appearance="dark"] [data-biu="tooltip-arrow"] svg{fill:#f2f2f2;stroke:#f2f2f2}
html[data-appearance="dark"] :is([data-biu="text-field-affix"],[data-biu="text-field-count"],[data-biu="text-field-optional"],[data-biu="text-area-count"],[data-biu="text-area-optional"],[data-biu="tag-input-optional"]){color:#b3b3b3}
html[data-appearance="dark"] [data-biu="text-field-action"]{color:#adadad}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="tag-input"][data-combobox] [data-biu="tag-input-box"]{background:#1c1c1e}

html[data-appearance="dark"] [data-biu="combobox-avatar"]{--biu-combobox-avatar-background:#eeeeee;--biu-combobox-avatar-color:#222}
html[data-appearance="dark"] [data-biu="tag-input-remove"]{color:#d1d1d1}
html[data-appearance="dark"] :is([data-biu="tag-input-message"],[data-biu="tag-input-count"],[data-biu="tag-input-empty"]){color:#b3b3b3}
html[data-appearance="dark"] [data-biu="tag-input"][data-invalid] [data-biu="tag-input-message"]{color:#ffaaa0}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="tag-input"][data-invalid] [data-biu="tag-input-message"]{color:#ffaaa0}
html[data-appearance="dark"] [data-biu="tag-input-avatar"]{background:#666;color:#fff}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="select-trigger"]:not(:disabled):not([aria-invalid="true"]){background:#1c1c1e;color:rgba(255,255,255,.9);box-shadow:0 0 0 .5px rgba(255,255,255,.14),0 1px 2px rgba(0,0,0,.4)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="select-trigger"]:disabled{background:rgba(255,255,255,.05);color:rgba(255,255,255,.42);box-shadow:0 0 0 .5px rgba(255,255,255,.1)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="select-trigger"]:hover:not([aria-invalid="true"]){box-shadow:0 0 0 .5px rgba(255,255,255,.2),0 1px 2px rgba(0,0,0,.4)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="select-trigger"][data-popup-open]:not([aria-invalid="true"]){box-shadow:0 0 0 1px rgba(255,255,255,.3),0 1px 2px rgba(0,0,0,.4)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="select-popup"]{background:#1f1f22;color:rgba(255,255,255,.9);box-shadow:0 0 0 .5px rgba(255,255,255,.12),0 12px 32px -8px rgba(0,0,0,.6)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="input"]:not([data-biu="text-field-box"] [data-biu="input"]):not(:disabled),html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="text-field"]:not([data-disabled]):not([data-readonly]) [data-biu="text-field-box"]{background:#1c1c1e;color:rgba(255,255,255,.9);box-shadow:0 0 0 .5px rgba(255,255,255,.14),0 1px 2px rgba(0,0,0,.4)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="input"]:not([data-biu="text-field-box"] [data-biu="input"]):hover:not(:disabled):not([aria-invalid="true"]),html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="text-field"]:not([data-disabled]):not([data-readonly]):not([data-invalid]) [data-biu="text-field-box"]:hover{box-shadow:0 0 0 .5px rgba(255,255,255,.2),0 1px 2px rgba(0,0,0,.4)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="input"]:not([data-biu="text-field-box"] [data-biu="input"]):focus:not(:disabled):not([aria-invalid="true"]),html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="text-field"]:not([data-invalid]):not([data-readonly]):not([data-disabled]) [data-biu="text-field-box"]:focus-within{box-shadow:0 0 0 1px rgba(255,255,255,.3),0 1px 2px rgba(0,0,0,.4)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="input"]:not([data-biu="text-field-box"] [data-biu="input"])[aria-invalid="true"],html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="text-field"][data-invalid]:not([data-disabled]):not([data-readonly]) [data-biu="text-field-box"]{box-shadow:0 0 0 1px rgba(255,107,95,.5),0 1px 2px rgba(0,0,0,.05)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="input"]:not([data-biu="text-field-box"] [data-biu="input"])[aria-invalid="true"]:focus,html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="text-field"][data-invalid]:not([data-disabled]):not([data-readonly]) [data-biu="text-field-box"]:focus-within{box-shadow:0 0 0 1px rgba(255,99,105,.75),0 0 0 3px rgba(255,99,105,.24),0 1px 2px rgba(0,0,0,.05)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="text-area"]:not([data-disabled]):not([data-readonly]) [data-biu="text-area-box"]{background:#1c1c1e;color:rgba(255,255,255,.9);box-shadow:0 0 0 .5px rgba(255,255,255,.14),0 1px 2px rgba(0,0,0,.4)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="text-area"]:not([data-disabled]):not([data-readonly]):not([data-invalid]) [data-biu="text-area-box"]:hover{box-shadow:0 0 0 .5px rgba(255,255,255,.2),0 1px 2px rgba(0,0,0,.4)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="text-area"]:not([data-disabled]):not([data-readonly]):not([data-invalid]) [data-biu="text-area-box"]:focus-within{box-shadow:0 0 0 1px rgba(255,255,255,.3),0 1px 2px rgba(0,0,0,.4)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="text-area"][data-invalid]:not([data-disabled]):not([data-readonly]) [data-biu="text-area-box"]{box-shadow:0 0 0 1px rgba(255,107,95,.5),0 1px 2px rgba(0,0,0,.05)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="text-area"][data-invalid]:not([data-disabled]):not([data-readonly]) [data-biu="text-area-box"]:focus-within{box-shadow:0 0 0 1px rgba(255,99,105,.75),0 0 0 3px rgba(255,99,105,.24),0 1px 2px rgba(0,0,0,.05)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="tag-input"]:not([data-disabled]) [data-biu="tag-input-box"]{background:#1c1c1e;color:rgba(255,255,255,.9);box-shadow:0 0 0 .5px rgba(255,255,255,.14),0 1px 2px rgba(0,0,0,.4)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="tag-input"]:not([data-combobox]):not([data-disabled]):not([data-invalid]) [data-biu="tag-input-box"]:hover{box-shadow:0 0 0 .5px rgba(255,255,255,.2),0 1px 2px rgba(0,0,0,.4)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="tag-input"]:not([data-combobox]):not([data-disabled]):not([data-invalid]) [data-biu="tag-input-box"]:focus-within{box-shadow:0 0 0 1px rgba(255,255,255,.3),0 1px 2px rgba(0,0,0,.4)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="tag-input"][data-combobox]:not([data-disabled]):not([data-invalid]) [data-biu="tag-input-box"]{box-shadow:0 0 0 .5px rgba(255,255,255,.1),0 1px 2px rgba(0,0,0,.4)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="tag-input"][data-combobox]:not([data-disabled]):not([data-invalid]) [data-biu="tag-input-box"]:is(:hover,:focus-within){box-shadow:0 0 0 .5px rgba(255,255,255,.16),0 1px 2px rgba(0,0,0,.4)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="tag-input"][data-invalid] [data-biu="tag-input-box"]{box-shadow:0 0 0 1px rgba(255,107,95,.5),0 1px 2px rgba(0,0,0,.05)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="checkbox-box"]{background:#1c1c1e;color:#161618;box-shadow:inset 0 0 0 1px rgba(255,255,255,.22),0 1px 1px rgba(0,0,0,.04)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="checkbox-row"]:hover [data-biu="checkbox-input"]:where(:not(:checked):not(:indeterminate):not(:disabled))+[data-biu="checkbox-box"]{box-shadow:inset 0 0 0 1px rgba(255,255,255,.36),0 1px 1px rgba(0,0,0,.04)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="checkbox-input"]:is(:checked,:indeterminate)+[data-biu="checkbox-box"]{background:rgba(255,255,255,.9);box-shadow:none}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="checkbox"][data-invalid] [data-biu="checkbox-input"]:not(:checked)+[data-biu="checkbox-box"]{box-shadow:inset 0 0 0 1px #ff8a7a}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="checkbox"][data-variant="card"] [data-biu="checkbox-row"]{background:#1c1c1e;box-shadow:0 0 0 .5px rgba(255,255,255,.14),0 1px 2px rgba(0,0,0,.4)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="checkbox"][data-variant="card"] [data-biu="checkbox-row"]:has([data-biu="checkbox-input"]:checked){background:rgba(255,255,255,.045);box-shadow:0 0 0 .5px rgba(255,255,255,.18),0 1px 2px rgba(0,0,0,.4)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="checkbox"][data-variant="card"]:not([data-disabled]) [data-biu="checkbox-row"]:hover{box-shadow:0 0 0 .5px rgba(255,255,255,.16),0 6px 14px -6px rgba(0,0,0,.45)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="switch-track"]{background:rgba(255,255,255,.16);box-shadow:none}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="switch-row"]:hover [data-biu="switch-input"]:not(:disabled):not(:checked)+[data-biu="switch-track"]{background:rgba(255,255,255,.22)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="switch-input"]:checked+[data-biu="switch-track"]{background:rgba(255,255,255,.9)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="switch-row"]:hover [data-biu="switch-input"]:checked:not(:disabled)+[data-biu="switch-track"]{background:rgba(255,255,255,.8)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="switch-input"]:checked+[data-biu="switch-track"] [data-biu="switch-thumb"]{background:#161618}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) :is([data-biu="checkbox-input"]:focus-visible+[data-biu="checkbox-box"],[data-biu="switch-input"]:focus-visible+[data-biu="switch-track"]){outline-color:rgba(77,141,255,.8)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="button"][data-variant="primary"]{background:var(--biu-bg-primary, linear-gradient(180deg,#ffffff 0%,#e4e4e7 100%));color:#141416;box-shadow:var(--biu-shadow-primary-rim, inset 0 1px 0 #ffffff,inset 0 -1.5px 0 rgba(0,0,0,.2),0 2px 6px rgba(0,0,0,.48))}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="button"][data-variant="primary"]:hover:not(:disabled){background:var(--biu-bg-primary-hover, linear-gradient(180deg,#ffffff 0%,#f0f0f3 100%));color:#141416;box-shadow:var(--biu-shadow-primary-hover, inset 0 1px 0 #ffffff,inset 0 -1.5px 0 rgba(0,0,0,.24),0 6px 16px -3px rgba(0,0,0,.58))}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="button"][data-variant="secondary"]{background:var(--biu-bg-secondary, linear-gradient(180deg,#27272b 0%,#1d1d21 100%));color:rgba(255,255,255,.93);box-shadow:var(--biu-shadow-control, inset 0 1px 0 rgba(255,255,255,.09),inset 0 -1px 0 rgba(0,0,0,.45),0 0 0 .5px rgba(255,255,255,.14),0 2px 5px rgba(0,0,0,.42))}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="button"][data-variant="secondary"]:hover:not(:disabled){background:var(--biu-bg-secondary-hover, linear-gradient(180deg,#2f2f34 0%,#232328 100%));color:rgba(255,255,255,.95);box-shadow:var(--biu-shadow-control-hover, inset 0 1px 0 rgba(255,255,255,.14),inset 0 -1px 0 rgba(0,0,0,.5),0 0 0 .5px rgba(255,255,255,.22),0 6px 14px -4px rgba(0,0,0,.54))}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="button"][data-variant="ghost"]{background:transparent;color:rgba(255,255,255,.62);box-shadow:none}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="button"][data-variant="ghost"]:hover:not(:disabled){background:rgba(255,255,255,.06);color:rgba(255,255,255,.9)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="button"][data-variant="destructive"]{background:rgba(255,107,95,.14);color:#ff8a7a}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="button"][data-variant="destructive"]:hover:not(:disabled){background:rgba(255,107,95,.2)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="button"]:focus-visible{outline-color:rgba(77,141,255,.8)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="button"][data-biu-icon-button]:not([data-variant="primary"]){color:var(--biu-color-supporting, rgba(255,255,255,.64))}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="button"][data-biu-icon-button][data-variant="secondary"]{background:var(--biu-bg-secondary, linear-gradient(180deg,#27272b 0%,#1d1d21 100%));box-shadow:var(--biu-shadow-control, inset 0 1px 0 rgba(255,255,255,.09),inset 0 -1px 0 rgba(0,0,0,.45),0 0 0 .5px rgba(255,255,255,.14),0 2px 5px rgba(0,0,0,.42))}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="button"][data-biu-icon-button][data-variant="secondary"]:hover:not(:disabled):not([aria-pressed="true"]){background:var(--biu-bg-secondary-hover, linear-gradient(180deg,#2f2f34 0%,#232328 100%));color:var(--biu-color-text, rgba(255,255,255,.93));box-shadow:var(--biu-shadow-control-hover, inset 0 1px 0 rgba(255,255,255,.14),inset 0 -1px 0 rgba(0,0,0,.5),0 0 0 .5px rgba(255,255,255,.22),0 6px 14px -4px rgba(0,0,0,.54))}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="button"][data-biu-icon-button][data-variant="ghost"]:hover:not(:disabled):not([aria-pressed="true"]){background:rgba(255,255,255,.06);color:rgba(255,255,255,.9)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="button"][data-biu-icon-button]:is([data-variant="ghost"],[data-variant="secondary"])[aria-pressed="true"]{background:rgba(255,255,255,.09);color:rgba(255,255,255,.9)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="button"][data-biu-icon-button][data-variant="secondary"][aria-pressed="true"]{box-shadow:inset 0 0 0 .5px rgba(255,255,255,.08)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="dialog-backdrop"]{background:rgba(0,0,0,.5)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="dialog-popup"]{background:#1b1b1e;color:rgba(255,255,255,.9);box-shadow:0 0 0 .5px rgba(255,255,255,.14),0 24px 48px -12px rgba(0,0,0,.6)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="dialog-title"]{color:#fff}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="dialog-description"]{color:rgba(255,255,255,.62)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="dialog-close"]{color:rgba(255,255,255,.62)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="dialog-close"]:hover{background:rgba(255,255,255,.06);color:rgba(255,255,255,.9)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="dialog-close"]:focus-visible{outline-color:rgba(77,141,255,.8)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="dropdown-highlight"]{background:rgba(255,255,255,.06)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="dropdown-highlight"][data-danger]{background:rgba(255,107,95,.14)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="dropdown-item"]{color:rgba(255,255,255,.62)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) :is([data-biu="dropdown-item"]:focus,[data-biu="dropdown-item"][aria-checked="true"],[data-biu="dropdown-item"][data-popup-open]){color:rgba(255,255,255,.9)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="dropdown-item"][data-danger]{color:#ff6b5f}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="dropdown-item"]:focus-visible{outline-color:rgba(77,141,255,.8)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="dropdown-separator"]{background:rgba(255,255,255,.08)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="tabs"]{color:rgba(255,255,255,.62)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="tabs-list"]{background:transparent;color:inherit}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="tabs-tab"][data-active]{color:rgba(255,255,255,.9)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="tabs-tab"]:focus-visible{outline-color:rgba(77,141,255,.8)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="tabs"][data-variant="buttons"] [data-biu="tabs-tab"]{box-shadow:inset 0 0 0 .5px rgba(255,255,255,.08)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="tabs"][data-variant="buttons"] [data-biu="tabs-indicator"]{background:rgba(255,255,255,.08)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="tabs"][data-variant="tray"] [data-biu="tabs-list"]{background:rgba(0,0,0,.32);box-shadow:inset 0 1px 2px rgba(0,0,0,.45),inset 0 0 0 .5px rgba(255,255,255,.07)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="tabs"][data-variant="tray"][data-scroll-buttons] [data-biu="tabs-scroll-wrap"]{background:rgba(0,0,0,.32);box-shadow:inset 0 1px 2px rgba(0,0,0,.45),inset 0 0 0 .5px rgba(255,255,255,.07)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="tabs"][data-variant="tray"][data-scroll-buttons] [data-biu="tabs-list"]{background:transparent;box-shadow:none}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="tabs"][data-variant="tray"] [data-biu="tabs-indicator"]{background:linear-gradient(180deg,#3a3a40 0%,#2a2a30 100%);box-shadow:inset 0 1px 0 rgba(255,255,255,.14),inset 0 -1px 0 rgba(0,0,0,.4),0 0 0 .5px rgba(255,255,255,.12),0 2px 5px rgba(0,0,0,.5)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="tabs-scroll-left"]{background:linear-gradient(90deg,#1a1a1d 50%,transparent);color:rgba(255,255,255,.85)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="tabs-scroll-right"]{background:linear-gradient(270deg,#1a1a1d 50%,transparent);color:rgba(255,255,255,.85)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="tabs"][data-variant="underline"] [data-biu="tabs-list"]{box-shadow:inset 0 -.5px rgba(255,255,255,.08)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="tabs"][data-variant="underline"] [data-biu="tabs-indicator"]{background:rgba(255,255,255,.9)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="tabs-count"]{background:rgba(255,255,255,.08);color:rgba(255,255,255,.62);box-shadow:none}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="tabs-badge"]{background:rgba(77,141,255,.14);color:#4fb0fe}
@media(hover:hover){html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="tabs-tab"]:not([data-active]):not([aria-disabled="true"]):hover{background:rgba(255,255,255,.04)}}
@media(hover:hover){html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="tabs"][data-variant="underline"] [data-biu="tabs-tab"]:not([data-active]):not([aria-disabled="true"]):hover{background:transparent;color:rgba(255,255,255,.78)}}
html[data-appearance="dark"] :is([data-biu="text-field-box"],[data-biu="text-area-box"],[data-biu="tag-input-box"]):focus-within{box-shadow:0 0 0 1px #bdbdbd}
html[data-appearance="dark"] [data-biu="text-field"][data-invalid] [data-biu="text-field-box"],html[data-appearance="dark"] [data-biu="tag-input"][data-invalid] [data-biu="tag-input-box"],html[data-appearance="dark"] [data-biu="select-trigger"][aria-invalid="true"]{box-shadow:0 0 0 1px #ffaaa0}
}
@layer components.biu-theme {
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="tag-input-avatar"]{background:#fff9df;color:#302a1a}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="tag-input"][data-disabled] [data-biu="tag-input-box"]{background:#303030}
html[data-appearance="dark"][data-biu-theme="comic"] :is([data-biu="text-field-box"],[data-biu="text-area-box"],[data-biu="tag-input-box"]):focus-within{box-shadow:4px 4px 0 #f5edc8}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="text-field"][data-invalid] [data-biu="text-field-box"],html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="tag-input"][data-invalid] [data-biu="tag-input-box"],html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="select-trigger"][aria-invalid="true"]{border-color:#ffaaa0;box-shadow:3px 3px 0 #ffaaa0}
html[data-appearance="dark"][data-biu-theme="comic"] :is([data-biu="text-field-box"],[data-biu="text-area-box"],[data-biu="tag-input-box"],[data-biu="select-trigger"],[data-biu="checkbox-box"],[data-biu="switch-track"],[data-biu="tag-input-popup"],[data-biu="select-popup"],[data-biu="popover-popup"],[data-biu="dialog-popup"]){background:#303030;color:#f2f2f2}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="text-field-box"] [data-biu="input"]{background:transparent;color:#f2f2f2;box-shadow:none}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="tag-input-option"][data-active],html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="select-item"][data-highlighted]:not([data-disabled]){color:#171717}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="select-item"][data-highlighted]:not([data-disabled]) [data-biu="select-option-icon"]{color:#171717}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="select-item"][data-highlighted]:not([data-disabled]) [data-biu="select-description"]{color:#574d28}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="tag-input-option"][data-active] [data-biu="tag-input-option-hint"]{color:#574d28}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="tag-input-chip"] [data-biu="tag-input-remove"]{color:#3a3322}
html[data-appearance="dark"][data-biu-theme="comic"] :is([data-biu="button"],[data-biu="text-field-box"],[data-biu="text-area-box"],[data-biu="tag-input-box"],[data-biu="select-trigger"],[data-biu="checkbox-box"],[data-biu="switch-track"],[data-biu="tag-input-popup"],[data-biu="select-popup"],[data-biu="popover-popup"],[data-biu="dialog-popup"]){border:2px solid #f5edc8;box-shadow:3px 3px 0 #f5edc8}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="button"][data-variant="primary"],html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="tag-input-highlight"]{background:#ffe05a;color:#171717}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="button"][data-variant="secondary"]{background:#303030;color:#f2f2f2}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="button"][data-variant="primary"]:hover:not(:disabled){background:#f0d34f;color:#171717}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="button"][data-variant="secondary"]:hover:not(:disabled),html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="button"][data-variant="ghost"]:hover:not(:disabled){background:#515151;color:#f3f3f3}
html[data-appearance="dark"][data-biu-theme="comic"] :is([data-biu="tag-input-chip"],[data-biu="tag-input-overflow"]){background:#ffe99a;color:#171717;border:1px solid #f5edc8;box-shadow:1px 1px 0 #f5edc8}
html[data-appearance="dark"][data-biu-theme="comic"] :is([data-biu="text-area"][data-invalid] [data-biu="text-area-message"],[data-biu="text-field"][data-invalid] [data-biu="text-field-message"],[data-biu="checkbox-error"],[data-biu="select-message"][data-invalid]){color:#ffaaa0}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="checkbox-input"]:is(:checked,:indeterminate)+[data-biu="checkbox-box"]{color:#171717}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="tabs-tab"] [data-biu="tabs-icon"]{color:inherit}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="tabs-count"]{color:#cccccc}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="input"]{background:#303030;color:#f2f2f2;border:2px solid #f5edc8;box-shadow:3px 3px 0 #f5edc8}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="input"]:disabled,html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="text-field"][data-disabled] [data-biu="text-field-box"]{background:#303030}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="text-field-box"] [data-biu="input"],html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="text-field-box"] [data-biu="input"]:focus,html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="text-field-box"] [data-biu="input"]:disabled{background:transparent;border:0;box-shadow:none;color:#f2f2f2}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="dialog-popup"][data-size="medium"] [data-biu="dialog-description"]{color:#b3b3b3}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="dialog-close"]{color:#f2f2f2}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="select-label"]{color:#ebebeb}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="tabs-scroll-wrap"],html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="tabs"][data-variant="tray"][data-scroll-buttons] [data-biu="tabs-scroll-wrap"]{background:#303030;border-color:#f5edc8;box-shadow:3px 3px 0 #f5edc8}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="tabs-tab"]{color:#e0e0e0}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="tabs-tab"][data-active]{color:#171717}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="tabs"][data-variant="tray"] [data-biu="tabs-indicator"]{background:#ffe05a}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="switch-input"]:checked+[data-biu="switch-track"]{background:#ffe05a}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="switch-input"]:not(:checked)+[data-biu="switch-track"] [data-biu="switch-thumb"]{background:#f5edc8}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="switch-row"]:hover [data-biu="switch-input"]:not(:disabled):not(:checked)+[data-biu="switch-track"]{background:#444}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="tabs"][data-variant="underline"] [data-biu="tabs-scroll-wrap"]{background:transparent;box-shadow:none;border-bottom-color:#cccccc}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="tabs"][data-variant="underline"] [data-biu="tabs-tab"][data-active]{color:#f5f5f5}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="tabs"][data-variant="underline"] [data-biu="tabs-indicator"]{background:#ffe05a}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="tabs-scroll-left"]{background:linear-gradient(90deg,#303030 45%,transparent);color:#eee}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="tabs-scroll-right"]{background:linear-gradient(270deg,#303030 45%,transparent);color:#eee}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="checkbox"][data-variant="card"] [data-biu="checkbox-row"]{background:#303030;border-color:#f5edc8;box-shadow:3px 3px 0 #f5edc8;color:#f2f2f2}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="checkbox"][data-variant="card"] [data-biu="checkbox-row"]:has([data-biu="checkbox-input"]:checked){background:#fff1ae;color:#171717}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="checkbox"][data-variant="card"] [data-biu="checkbox-row"]:has([data-biu="checkbox-input"]:checked) [data-biu="checkbox-description"]{color:#625835}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="text-area"][data-invalid] [data-biu="text-area-box"]{background:#402c2c;border-color:#ffaaa0;box-shadow:3px 3px 0 #ffaaa0}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="text-area"][data-disabled] [data-biu="text-area-box"]{background:#303030}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="toast"]{background:#303030;color:#f2f2f2;border-color:#f5edc8;box-shadow:4px 4px 0 #f5edc8}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="toast-title"]{color:#f2f2f2}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="toast-close"]{background:#303030;color:#f2f2f2;border:1px solid #f5edc8;box-shadow:2px 2px 0 #f5edc8}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="toast-action"]{color:#171717;background:#ffe05a}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="toast-timer"]{background:#d7c37b}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="command-menu"]{background:#303030;color:#f2f2f2;border-color:#f5edc8;box-shadow:4px 4px 0 #f5edc8}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="command-highlight"]{background:#ffe05a}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="command-item"][data-biu-active]{color:#171717}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="command-item"][data-biu-active] :is([data-biu="command-hint"],[data-biu="command-icon"],[data-biu="command-keys"]){color:#574d28}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="dropdown-highlight"]:not([data-danger]){background:#ffe05a}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="dropdown-item"]:is([data-highlighted],[data-popup-open]):not([data-danger]){color:#171717}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="dropdown-item"]:is([data-highlighted],[data-popup-open]):not([data-danger]) :is([data-biu="dropdown-shortcut"],small){color:#525252}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="data-table"]{--dt-bg:#303030;--dt-surface-subtle:#262626;--dt-border:#f5edc8;--dt-fg:#f2f2f2;--dt-muted:#c4c4c4;--dt-hover:rgba(255,224,90,.16);--dt-selected:rgba(255,224,90,.2);--dt-accent:#ffe05a;--dt-on-accent:#171717;border:2px solid #f5edc8;box-shadow:4px 4px 0 #f5edc8}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="dt-popover"]{background:#303030;color:#f2f2f2;border:2px solid #f5edc8;box-shadow:4px 4px 0 #f5edc8}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="dt-menu-highlight"]{background:#ffe05a}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="dt-menu-item"]:is(:hover,:focus-visible,:focus){color:#171717}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="dt-menu-item"]:is(:hover,:focus-visible,:focus) [data-biu="dt-menu-box"]{border-color:#171717}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="dt-menu-item"][data-checked] [data-biu="dt-menu-box"]{background:#171717;border-color:#171717;color:#ffe05a}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="avatar-frame"]{border:2px solid #f5edc8}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="drawer-popup"]{--dw-bg:#303030;--dw-fg:#f2f2f2;--dw-muted:#c4c4c4;--dw-border:#f5edc8;--dw-hover:rgba(255,224,90,.16);border-color:#f5edc8}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="cm-popup"]{--cm-bg:#303030;--cm-fg:#f2f2f2;--cm-muted:#c4c4c4;--cm-hover:#ffe05a;border:2px solid #f5edc8;box-shadow:4px 4px 0 #f5edc8}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="cm-item"]:is(:hover,[data-highlighted],:focus-visible):not([data-danger]){color:#171717}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="cm-item"]:is(:hover,[data-highlighted],:focus-visible):not([data-danger]) :is([data-biu="cm-shortcut"],small){color:#525252}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="sidebar"]{--sb-bg:#262626;--sb-surface:#ffe05a;--sb-border:#f5edc8;--sb-fg:#f2f2f2;--sb-muted:#d0c8a8;--sb-hover:rgba(255,224,90,.16)}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="sidebar-primary-rail"]{background:#202020}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="sidebar-primary-btn"][data-active]{background:#ffe05a;color:#171717;box-shadow:2px 2px 0 #f5edc8}
html[data-appearance="dark"][data-biu-theme="comic"] :is([data-biu="sidebar-search-field"],[data-biu="sidebar-search-trigger"]){background:#303030;border-color:#f5edc8;color:#f2f2f2}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="sidebar-promo-card"]{background:#303030;border:2px solid #f5edc8;box-shadow:2px 2px 0 #f5edc8}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="sidebar-logo"]{background:#ffe05a;color:#171717;border:1.5px solid #f5edc8}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="sidebar-rail-submenu"]{--sb-surface:#303030;--sb-fg:#f2f2f2;--sb-muted:#d0c8a8;--sb-hover:#ffe05a;background:#303030;color:#f2f2f2;border:2px solid #f5edc8;border-radius:6px;box-shadow:4px 4px 0 #f5edc8}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="sidebar-rail-submenu"] [data-biu="sidebar-sub-item"]:is([data-active],:hover:not([data-disabled])){color:#171717}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="sidebar-rail-submenu"] [data-biu="sidebar-sub-item"]:is([data-active],:hover:not([data-disabled])) [data-biu="sidebar-badge"]{color:#171717;background:rgba(23,23,23,.14)}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="sidebar-item"][data-active],html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="sidebar-sub-item"][data-active]{color:#171717}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="sidebar-active-pill"]{background:#ffe05a;box-shadow:2px 2px 0 #f5edc8}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="breadcrumb-popover"]{background:#303030;color:#f2f2f2;border:2px solid #f5edc8;box-shadow:4px 4px 0 #f5edc8}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="resizable-group"]{--rsz-line:#f5edc8;--rsz-line-active:#ffe05a;--rsz-grip:#ffe05a;--rsz-grip-edge:#f5edc8;--rsz-grip-dot:#171717;--rsz-focus:#ffe05a}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="separator"]{--sep-line:#f5edc8;--sep-line-subtle:rgba(245,237,200,.45);--sep-text:#f5edc8}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="otp-root"]{--otp-bg:#2a2a2a;--otp-border:#f5edc8;--otp-ink:#ffe05a;--otp-muted:#d0c8a8;--otp-halo:0 0 0 3px rgba(255,224,90,.28)}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="hover-card"]{--hc-bg:#303030;--hc-ink:#f2f2f2;border:2px solid #f5edc8;box-shadow:4px 4px 0 #f5edc8}
html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="stepper"]{--stp-surface:#2a2a2a;--stp-tray:#1e1e1e;--stp-border:#f5edc8;--stp-border-strong:#f5edc8;--stp-ink:#f2f2f2;--stp-muted:#d0c8a8;--stp-accent:#ffe05a}
}
@layer components.biu-appearance {
/* Contrast fixes for dark surfaces and component states. */
html[data-appearance="dark"] [data-biu="text-field-action"] svg path[stroke="white"]{stroke:#303030}
html[data-appearance="dark"] :is([data-biu="select-label"],[data-biu="text-area-expand"],[data-biu="select-option-icon"]){color:#dadada}
html[data-appearance="dark"] [data-biu="text-area-expand"]:hover:not(:disabled){background:rgba(255,255,255,.07);color:rgba(255,255,255,.9)}
html[data-appearance="dark"] [data-biu="text-area"][data-invalid] [data-biu="text-area-box"]{background:#402c2c;box-shadow:0 0 0 1px #e9847b}
html[data-appearance="dark"] :is([data-biu="text-area"][data-invalid] [data-biu="text-area-message"],[data-biu="text-field"][data-invalid] [data-biu="text-field-message"],[data-biu="checkbox-error"],[data-biu="select-message"][data-invalid]){color:#ffaaa0}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="popover-popup"]{background:#1b1b1e;color:rgba(255,255,255,.9);box-shadow:0 0 0 .5px rgba(255,255,255,.14),0 12px 32px -8px rgba(0,0,0,.6)}
html[data-appearance="dark"] [data-biu="popover-description"]{color:#b3b3b3}
html[data-appearance="dark"] [data-biu="toast"]{background:#303030;color:#f2f2f2;box-shadow:0 0 0 1px #696969,0 10px 24px -10px #000}
html[data-appearance="dark"] :is([data-biu="toast-description"],[data-biu="toast-close"],[data-biu="toast-icon"]){color:#b3b3b3}
html[data-appearance="dark"] [data-biu="toast"][data-kind="success"] [data-biu="toast-icon"]{color:#83d9a0}
html[data-appearance="dark"] [data-biu="toast"][data-kind="error"] [data-biu="toast-icon"]{color:#ffaaa0}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="toast"]{background:#1c1c1e;color:rgba(255,255,255,.62);box-shadow:0 0 0 .5px rgba(255,255,255,.1),0 1px 2px rgba(0,0,0,.4),0 12px 28px -10px rgba(0,0,0,.6)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="toast-title"]{color:#fff}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="toast-description"]{color:rgba(255,255,255,.62)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) :is([data-biu="toast-close"],[data-biu="toast-icon"]){color:rgba(255,255,255,.46)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="toast"][data-kind="success"] [data-biu="toast-icon"]{color:#5fc88a}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="toast"][data-kind="error"] [data-biu="toast-icon"]{color:#ff6b5f}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="toast-action"]{background:rgba(255,255,255,.06);color:#fff;box-shadow:0 0 0 .5px rgba(255,255,255,.1),0 1px 2px rgba(0,0,0,.4)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="toast-close"]{background:#2a2a2d;box-shadow:0 0 0 .5px rgba(255,255,255,.1),0 1px 2px rgba(0,0,0,.4)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) :is([data-biu="toast-action"],[data-biu="toast-close"]):focus-visible{outline-color:rgba(77,141,255,.8)}
html[data-appearance="dark"] [data-biu="toast-timer"]{background:rgba(255,255,255,.14)}
html[data-appearance="dark"] [data-biu="command-menu"]{background:#303030;color:#f2f2f2;box-shadow:0 0 0 1px #696969,0 12px 28px -10px #000}
html[data-appearance="dark"] [data-biu="command-search"] input{color:#f2f2f2}
html[data-appearance="dark"] :is([data-biu="command-search"],[data-biu="command-footer"]){border-color:#555}
html[data-appearance="dark"] :is([data-biu="command-group-label"],[data-biu="command-hint"],[data-biu="command-keys"],[data-biu="command-footer"],[data-biu="command-icon"],[data-biu="command-empty"]){color:#b3b3b3}
html[data-appearance="dark"] [data-biu="command-menu"] kbd{border-color:#696969}
html[data-appearance="dark"] [data-biu="command-highlight"]{background:#515151}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="command-menu"]{background:#1c1c1e;color:rgba(255,255,255,.9);box-shadow:0 0 0 .5px rgba(255,255,255,.1),0 1px 2px rgba(0,0,0,.4)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) :is([data-biu="command-search"],[data-biu="command-footer"]){border-color:rgba(255,255,255,.08)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="command-highlight"]{background:rgba(255,255,255,.08)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) :is([data-biu="command-group-label"],[data-biu="command-hint"],[data-biu="command-keys"],[data-biu="command-footer"],[data-biu="command-icon"],[data-biu="command-empty"]){color:rgba(255,255,255,.65)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="command-menu"] kbd{border-color:rgba(255,255,255,.12)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="data-table"]{--dt-bg:#1c1c1e;--dt-surface-subtle:rgba(255,255,255,.03);--dt-border:rgba(255,255,255,.08);--dt-ring:0 0 0 .5px rgba(255,255,255,.1),0 1px 2px rgba(0,0,0,.4);--dt-fg:rgba(255,255,255,.9);--dt-muted:rgba(255,255,255,.56);--dt-hover:rgba(255,255,255,.06);--dt-selected:rgba(255,255,255,.055);--dt-accent:rgba(255,255,255,.92);--dt-on-accent:#161618;--dt-focus:rgba(77,141,255,.8)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="dt-search-input"]{box-shadow:inset 0 0 0 .5px rgba(255,255,255,.12)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="dt-search-input"]:focus{box-shadow:inset 0 0 0 1px rgba(255,255,255,.24),0 0 0 3px rgba(77,141,255,.22)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="dt-tool-btn"]{background:#232326;box-shadow:0 0 0 .5px rgba(255,255,255,.12),0 1px 2px rgba(0,0,0,.35)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="dt-tool-btn"][data-active]{box-shadow:0 0 0 1px rgba(255,255,255,.28),0 1px 2px rgba(0,0,0,.4)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="dt-pill-count"]{background:rgba(255,255,255,.12)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="dt-checkbox-box"]{border-color:rgba(255,255,255,.26)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="dt-checkbox"]:hover [data-biu="dt-checkbox-box"]{border-color:rgba(255,255,255,.48)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="dt-popover"]{background:#1b1b1e;color:rgba(255,255,255,.9);box-shadow:0 0 0 .5px rgba(255,255,255,.14),0 12px 32px -8px rgba(0,0,0,.6)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="dt-menu-highlight"]{background:rgba(255,255,255,.07)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="dt-menu-box"]{border-color:rgba(255,255,255,.28);color:#161618}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="dt-menu-item"][data-checked] [data-biu="dt-menu-box"]{background:rgba(255,255,255,.92);border-color:rgba(255,255,255,.92)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="dt-menu-footer"]{border-color:rgba(255,255,255,.08)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="avatar"]{--av-ring-bg:#1c1c1e}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="avatar"][data-overflow] [data-biu="avatar-frame"]{background:rgba(255,255,255,.1);color:rgba(255,255,255,.78)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="avatar-frame"]{box-shadow:inset 0 0 0 .5px rgba(255,255,255,.14)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="breadcrumb"]{--bc-fg:rgba(255,255,255,.92);--bc-muted:rgba(255,255,255,.56);--bc-hover:rgba(255,255,255,.07);--bc-surface:#252529;--bc-focus:rgba(77,141,255,.8)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="breadcrumb"][data-variant="bar"]{background:rgba(255,255,255,.04);box-shadow:inset 0 0 0 .5px rgba(255,255,255,.1)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="breadcrumb-popover"]{background:#1b1b1e;color:rgba(255,255,255,.9);box-shadow:0 0 0 .5px rgba(255,255,255,.14),0 12px 32px -8px rgba(0,0,0,.6)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="breadcrumb-menu-hl"]{background:rgba(255,255,255,.08)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="drawer-handle"]{background:rgba(255,255,255,.22)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="sidebar-active-pill"]{box-shadow:0 0 0 .5px rgba(255,255,255,.12),0 1px 2px rgba(0,0,0,.4)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="sidebar"][data-variant="floating"]{background:#1c1c1e;box-shadow:0 0 0 .5px rgba(255,255,255,.12),0 6px 20px -4px rgba(0,0,0,.5)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="sidebar"][data-variant="floating"] [data-biu="sidebar-active-pill"]{background:rgba(255,255,255,.08)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="drawer-popup"]{--dw-bg:#1c1c1e;--dw-fg:rgba(255,255,255,.92);--dw-muted:rgba(255,255,255,.58);--dw-border:rgba(255,255,255,.09);--dw-hover:rgba(255,255,255,.08);box-shadow:0 0 0 .5px rgba(255,255,255,.12),0 24px 60px -12px rgba(0,0,0,.7)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="drawer-icon"]{background:rgba(255,255,255,.08)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="cm-popup"]{--cm-bg:#1b1b1e;--cm-fg:rgba(255,255,255,.9);--cm-muted:rgba(255,255,255,.56);--cm-hover:rgba(255,255,255,.07);--cm-danger:#ff6b5f;--cm-danger-hover:rgba(255,107,95,.14);box-shadow:0 0 0 .5px rgba(255,255,255,.14),0 12px 32px -8px rgba(0,0,0,.6)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="cm-sep"]{background:rgba(255,255,255,.08)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) :is([data-biu="sidebar"],[data-biu="sidebar-rail-submenu"]){--sb-bg:#161618;--sb-surface:#242427;--sb-border:rgba(255,255,255,.08);--sb-fg:rgba(255,255,255,.92);--sb-muted:rgba(255,255,255,.58);--sb-hover:rgba(255,255,255,.08);--sb-focus:rgba(77,141,255,.8)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="sidebar-rail-submenu"]{--sb-surface:#1b1b1e;background:#1b1b1e;box-shadow:0 0 0 .5px rgba(255,255,255,.14),0 12px 32px -8px rgba(0,0,0,.6)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="sidebar-item"][data-active]{box-shadow:0 0 0 .5px rgba(255,255,255,.12),0 1px 2px rgba(0,0,0,.4)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="sidebar-badge"]{background:rgba(255,255,255,.1)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="sidebar-monogram"]{background:rgba(255,255,255,.1)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="sidebar-primary-rail"]{background:#121214}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="sidebar-primary-btn"][data-active]{box-shadow:0 0 0 .5px rgba(255,255,255,.14),0 1px 2px rgba(0,0,0,.4)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) :is([data-biu="sidebar-search-field"],[data-biu="sidebar-search-trigger"]){background:rgba(255,255,255,.04);border-color:rgba(255,255,255,.12)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="resizable-group"]{--rsz-line:rgba(255,255,255,.09);--rsz-line-active:rgba(255,255,255,.32);--rsz-grip:#232327;--rsz-grip-edge:rgba(255,255,255,.18);--rsz-grip-dot:rgba(255,255,255,.55);--rsz-focus:rgba(77,141,255,.8)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="separator"]{--sep-line:rgba(255,255,255,.09);--sep-line-subtle:rgba(255,255,255,.05);--sep-text:rgba(255,255,255,.48)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="otp-root"]{--otp-bg:#232327;--otp-border:rgba(255,255,255,.14);--otp-ink:rgba(255,255,255,.94);--otp-muted:rgba(255,255,255,.54);--otp-halo:0 0 0 4px rgba(255,255,255,.11);--otp-danger:#ff6b5f;--otp-danger-halo:0 0 0 4px rgba(255,107,95,.22);--otp-success-bg:rgba(0,240,74,.14);--otp-success-fg:#5fc88a}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="hover-card"]{--hc-bg:#1b1b1e;--hc-ink:rgba(255,255,255,.9);--hc-shadow:0 0 0 .5px rgba(255,255,255,.14),0 14px 34px -8px rgba(0,0,0,.65);--hc-focus:rgba(77,141,255,.8)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="stepper"]{--stp-surface:#1c1c1f;--stp-tray:#141416;--stp-border:rgba(255,255,255,.09);--stp-border-strong:rgba(255,255,255,.16);--stp-ink:rgba(255,255,255,.92);--stp-muted:rgba(255,255,255,.55);--stp-accent:#4d8dff;--stp-danger:#ff6b5f;--stp-success-bg:rgba(0,240,74,.14);--stp-success-fg:#5fc88a}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="stepper-ring"]{box-shadow:inset 0 0 0 1.5px var(--stp-ink),0 0 0 3px rgba(255,255,255,.09)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="skeleton"]{--skl-fill:rgba(255,255,255,.09);--skl-sheen:rgba(255,255,255,.07);--skl-fill-classic:#242428;--skl-sheen-classic:rgba(255,255,255,.06)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="empty-state"]{--est-bg:rgba(255,255,255,.03);--est-line:rgba(255,255,255,.085);--est-tile-bg:rgba(255,255,255,.065);--est-tile-ink:rgba(255,255,255,.68);--est-ink:rgba(255,255,255,.92);--est-muted:rgba(255,255,255,.54)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="empty-state"][data-variant="classic"]{--est-bg:rgba(255,255,255,.02);--est-line:rgba(255,255,255,.13);--est-tile-bg:#232327;--est-tile-border:rgba(255,255,255,.11);--est-tile-shadow:0 1px 2px rgba(0,0,0,.45)}
html[data-appearance="dark"]:not([data-biu-theme="comic"]) [data-biu="app-shell-flat"]{--asf-page:#101012;--asf-panel:#161619;--asf-work-tray:#121215;--asf-card:#1e1e22;--asf-surface:#1e1e22;--asf-line:rgba(255,255,255,.08);--asf-inset-line:rgba(255,255,255,.06);--asf-line-strong:rgba(255,255,255,.14);--asf-ink:rgba(255,255,255,.92);--asf-muted:rgba(255,255,255,.64);--asf-faint:rgba(255,255,255,.60);--asf-hover:rgba(255,255,255,.06);--asf-select:rgba(255,255,255,.09);--asf-tile-bg:rgba(255,255,255,.07);--asf-accent:#4d8dff;--asf-card-shadow:0 0 0 .5px rgba(255,255,255,.11),0 1px 3px rgba(0,0,0,.4);--asf-card-shadow-hover:0 0 0 1px rgba(255,255,255,.15),0 2px 8px rgba(0,0,0,.5);--asf-sheet-shadow:0 -.5px 0 rgba(255,255,255,.08),0 -1px 3px rgba(0,0,0,.35)}
}
`;

export { css as biuDarkAppearanceCss };
