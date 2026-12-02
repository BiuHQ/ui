'use client';
import { Popover } from '@base-ui/react/popover';
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Avatar } from './avatar';
import { DropdownMenu, type DropdownMenuItem } from './dropdown-menu';
import { ScrollArea } from './scroll-area';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export type SidebarItemStatus = 'online' | 'busy' | 'away' | 'offline';

export type SidebarSubItem = {
  /** Unique sub-item identifier. */
  id: string;
  /** Visible link or button label. */
  label: string;
  /** Optional anchor destination. */
  href?: string;
  /** Optional trailing counter or tag badge. */
  badge?: React.ReactNode;
  /** Disables interaction when `true`. */
  disabled?: boolean;
  /** Fired when this sub-item is selected. */
  onSelect?: () => void;
};

export type SidebarItem = {
  /** Unique navigation item identifier. */
  id: string;
  /** Visible navigation label. */
  label: string;
  /** Optional leading 16px icon. */
  icon?: React.ReactNode;
  /** Optional anchor destination (ignored when nested `children` are present). */
  href?: string;
  /** Optional trailing counter or status badge. */
  badge?: React.ReactNode;
  /** Optional trailing keyboard shortcut hint (e.g. `'G I'`). */
  shortcut?: string;
  /** Optional live presence dot (e.g. for agents or teammates). */
  status?: SidebarItemStatus;
  /** Optional custom project/category dot color (e.g. `'#3b82f6'`). */
  dotColor?: string;
  /** Optional trailing action slot revealed smoothly on row hover/focus. */
  action?: React.ReactNode;
  /** Disables interaction when `true`. */
  disabled?: boolean;
  /** Fired when this item is selected. */
  onSelect?: () => void;
  /** Optional nested sub-navigation links with smooth tree expand/collapse. */
  children?: SidebarSubItem[];
  /** Initial expanded state for nested children. */
  defaultOpen?: boolean;
};

export type SidebarGroup = {
  /** Unique group identifier. */
  id: string;
  /** Optional uppercase section heading. */
  label?: string;
  /** Optional compact counter displayed beside the group heading. */
  badge?: React.ReactNode;
  /** Optional trailing action button rendered in the group heading row (e.g. a `+` button). */
  action?: React.ReactNode;
  /** Enables collapsible section toggle when `true`. */
  collapsible?: boolean;
  /** Initial expanded state when `collapsible` is `true`. Defaults to `true`. */
  defaultOpen?: boolean;
  /** Navigation items belonging to this group. */
  items: SidebarItem[];
};

export type SidebarSearchConfig = {
  /** `'filter'` filters sidebar items inline (default); `'trigger'` renders a command-palette trigger button. */
  mode?: 'filter' | 'trigger';
  /** Input or trigger placeholder text. Defaults to `'Search…'`. */
  placeholder?: string;
  /** Optional keyboard hint keycap displayed in `'trigger'` mode (e.g. `'⌘K'`). */
  shortcut?: string;
  /** Controlled search query in `'filter'` mode. */
  value?: string;
  /** Fired when the inline filter query changes. */
  onValueChange?: (value: string) => void;
  /** Fired when clicking the search button in `'trigger'` mode. */
  onTrigger?: () => void;
  /** Accessible label for the search field or button. */
  label?: string;
};

export type SidebarRailItem = {
  /** Unique primary rail section identifier. */
  id: string;
  /** Short label rendered below the rail icon. */
  label: string;
  /** Primary rail icon. */
  icon: React.ReactNode;
  /** Optional numeric or short notification badge on the rail icon. */
  badge?: number | string;
  /** Fired when this rail section is clicked. */
  onSelect?: () => void;
};

export type SidebarRailConfig = {
  /** Optional workspace mark or avatar rendered at the top of the primary rail. */
  brand?: React.ReactNode;
  /** Vertical section switches rendered in the primary icon rail. */
  items: readonly SidebarRailItem[];
  /** Controlled active rail section id. */
  activeId?: string;
  /** Uncontrolled initial active rail section id. */
  defaultActiveId?: string;
  /** Fired when switching rail sections. */
  onSelect?: (id: string) => void;
  /** Optional footer slot pinned to the bottom of the primary rail. */
  footer?: React.ReactNode;
  /** Width of the primary rail in pixels. Defaults to `52`. */
  width?: number;
  /** Accessible label for the primary rail navigation landmark. */
  'aria-label'?: string;
};

export type SidebarWorkspaceOption = {
  /** Unique workspace identifier. */
  id: string;
  /** Display name shown in the header and switcher menu. */
  name: string;
  /** Optional plan or member count subtitle (e.g. `'Pro · 12 members'`). */
  plan?: string;
  /** Optional single-letter monogram override inside the workspace mark. */
  monogram?: string;
  /** Optional custom icon element rendered inside the workspace mark. */
  icon?: React.ReactNode;
};

export type SidebarWorkspaceConfig = {
  /** Active workspace display name. */
  name: string;
  /** Optional monogram letter override inside the brand mark. */
  monogram?: string;
  /** Optional custom logo element rendered inside the brand mark. */
  icon?: React.ReactNode;
  /** Optional workspace plan label. */
  plan?: string;
  /** Switchable workspaces displayed in a floating dropdown menu. */
  options?: readonly SidebarWorkspaceOption[];
  /** Controlled active workspace id. */
  activeId?: string;
  /** Uncontrolled initial active workspace id. */
  defaultActiveId?: string;
  /** Fired when switching to another workspace option. */
  onSelect?: (id: string) => void;
  /** Extra menu actions appended below workspace options (e.g. Settings, Create workspace). */
  menuItems?: DropdownMenuItem[];
};

export type SidebarAccountConfig = {
  /** Signed-in user name shown in the footer button and floating menu header. */
  name: string;
  /** Optional email or role caption shown inside the floating account menu. */
  email?: string;
  /** Optional avatar image URL. */
  avatar?: string;
  /** Optional avatar accent color. */
  color?: string;
  /** Optional live presence indicator on the avatar. */
  status?: SidebarItemStatus;
  /** Optional plan or role badge shown in the floating menu header (e.g. `'Pro'`). */
  badge?: string;
  /** Optional custom header rendered at the top of the floating account dropdown. */
  header?: React.ReactNode;
  /** Interactive items rendered inside the floating account dropdown menu. */
  menuItems?: DropdownMenuItem[];
};

export type SidebarPromoItem = {
  /** Unique promo card identifier. */
  id: string;
  /** Compact eyebrow label (e.g. `'NEW'`, `'CHANGELOG'`). */
  eyebrow: string;
  /** Headline displayed in the promo card. */
  title: string;
  /** Optional action link label (e.g. `'Read notes'`). */
  linkLabel?: string;
  /** Fired when the user clicks the promo card link. */
  onAction?: () => void;
};

export type SidebarVariant = 'flat' | 'inset' | 'floating';
export type SidebarCollapseMode = 'rail' | 'hide';

export type SidebarProps = {
  /** Grouped navigation sections rendered inside the scrollable sidebar body. */
  groups: SidebarGroup[];
  /** Controlled active item or sub-item id. */
  activeId?: string;
  /** Uncontrolled initial active item id. */
  defaultActiveId?: string;
  /** Fired when any item or sub-item is selected. */
  onSelect?: (id: string) => void;
  /** Controlled collapsed state. */
  collapsed?: boolean;
  /** Uncontrolled initial collapsed state. Defaults to `false`. */
  defaultCollapsed?: boolean;
  /** Fired when the collapsed state toggles. */
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Shows the built-in collapse toggle button in the header. Defaults to `true`. */
  collapsible?: boolean;
  /** How collapsing behaves: `'rail'` shrinks to an icon rail (default), `'hide'` hides the panel while keeping any primary `rail`. */
  collapseMode?: SidebarCollapseMode;
  /** Visual chrome variant: `'flat'`, `'inset'`, or `'floating'`. Defaults to `'flat'`. */
  variant?: SidebarVariant;
  /** Enable Cmd/Ctrl+B keyboard shortcut to toggle collapsed state. */
  shortcut?: boolean;
  /** Optional workspace switcher header with monogram/logo mark that cross-fades to the expand icon on collapsed hover. */
  workspace?: SidebarWorkspaceConfig;
  /** Optional built-in search box (`true` / `{ mode: 'filter' }`) or command trigger (`{ mode: 'trigger', shortcut: '⌘K' }`); collapses into a search icon button in rail mode. */
  search?: boolean | SidebarSearchConfig;
  /** Optional dismissible stacked promo/changelog deck rendered above the footer in expanded mode. */
  promos?: readonly SidebarPromoItem[];
  /** Fired when a promo card is dismissed. */
  onDismissPromo?: (id: string) => void;
  /** Optional interactive user account footer button with a floating dropdown menu (shrinks to clickable avatar in collapsed rail). */
  account?: SidebarAccountConfig;
  /** Optional persistent primary icon rail (dual-rail layout as in Kanban / Slack / Linear workspaces). */
  rail?: SidebarRailConfig;
  /** Enables pointer-drag resizing along the sidebar's right edge. Defaults to `false`. */
  resizable?: boolean;
  /** Minimum drag-resize width in pixels. Defaults to `180`. */
  minWidth?: number;
  /** Maximum drag-resize width in pixels. Defaults to `360`. */
  maxWidth?: number;
  /** Fired while drag-resizing the sidebar width. */
  onWidthChange?: (width: number) => void;
  /** Expanded sidebar panel width in pixels. Defaults to `236`. */
  width?: number;
  /** Collapsed mini-rail width in pixels when `collapseMode="rail"`. Defaults to `56`. */
  collapsedWidth?: number;
  /** Custom header slot or render function receiving `collapsed` (used when `workspace` is not set). */
  header?: React.ReactNode | ((collapsed: boolean) => React.ReactNode);
  /** Custom footer slot or render function receiving `collapsed` (rendered alongside or instead of `account`). */
  footer?: React.ReactNode | ((collapsed: boolean) => React.ReactNode);
  /** Accessible label for the collapse button. */
  collapseLabel?: string;
  /** Accessible label for the expand button. */
  expandLabel?: string;
  /** Accessible label for the promo card dismiss button. */
  dismissPromoLabel?: string;
  /** Message shown when inline search filters out every item. */
  emptySearchText?: string;
  className?: string;
  style?: React.CSSProperties;
  'aria-label'?: string;
};

export function Sidebar({
  groups,
  activeId: controlledActive,
  defaultActiveId,
  onSelect,
  collapsed: controlledCollapsed,
  defaultCollapsed = false,
  onCollapsedChange,
  collapsible = true,
  collapseMode = 'rail',
  variant = 'flat',
  shortcut = false,
  workspace,
  search,
  promos,
  onDismissPromo,
  account,
  rail,
  resizable = false,
  minWidth = 180,
  maxWidth = 360,
  onWidthChange,
  width = 236,
  collapsedWidth = 56,
  header,
  footer,
  collapseLabel = 'Collapse sidebar',
  expandLabel = 'Expand sidebar',
  dismissPromoLabel = 'Dismiss notice',
  emptySearchText = 'No matching items',
  className,
  style,
  'aria-label': ariaLabel = 'Workspace navigation',
}: SidebarProps) {
  const [innerCollapsed, setInnerCollapsed] = useState(defaultCollapsed);
  const collapsed = controlledCollapsed !== undefined ? controlledCollapsed : innerCollapsed;
  const [collapsing, setCollapsing] = useState(false);
  const [innerWidth, setInnerWidth] = useState(width);
  const [resizing, setResizing] = useState(false);
  const resizeCleanupRef = useRef<(() => void) | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const pendingFocusSearchRef = useRef(false);

  const [dismissedPromos, setDismissedPromos] = useState<string[]>([]);
  const visiblePromos = useMemo(
    () => (promos ?? []).filter((p) => !dismissedPromos.includes(p.id)),
    [dismissedPromos, promos],
  );

  const [innerWorkspaceId, setInnerWorkspaceId] = useState(
    workspace?.defaultActiveId ?? workspace?.options?.[0]?.id ?? '',
  );
  const activeWorkspaceId = workspace?.activeId !== undefined ? workspace.activeId : innerWorkspaceId;
  const activeWorkspaceOpt = workspace?.options?.find((o) => o.id === activeWorkspaceId);
  const workspaceName = activeWorkspaceOpt?.name ?? workspace?.name ?? '';
  const workspaceMonogram =
    activeWorkspaceOpt?.monogram ??
    workspace?.monogram ??
    (workspaceName.trim().slice(0, 1).toUpperCase() || 'W');
  const workspaceIcon = activeWorkspaceOpt?.icon ?? workspace?.icon;

  const workspaceMenuItems = useMemo<DropdownMenuItem[]>(() => {
    if (!workspace) return [];
    const items: DropdownMenuItem[] = (workspace.options ?? []).map((opt) => ({
      type: 'radio' as const,
      label: opt.name,
      description: opt.plan,
      checked: opt.id === activeWorkspaceId,
      onSelect: () => {
        if (workspace.activeId === undefined) setInnerWorkspaceId(opt.id);
        workspace.onSelect?.(opt.id);
      },
    }));
    if (workspace.menuItems?.length) {
      for (let i = 0; i < workspace.menuItems.length; i += 1) {
        const entry = workspace.menuItems[i];
        items.push(i === 0 && items.length > 0 ? { ...entry, divider: true } : entry);
      }
    }
    return items;
  }, [activeWorkspaceId, workspace]);

  const accountMenuHeader = useMemo(() => {
    if (!account) return undefined;
    if (account.header) return account.header;
    return (
      <div data-biu="sidebar-account-menu-head">
        <Avatar
          name={account.name}
          src={account.avatar}
          size="sm"
          variant="soft"
          color={account.color ?? '#0070d6'}
          status={account.status}
        />
        <div data-biu="sidebar-account-menu-meta">
          <div data-biu="sidebar-account-menu-row">
            <strong>{account.name}</strong>
            {account.badge && <span data-biu="sidebar-account-badge">{account.badge}</span>}
          </div>
          {account.email && <span>{account.email}</span>}
        </div>
      </div>
    );
  }, [account]);

  useEffect(() => {
    if (!collapsed && pendingFocusSearchRef.current) {
      pendingFocusSearchRef.current = false;
      requestAnimationFrame(() => searchInputRef.current?.focus());
    }
  }, [collapsed]);

  useEffect(() => {
    setInnerWidth(width);
  }, [width]);

  useEffect(() => () => {
    resizeCleanupRef.current?.();
  }, []);

  const searchConfig: SidebarSearchConfig | null =
    search === true ? { mode: 'filter' } : search && typeof search === 'object' ? search : null;
  const [innerQuery, setInnerQuery] = useState('');
  const searchQuery = searchConfig?.value !== undefined ? searchConfig.value : innerQuery;
  const setSearchQuery = useCallback(
    (next: string) => {
      if (searchConfig?.value === undefined) setInnerQuery(next);
      searchConfig?.onValueChange?.(next);
    },
    [searchConfig],
  );

  const [innerRailActive, setInnerRailActive] = useState(
    rail?.defaultActiveId ?? rail?.items[0]?.id ?? '',
  );
  const activeRailId = rail?.activeId !== undefined ? rail.activeId : innerRailActive;
  const handleRailSelect = (item: SidebarRailItem) => {
    if (rail?.activeId === undefined) setInnerRailActive(item.id);
    item.onSelect?.();
    rail?.onSelect?.(item.id);
  };

  const normalizedQuery =
    searchConfig && (searchConfig.mode ?? 'filter') === 'filter'
      ? searchQuery.trim().toLowerCase()
      : '';

  const filteredGroups = React.useMemo(() => {
    if (!normalizedQuery) return groups;
    return groups
      .map((group) => {
        const matchedItems: SidebarItem[] = [];
        for (const item of group.items) {
          const itemMatches = item.label.toLowerCase().includes(normalizedQuery);
          const matchedChildren = item.children?.filter((sub) =>
            sub.label.toLowerCase().includes(normalizedQuery),
          );
          if (itemMatches) {
            matchedItems.push(item);
          } else if (matchedChildren && matchedChildren.length > 0) {
            matchedItems.push({ ...item, children: matchedChildren });
          }
        }
        return { ...group, items: matchedItems };
      })
      .filter((g) => g.items.length > 0);
  }, [groups, normalizedQuery]);

  const startResize = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!resizable || collapsed) return;
    e.preventDefault();
    const startX = e.clientX;
    const startW = innerWidth;
    setResizing(true);
    const onMove = (ev: PointerEvent) => {
      const next = Math.round(Math.min(maxWidth, Math.max(minWidth, startW + (ev.clientX - startX))));
      setInnerWidth(next);
      onWidthChange?.(next);
    };
    const stop = () => {
      setResizing(false);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
      resizeCleanupRef.current = null;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
    resizeCleanupRef.current = stop;
  };

  const setCollapsed = useCallback(
    (next: boolean) => {
      if (controlledCollapsed === undefined) setInnerCollapsed(next);
      onCollapsedChange?.(next);
    },
    [controlledCollapsed, onCollapsedChange],
  );

  const [innerActive, setInnerActive] = useState(defaultActiveId ?? groups[0]?.items[0]?.id ?? '');
  const activeId = controlledActive !== undefined ? controlledActive : innerActive;

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(groups.map((g) => [g.id, g.defaultOpen !== false])),
  );

  const [openSubmenus, setOpenSubmenus] = useState<Record<string, boolean>>(() => {
    const map: Record<string, boolean> = {};
    for (const g of groups) {
      for (const item of g.items) {
        if (item.children?.length) {
          map[item.id] = item.defaultOpen ?? item.children.some((c) => c.id === activeId);
        }
      }
    }
    return map;
  });

  // Floating tooltip for collapsed icon rail
  const [railTip, setRailTip] = useState<{ label: string; badge?: React.ReactNode; top: number; left: number } | null>(null);
  const [railSubmenu, setRailSubmenu] = useState<string | null>(null);

  useEffect(() => {
    if (!collapsed) {
      setRailTip(null);
      setRailSubmenu(null);
    }
  }, [collapsed]);

  useEffect(() => {
    if (!shortcut || !collapsible) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'b') {
        const tag = (document.activeElement as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || (document.activeElement as HTMLElement | null)?.isContentEditable) return;
        e.preventDefault();
        setCollapsed(!collapsed);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shortcut, collapsible, collapsed, setCollapsed]);

  // Sliding hover highlight + shared animated active pill
  const navRef = useRef<HTMLElement>(null);
  const hlRef = useRef<HTMLSpanElement>(null);
  const activePillRef = useRef<HTMLSpanElement>(null);
  const hlReadyRef = useRef(false);
  const pillReadyRef = useRef(false);

  const syncActivePill = useCallback(() => {
    const nav = navRef.current;
    const pill = activePillRef.current;
    if (!nav || !pill) return;
    const activeEl = nav.querySelector<HTMLElement>('[data-biu="sidebar-item"][data-active],[data-biu="sidebar-sub-item"][data-active]');
    if (!activeEl || activeEl.closest('[inert]')) {
      delete pill.dataset.visible;
      return;
    }
    const navRect = nav.getBoundingClientRect();
    const elRect = activeEl.getBoundingClientRect();
    if (!elRect.height) {
      delete pill.dataset.visible;
      return;
    }
    pill.style.transform = `translate(${elRect.left - navRect.left}px, ${elRect.top - navRect.top + nav.scrollTop}px)`;
    pill.style.width = `${elRect.width}px`;
    pill.style.height = `${elRect.height}px`;
    pill.dataset.visible = '';
    if (!pillReadyRef.current) {
      requestAnimationFrame(() => {
        if (activePillRef.current && activePillRef.current.dataset.visible !== undefined) {
          pillReadyRef.current = true;
          activePillRef.current.dataset.ready = '';
        }
      });
    }
  }, []);

  useIsomorphicLayoutEffect(() => {
    syncActivePill();
  }, [activeId, collapsed, openGroups, openSubmenus, syncActivePill]);

  useEffect(() => {
    const nav = navRef.current;
    if (!nav || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => syncActivePill());
    ro.observe(nav);
    return () => ro.disconnect();
  }, [syncActivePill]);

  const hlTargetRef = useRef<HTMLElement | null>(null);
  const hlRafRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (hlRafRef.current !== null) cancelAnimationFrame(hlRafRef.current);
  }, []);

  const moveHighlight = useCallback((el: HTMLElement | null) => {
    const hl = hlRef.current;
    const nav = navRef.current;
    if (!hl || !nav) return;
    if (!el) {
      if (hlRafRef.current !== null) {
        cancelAnimationFrame(hlRafRef.current);
        hlRafRef.current = null;
      }
      hlTargetRef.current = null;
      delete hl.dataset.visible;
      hlReadyRef.current = false;
      delete hl.dataset.ready;
      return;
    }
    if (hlTargetRef.current === el) return;
    hlTargetRef.current = el;
    if (hlRafRef.current !== null) cancelAnimationFrame(hlRafRef.current);
    hlRafRef.current = requestAnimationFrame(() => {
      hlRafRef.current = null;
      const currentHl = hlRef.current;
      const currentNav = navRef.current;
      if (!currentHl || !currentNav || hlTargetRef.current !== el || !el.isConnected) return;
      const navRect = currentNav.getBoundingClientRect();
      const itemRect = el.getBoundingClientRect();
      currentHl.style.transform = `translate(${itemRect.left - navRect.left}px, ${itemRect.top - navRect.top + currentNav.scrollTop}px)`;
      currentHl.style.width = `${itemRect.width}px`;
      currentHl.style.height = `${itemRect.height}px`;
      currentHl.dataset.visible = '';
      if (!hlReadyRef.current) {
        requestAnimationFrame(() => {
          if (hlRef.current && hlRef.current.dataset.visible !== undefined) {
            hlReadyRef.current = true;
            hlRef.current.dataset.ready = '';
          }
        });
      }
    });
  }, []);

  const showRailTip = (el: HTMLElement, label: string, badge?: React.ReactNode) => {
    if (!collapsed) return;
    const rect = el.getBoundingClientRect();
    setRailTip({ label, badge, top: rect.top + rect.height / 2, left: rect.right + 10 });
  };

  const handleSelect = (id: string, itemOnSelect?: () => void, disabled?: boolean) => {
    if (disabled) return;
    if (controlledActive === undefined) setInnerActive(id);
    itemOnSelect?.();
    onSelect?.(id);
  };

  const renderSubItem = (sub: SidebarSubItem, inRailPopup = false) => {
    const subActive = sub.id === activeId;
    const common = {
      'data-biu': 'sidebar-sub-item',
      'data-active': subActive || undefined,
      'data-disabled': sub.disabled || undefined,
      'aria-current': subActive ? ('page' as const) : undefined,
      onFocus: inRailPopup ? undefined : (e: React.FocusEvent<HTMLElement>) => moveHighlight(e.currentTarget),
      onClick: () => {
        if (inRailPopup) setRailSubmenu(null);
        handleSelect(sub.id, sub.onSelect, sub.disabled);
      },
    };
    const content = (
      <>
        <span data-biu="sidebar-label">{sub.label}</span>
        {sub.badge !== undefined && <span data-biu="sidebar-badge">{sub.badge}</span>}
      </>
    );
    return sub.href && !sub.disabled ? (
      <a key={sub.id} href={sub.href} {...common}>{content}</a>
    ) : (
      <button key={sub.id} type="button" disabled={sub.disabled} {...common}>{content}</button>
    );
  };

  const renderedHeader = typeof header === 'function' ? header(collapsed) : header;
  const renderedFooter = typeof footer === 'function' ? footer(collapsed) : footer;

  const hasDualRail = Boolean(rail && rail.items.length > 0);
  const railWidthPx = rail?.width ?? 52;
  const hidePanel = collapsed && collapseMode === 'hide';
  const isMiniRail = collapsed && collapseMode === 'rail';
  const hasBrandMark = Boolean(workspace || renderedHeader);
  const searchMode = searchConfig?.mode ?? 'filter';
  const searchLabel = searchConfig?.label ?? searchConfig?.placeholder ?? 'Search';

  const brandMarkContent = workspace ? (
    <span data-biu="sidebar-logo" aria-hidden="true">
      {workspaceIcon ?? workspaceMonogram}
    </span>
  ) : typeof header === 'function' ? (
    header(true)
  ) : (
    renderedHeader
  );

  return (
    <>
      <style href="biu-sidebar-v1" precedence="default">
        {css}
      </style>
      <aside
        data-biu="sidebar"
        data-variant={variant}
        data-collapsed={collapsed || undefined}
        data-collapsing={collapsing || undefined}
        data-collapse-mode={collapseMode}
        data-has-rail={hasDualRail || undefined}
        data-resizing={resizing || undefined}
        aria-label={ariaLabel}
        className={className}
        style={{
          ...({
            '--sb-w': `${innerWidth}px`,
            '--sb-cw': `${collapsedWidth}px`,
            '--sb-rail-w': `${railWidthPx}px`,
          } as React.CSSProperties),
          ...style,
        }}
        onPointerLeave={() => {
          if (collapsing) setCollapsing(false);
        }}
      >
        {hasDualRail && rail && (
          <nav data-biu="sidebar-primary-rail" aria-label={rail['aria-label'] ?? 'Primary sections'}>
            {(rail.brand || (hidePanel && collapsible)) && (
              <div data-biu="sidebar-primary-brand">
                {rail.brand && (
                  <div data-biu="sidebar-primary-brand-mark" aria-hidden={hidePanel && collapsible ? true : undefined}>
                    {rail.brand}
                  </div>
                )}
                {hidePanel && collapsible && (
                  <button
                    type="button"
                    data-biu="sidebar-primary-expand"
                    data-always-visible={!rail.brand || undefined}
                    aria-label={expandLabel}
                    aria-expanded="false"
                    title={shortcut ? `${expandLabel} (⌘B)` : expandLabel}
                    onPointerEnter={(e) => showRailTip(e.currentTarget, expandLabel, shortcut ? '⌘B' : undefined)}
                    onPointerLeave={() => setRailTip(null)}
                    onFocus={(e) => showRailTip(e.currentTarget, expandLabel, shortcut ? '⌘B' : undefined)}
                    onBlur={() => setRailTip(null)}
                    onClick={() => {
                      moveHighlight(null);
                      setRailTip(null);
                      setCollapsing(false);
                      setCollapsed(false);
                    }}
                  >
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect x="2" y="2.5" width="12" height="11" rx="2" />
                      <path d="M6 2.5v11" />
                    </svg>
                  </button>
                )}
              </div>
            )}
            <div data-biu="sidebar-primary-items">
              {rail.items.map((rItem) => {
                const isActive = rItem.id === activeRailId;
                return (
                  <button
                    key={rItem.id}
                    type="button"
                    data-biu="sidebar-primary-btn"
                    data-active={isActive || undefined}
                    aria-pressed={isActive}
                    onClick={() => handleRailSelect(rItem)}
                  >
                    <span data-biu="sidebar-primary-icon" aria-hidden="true">
                      {rItem.icon}
                      {rItem.badge !== undefined && rItem.badge !== 0 && (
                        <span data-biu="sidebar-primary-badge">{rItem.badge}</span>
                      )}
                    </span>
                    <span data-biu="sidebar-primary-label">{rItem.label}</span>
                  </button>
                );
              })}
            </div>
            {rail.footer && <div data-biu="sidebar-primary-footer">{rail.footer}</div>}
          </nav>
        )}

        <div data-biu="sidebar-panel" aria-hidden={hidePanel || undefined} inert={hidePanel || undefined}>
        {(workspace || renderedHeader || collapsible) && (
          <div data-biu="sidebar-header">
            {isMiniRail ? (
              <>
                {hasBrandMark && (
                  <div data-biu="sidebar-logo-slot" aria-hidden="true">
                    {brandMarkContent}
                  </div>
                )}
                {collapsible && (
                  <button
                    type="button"
                    data-biu="sidebar-rail-expand"
                    data-always-visible={!hasBrandMark || undefined}
                    aria-label={expandLabel}
                    aria-expanded="false"
                    title={shortcut ? `${expandLabel} (⌘B)` : expandLabel}
                    onPointerEnter={(e) => showRailTip(e.currentTarget, expandLabel, shortcut ? '⌘B' : undefined)}
                    onPointerLeave={() => setRailTip(null)}
                    onFocus={(e) => showRailTip(e.currentTarget, expandLabel, shortcut ? '⌘B' : undefined)}
                    onBlur={() => setRailTip(null)}
                    onClick={() => {
                      moveHighlight(null);
                      setRailTip(null);
                      setCollapsing(false);
                      setCollapsed(false);
                    }}
                  >
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect x="2" y="2.5" width="12" height="11" rx="2" />
                      <path d="M6 2.5v11" />
                    </svg>
                  </button>
                )}
              </>
            ) : (
              <>
                {workspace ? (
                  workspaceMenuItems.length > 0 ? (
                    <DropdownMenu
                      align="start"
                      style={{ width: 236 }}
                      items={workspaceMenuItems}
                      trigger={
                        <button type="button" data-biu="sidebar-workspace-btn">
                          <span data-biu="sidebar-logo" aria-hidden="true">
                            {workspaceIcon ?? workspaceMonogram}
                          </span>
                          <span data-biu="sidebar-workspace-name">{workspaceName}</span>
                          <svg data-biu="sidebar-ws-chev" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="m4.5 6.5 3.5 3.5 3.5-3.5" />
                          </svg>
                        </button>
                      }
                    />
                  ) : (
                    <div data-biu="sidebar-brand">
                      <div data-biu="sidebar-workspace-static">
                        <span data-biu="sidebar-logo" aria-hidden="true">
                          {workspaceIcon ?? workspaceMonogram}
                        </span>
                        <span data-biu="sidebar-workspace-name">{workspaceName}</span>
                      </div>
                    </div>
                  )
                ) : renderedHeader ? (
                  <div data-biu="sidebar-brand">{renderedHeader}</div>
                ) : null}
                {collapsible && (
                  <button
                    type="button"
                    data-biu="sidebar-toggle"
                    aria-label={collapseLabel}
                    aria-expanded="true"
                    title={shortcut ? `${collapseLabel} (⌘B)` : collapseLabel}
                    onClick={() => {
                      moveHighlight(null);
                      setRailTip(null);
                      setCollapsing(true);
                      setCollapsed(true);
                    }}
                  >
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect x="2" y="2.5" width="12" height="11" rx="2" />
                      <path d="M6 2.5v11" />
                    </svg>
                  </button>
                )}
              </>
            )}
          </div>
        )}

        {searchConfig && !hidePanel && (
          <div data-biu="sidebar-search">
            {isMiniRail ? (
              <button
                type="button"
                data-biu="sidebar-search-rail-btn"
                aria-label={searchLabel}
                onPointerEnter={(e) =>
                  showRailTip(
                    e.currentTarget,
                    searchConfig.placeholder ?? 'Search…',
                    searchConfig.shortcut,
                  )
                }
                onPointerLeave={() => setRailTip(null)}
                onFocus={(e) =>
                  showRailTip(
                    e.currentTarget,
                    searchConfig.placeholder ?? 'Search…',
                    searchConfig.shortcut,
                  )
                }
                onBlur={() => setRailTip(null)}
                onClick={() => {
                  setRailTip(null);
                  if (searchMode === 'trigger') {
                    searchConfig.onTrigger?.();
                  } else {
                    pendingFocusSearchRef.current = true;
                    setCollapsing(false);
                    setCollapsed(false);
                  }
                }}
              >
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                  <circle cx="7" cy="7" r="4.5" />
                  <path d="m10.5 10.5 3 3" />
                </svg>
              </button>
            ) : searchMode === 'trigger' ? (
              <button
                type="button"
                data-biu="sidebar-search-trigger"
                aria-label={searchLabel}
                onClick={() => searchConfig.onTrigger?.()}
              >
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" aria-hidden="true">
                  <circle cx="7" cy="7" r="4.5" />
                  <path d="m10.5 10.5 3 3" />
                </svg>
                <span>{searchConfig.placeholder ?? 'Search…'}</span>
                {searchConfig.shortcut && <kbd>{searchConfig.shortcut}</kbd>}
              </button>
            ) : (
              <label data-biu="sidebar-search-field">
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" aria-hidden="true">
                  <circle cx="7" cy="7" r="4.5" />
                  <path d="m10.5 10.5 3 3" />
                </svg>
                <input
                  ref={searchInputRef}
                  type="search"
                  data-biu="sidebar-search-input"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.currentTarget.value)}
                  placeholder={searchConfig.placeholder ?? 'Filter navigation…'}
                  aria-label={searchLabel}
                />
                {searchQuery && (
                  <button
                    type="button"
                    data-biu="sidebar-search-clear"
                    aria-label="Clear search"
                    onClick={() => setSearchQuery('')}
                  >
                    ×
                  </button>
                )}
              </label>
            )}
          </div>
        )}

        <ScrollArea data-slot="sidebar-nav-scroll" style={{ flex: 1, minHeight: 0 }}>
          <nav
            ref={navRef}
            data-biu="sidebar-nav"
            onPointerMove={(e) => {
              const item = (e.target as HTMLElement).closest<HTMLElement>('[data-biu="sidebar-item"],[data-biu="sidebar-sub-item"]');
              if (item && e.currentTarget.contains(item) && !item.hasAttribute('data-disabled')) moveHighlight(item);
            }}
            onPointerLeave={() => {
              moveHighlight(null);
              setRailTip(null);
            }}
          >
          <span ref={hlRef} data-biu="sidebar-highlight" aria-hidden="true" />
          <span ref={activePillRef} data-biu="sidebar-active-pill" aria-hidden="true" />
          {filteredGroups.length === 0 && normalizedQuery ? (
            <div data-biu="sidebar-empty">{emptySearchText}</div>
          ) : filteredGroups.map((group) => {
            const isOpen = collapsed || Boolean(normalizedQuery) || openGroups[group.id] !== false;
            return (
              <div key={group.id} data-biu="sidebar-group">
                {group.label && !collapsed && (
                  <div data-biu="sidebar-group-head">
                    {group.collapsible ? (
                      <button
                        type="button"
                        data-biu="sidebar-group-btn"
                        aria-expanded={isOpen}
                        onClick={() => {
                          moveHighlight(null);
                          setOpenGroups((prev) => ({ ...prev, [group.id]: !isOpen }));
                        }}
                      >
                        <span data-biu="sidebar-group-title">{group.label}</span>
                        {group.badge !== undefined && <span data-biu="sidebar-group-badge">{group.badge}</span>}
                        <svg data-biu="sidebar-chevron" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="m5 6 3 3 3-3" />
                        </svg>
                      </button>
                    ) : (
                      <div data-biu="sidebar-group-label">
                        <span data-biu="sidebar-group-title">{group.label}</span>
                        {group.badge !== undefined && <span data-biu="sidebar-group-badge">{group.badge}</span>}
                      </div>
                    )}
                    {group.action && <div data-biu="sidebar-group-action">{group.action}</div>}
                  </div>
                )}
                <div
                  data-biu="sidebar-group-panel"
                  data-open={isOpen || undefined}
                  aria-hidden={!isOpen}
                  inert={!isOpen}
                >
                  <div data-biu="sidebar-group-inner">
                    {group.items.map((item) => {
                      const hasChildren = Boolean(item.children?.length);
                      const subOpen = !collapsed && Boolean(openSubmenus[item.id]);
                      const childActive = hasChildren && item.children!.some((c) => c.id === activeId);
                      const active = item.id === activeId || (collapsed && childActive);
                      const railSubOpen = collapsed && railSubmenu === item.id;

                      const common = {
                        'data-biu': 'sidebar-item',
                        'data-active': active || undefined,
                        'data-disabled': item.disabled || undefined,
                        'aria-current': active && (!railSubOpen || (item.id === activeId && !item.onSelect)) ? ('page' as const) : undefined,
                        'aria-expanded': hasChildren && !collapsed ? subOpen : undefined,
                        'aria-label': collapsed ? item.label : undefined,
                        onPointerEnter: (e: React.PointerEvent<HTMLElement>) => showRailTip(e.currentTarget, item.label, item.badge),
                        onFocus: (e: React.FocusEvent<HTMLElement>) => {
                          moveHighlight(e.currentTarget);
                          showRailTip(e.currentTarget, item.label, item.badge);
                        },
                        onBlur: () => setRailTip(null),
                      };

                      const inner = (
                        <>
                          {item.icon ? (
                            <span data-biu="sidebar-icon" aria-hidden="true">{item.icon}</span>
                          ) : item.status ? (
                            <span data-biu="sidebar-status-dot" data-status={item.status} aria-hidden="true" />
                          ) : item.dotColor ? (
                            <span data-biu="sidebar-color-dot" style={{ background: item.dotColor }} aria-hidden="true" />
                          ) : collapsed ? (
                            <span data-biu="sidebar-monogram" aria-hidden="true">
                              {item.label.slice(0, 1).toUpperCase()}
                            </span>
                          ) : null}
                          {!collapsed && <span data-biu="sidebar-label">{item.label}</span>}
                          {!collapsed && item.shortcut && (
                            <kbd data-biu="sidebar-shortcut">{item.shortcut}</kbd>
                          )}
                          {!collapsed && item.badge !== undefined && (
                            <span data-biu="sidebar-badge">{item.badge}</span>
                          )}
                          {!collapsed && hasChildren && (
                            <svg
                              data-biu="sidebar-sub-chevron"
                              data-open={subOpen || undefined}
                              viewBox="0 0 16 16"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <path d="m6 4 4 4-4 4" />
                            </svg>
                          )}
                        </>
                      );

                      const triggerEl = item.href && !item.disabled && !hasChildren ? (
                        <a
                          href={item.href}
                          {...common}
                          onClick={() => handleSelect(item.id, item.onSelect, item.disabled)}
                        >
                          {inner}
                        </a>
                      ) : (
                        <button
                          type="button"
                          disabled={item.disabled}
                          {...common}
                          onClick={() => {
                            if (hasChildren) {
                              setOpenSubmenus((prev) => ({ ...prev, [item.id]: !subOpen }));
                            }
                            if (!hasChildren || item.onSelect) {
                              handleSelect(item.id, item.onSelect, item.disabled);
                            }
                          }}
                        >
                          {inner}
                        </button>
                      );

                      if (collapsed && hasChildren) {
                        return (
                          <div key={item.id} data-biu="sidebar-node">
                            <Popover.Root
                              open={railSubOpen}
                              onOpenChange={(open) => {
                                setRailTip(null);
                                setRailSubmenu((current) => open ? item.id : current === item.id ? null : current);
                              }}
                            >
                              <Popover.Trigger {...common} aria-expanded={railSubOpen} disabled={item.disabled}>
                                {inner}
                              </Popover.Trigger>
                              <Popover.Portal>
                                <Popover.Positioner data-biu="sidebar-rail-positioner" side="inline-end" align="start" sideOffset={8}>
                                  <Popover.Popup data-biu="sidebar-rail-submenu" aria-label={item.label}>
                                    <ScrollArea data-slot="sidebar-rail-submenu-scroll">
                                      <div data-biu="sidebar-rail-submenu-inner">
                                        {item.onSelect ? renderSubItem({
                                          id: item.id, label: item.label, badge: item.badge, onSelect: item.onSelect,
                                        }, true) : (
                                          <div data-biu="sidebar-rail-submenu-title" aria-hidden="true">{item.label}</div>
                                        )}
                                        {item.children!.map((sub) => renderSubItem(sub, true))}
                                      </div>
                                    </ScrollArea>
                                  </Popover.Popup>
                                </Popover.Positioner>
                              </Popover.Portal>
                            </Popover.Root>
                          </div>
                        );
                      }

                      return (
                        <div key={item.id} data-biu="sidebar-node" data-has-action={item.action && !collapsed ? '' : undefined}>
                          <div data-biu="sidebar-row">
                            {triggerEl}
                            {item.action && !collapsed && (
                              <div
                                data-biu="sidebar-item-action"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {item.action}
                              </div>
                            )}
                          </div>
                          {hasChildren && (
                            <div
                              data-biu="sidebar-sub-panel"
                              data-open={subOpen || undefined}
                              aria-hidden={!subOpen}
                              inert={!subOpen}
                            >
                              <div data-biu="sidebar-sub-inner">
                                {item.children!.map((sub) => renderSubItem(sub))}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
          </nav>
        </ScrollArea>

        {(visiblePromos.length > 0 || account || renderedFooter) && (
          <div data-biu="sidebar-footer">
            {!collapsed && visiblePromos.length > 0 && (
              <div
                data-biu="sidebar-promo-deck"
                data-stacked={visiblePromos.length > 1 || undefined}
              >
                {visiblePromos.length > 1 && (
                  <div data-biu="sidebar-promo-back" aria-hidden="true">
                    <span>{visiblePromos[1].eyebrow}</span>
                  </div>
                )}
                <div data-biu="sidebar-promo-card">
                  <div data-biu="sidebar-promo-top">
                    <span data-biu="sidebar-promo-eyebrow">{visiblePromos[0].eyebrow}</span>
                    <button
                      type="button"
                      data-biu="sidebar-promo-dismiss"
                      aria-label={dismissPromoLabel}
                      onClick={() => {
                        const dismissedId = visiblePromos[0].id;
                        setDismissedPromos((prev) => [...prev, dismissedId]);
                        onDismissPromo?.(dismissedId);
                      }}
                    >
                      ×
                    </button>
                  </div>
                  <div data-biu="sidebar-promo-title">{visiblePromos[0].title}</div>
                  {visiblePromos[0].linkLabel && (
                    <button
                      type="button"
                      data-biu="sidebar-promo-link"
                      onClick={() => visiblePromos[0].onAction?.()}
                    >
                      <span>{visiblePromos[0].linkLabel}</span>
                      <span aria-hidden="true">›</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {account && (
              <DropdownMenu
                align="start"
                side="top"
                style={{ width: 256 }}
                header={accountMenuHeader}
                items={
                  account.menuItems && account.menuItems.length > 0
                    ? account.menuItems
                    : [
                        { label: 'Account settings' },
                        { label: 'Sign out', divider: true, danger: true },
                      ]
                }
                trigger={
                  <button
                    type="button"
                    data-biu="sidebar-account-btn"
                    aria-label={account.name}
                    onPointerEnter={(e) => showRailTip(e.currentTarget, account.name, account.badge)}
                    onPointerLeave={() => setRailTip(null)}
                    onFocus={(e) => showRailTip(e.currentTarget, account.name, account.badge)}
                    onBlur={() => setRailTip(null)}
                  >
                    <Avatar
                      name={account.name}
                      src={account.avatar}
                      size="xs"
                      variant="soft"
                      color={account.color ?? '#0070d6'}
                      status={account.status}
                    />
                    {!collapsed && (
                      <>
                        <span data-biu="sidebar-account-copy">
                          <span data-biu="sidebar-account-name">{account.name}</span>
                          {account.email && (
                            <span data-biu="sidebar-account-email">{account.email}</span>
                          )}
                        </span>
                        <svg data-biu="sidebar-ws-chev" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="m4.5 6.5 3.5 3.5 3.5-3.5" />
                        </svg>
                      </>
                    )}
                  </button>
                }
              />
            )}

            {renderedFooter && <div data-biu="sidebar-custom-footer">{renderedFooter}</div>}
          </div>
        )}
        </div>

        {railTip && collapsed && railSubmenu === null && (
          <div
            data-biu="sidebar-rail-tip"
            role="tooltip"
            style={{ top: railTip.top, left: railTip.left }}
          >
            <span>{railTip.label}</span>
            {railTip.badge !== undefined && <small>{railTip.badge}</small>}
          </div>
        )}

        {resizable && !collapsed && (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize sidebar"
            aria-valuenow={innerWidth}
            aria-valuemin={minWidth}
            aria-valuemax={maxWidth}
            tabIndex={0}
            data-biu="sidebar-resize-handle"
            onPointerDown={startResize}
            onKeyDown={(e) => {
              const step = e.shiftKey ? 24 : 12;
              if (e.key === 'ArrowRight') {
                e.preventDefault();
                const next = Math.min(maxWidth, innerWidth + step);
                setInnerWidth(next);
                onWidthChange?.(next);
              } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                const next = Math.max(minWidth, innerWidth - step);
                setInnerWidth(next);
                onWidthChange?.(next);
              }
            }}
          />
        )}
      </aside>
    </>
  );
}

const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
@layer components.biu-base {
[data-biu="sidebar"],[data-biu="sidebar-rail-submenu"]{
  --sb-surface:var(--biu-color-surface, #fff);
  --sb-fg:var(--biu-color-text, #141416);
  --sb-muted:var(--biu-color-supporting, rgba(20,20,22,.58));
  --sb-hover:rgba(20,20,22,.048);
  --sb-focus:var(--biu-color-focus, rgba(0,96,226,.7));
  font:400 13px/20px var(--biu-font-sans, Inter,InterVariable,ui-sans-serif,system-ui,sans-serif);
}
[data-biu="sidebar"]{
  --sb-w:236px;
  --sb-cw:56px;
  --sb-rail-w:52px;
  --sb-bg:rgba(20,20,22,.024);
  --sb-border:rgba(20,20,22,.08);
  position:relative;
  display:flex;flex-direction:row;flex:none;
  width:var(--sb-w);min-height:0;
  background:var(--sb-bg);color:var(--sb-fg);
  border-right:1px solid var(--sb-border);
  transition:width 240ms cubic-bezier(.16,1,.3,1);
  overflow:hidden;
}
[data-biu="sidebar"][data-resizing]{transition:none;user-select:none}
[data-biu="sidebar"] *,[data-biu="sidebar-rail-submenu"] *{box-sizing:border-box}
[data-biu="sidebar"][data-collapsed]{width:var(--sb-cw)}
[data-biu="sidebar"][data-collapsed][data-collapse-mode="hide"]{width:0;border-right-color:transparent}
[data-biu="sidebar"][data-has-rail]{width:calc(var(--sb-rail-w) + var(--sb-w))}
[data-biu="sidebar"][data-has-rail][data-collapsed]{width:calc(var(--sb-rail-w) + var(--sb-cw))}
[data-biu="sidebar"][data-has-rail][data-collapsed][data-collapse-mode="hide"]{width:var(--sb-rail-w);border-right:1px solid var(--sb-border)}
[data-biu="sidebar-panel"]{
  flex:1;min-width:0;min-height:0;display:flex;flex-direction:column;overflow:hidden;
}
[data-biu="sidebar-primary-rail"]{
  width:var(--sb-rail-w);flex:none;display:flex;flex-direction:column;align-items:center;
  gap:8px;padding:10px 6px;border-right:1px solid var(--sb-border);
  background:rgba(20,20,22,.018);
}
[data-biu="sidebar"][data-collapsed][data-collapse-mode="hide"] [data-biu="sidebar-primary-rail"]{
  border-right-color:transparent;
}
[data-biu="sidebar-primary-brand"]{
  position:relative;display:grid;place-items:center;width:32px;height:32px;margin-bottom:4px;flex:none;
}
[data-biu="sidebar-primary-brand-mark"]{
  display:grid;place-items:center;transition:opacity 140ms ease;
}
[data-biu="sidebar-primary-expand"]{
  position:absolute;inset:0;margin:auto;width:30px;height:30px;padding:0;border:0;border-radius:8px;
  background:transparent;color:var(--sb-fg);display:grid;place-items:center;cursor:pointer;
  opacity:0;transition:opacity 140ms ease,background-color 140ms ease,transform 120ms ease;
}
[data-biu="sidebar-primary-expand"] svg{width:15px;height:15px}
[data-biu="sidebar-primary-expand"]:hover{background:var(--sb-hover)}
[data-biu="sidebar-primary-expand"]:active{transform:scale(.93)}
[data-biu="sidebar-primary-expand"]:focus-visible{outline:2px solid var(--sb-focus);outline-offset:1px;opacity:1}
[data-biu="sidebar-primary-expand"][data-always-visible]{opacity:1}
[data-biu="sidebar"][data-has-rail][data-collapsed][data-collapse-mode="hide"]:not([data-collapsing]) [data-biu="sidebar-primary-rail"]:hover [data-biu="sidebar-primary-expand"]{opacity:1}
[data-biu="sidebar"][data-has-rail][data-collapsed][data-collapse-mode="hide"]:not([data-collapsing]) [data-biu="sidebar-primary-rail"]:hover [data-biu="sidebar-primary-brand-mark"],
[data-biu="sidebar"][data-has-rail][data-collapsed][data-collapse-mode="hide"] [data-biu="sidebar-primary-brand"]:has([data-biu="sidebar-primary-expand"]:focus-visible) [data-biu="sidebar-primary-brand-mark"]{opacity:0}
[data-biu="sidebar-primary-items"]{
  display:flex;flex-direction:column;align-items:center;gap:4px;width:100%;flex:1;min-height:0;
}
[data-biu="sidebar-primary-btn"]{
  width:100%;padding:6px 2px;border:0;border-radius:8px;background:transparent;
  color:var(--sb-muted);display:flex;flex-direction:column;align-items:center;gap:3px;
  cursor:pointer;font:inherit;transition:background-color 140ms ease,color 140ms ease;
}
[data-biu="sidebar-primary-btn"]:hover{background:var(--sb-hover);color:var(--sb-fg)}
[data-biu="sidebar-primary-btn"][data-active]{
  background:var(--sb-surface);color:var(--sb-fg);
  box-shadow:0 0 0 .5px rgba(20,20,22,.09),0 1px 2px rgba(20,20,22,.06);
}
[data-biu="sidebar-primary-btn"]:focus-visible{outline:2px solid var(--sb-focus);outline-offset:-2px}
[data-biu="sidebar-primary-icon"]{position:relative;display:grid;place-items:center;width:18px;height:18px}
[data-biu="sidebar-primary-icon"] svg{width:16px;height:16px}
[data-biu="sidebar-primary-badge"]{
  position:absolute;top:-5px;right:-7px;min-width:15px;height:15px;padding:0 4px;
  border-radius:999px;background:#dc2626;color:#fff;font-size:10px;font-weight:700;
  line-height:15px;text-align:center;font-variant-numeric:tabular-nums;
}
[data-biu="sidebar-primary-label"]{font-size:9.5px;line-height:1.1;font-weight:550;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
[data-biu="sidebar-primary-footer"]{flex:none;display:grid;place-items:center;padding-top:4px}

[data-biu="sidebar-search"]{padding:8px 8px 6px;flex:none}
[data-biu="sidebar-search-trigger"],[data-biu="sidebar-search-field"]{
  width:100%;height:30px;padding:0 8px;border-radius:8px;
  border:1px solid var(--sb-border);background:var(--sb-surface);
  color:var(--sb-muted);display:flex;align-items:center;gap:7px;font:inherit;font-size:12.5px;
}
[data-biu="sidebar-search-trigger"]{cursor:pointer;text-align:left;transition:border-color 140ms ease,color 140ms ease}
[data-biu="sidebar-search-trigger"]:hover{border-color:rgba(20,20,22,.18);color:var(--sb-fg)}
[data-biu="sidebar-search-trigger"] span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
[data-biu="sidebar-search-trigger"] kbd{
  padding:1px 5px;border-radius:5px;border:1px solid var(--sb-border);
  font:500 10px/14px var(--biu-font-mono, ui-monospace, monospace);color:var(--sb-muted);
}
[data-biu="sidebar-search-trigger"] svg,[data-biu="sidebar-search-field"] svg{width:13px;height:13px;flex:none;opacity:.7}
[data-biu="sidebar-search-field"]{cursor:text}
[data-biu="sidebar-search-field"]:focus-within{border-color:rgba(20,20,22,.24)}
[data-biu="sidebar-search-input"]{
  flex:1;min-width:0;border:0;outline:0;padding:0;background:transparent;
  color:var(--sb-fg);font:inherit;font-size:12.5px;
}
[data-biu="sidebar-search-input"]::placeholder{color:var(--sb-muted)}
[data-biu="sidebar-search-clear"]{
  width:18px;height:18px;padding:0;border:0;border-radius:5px;background:transparent;
  color:var(--sb-muted);display:grid;place-items:center;font-size:14px;line-height:1;cursor:pointer;
}
[data-biu="sidebar-search-clear"]:hover{background:var(--sb-hover);color:var(--sb-fg)}
[data-biu="sidebar-empty"]{padding:20px 10px;text-align:center;font-size:12px;color:var(--sb-muted)}

[data-biu="sidebar-group-head"]{
  display:flex;align-items:center;justify-content:space-between;gap:6px;
  min-height:26px;padding:0 8px;
}
[data-biu="sidebar-group-head"] > [data-biu="sidebar-group-btn"],
[data-biu="sidebar-group-head"] > [data-biu="sidebar-group-label"]{flex:1;min-width:0}
[data-biu="sidebar-group-title"]{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
[data-biu="sidebar-group-badge"]{
  flex:none;font-size:10px;font-weight:600;line-height:1;opacity:.68;font-variant-numeric:tabular-nums;
}
[data-biu="sidebar-group-action"]{
  flex:none;width:20px;height:20px;display:grid;place-items:center;
}
[data-biu="sidebar-group-action"] button{
  width:20px;height:20px;padding:0;border-radius:5px;
  display:inline-flex;align-items:center;justify-content:center;line-height:1;
  transition:background-color 120ms ease,color 120ms ease,opacity 120ms ease;
}
[data-biu="sidebar-group-action"] button:hover{background:var(--sb-hover);color:var(--sb-fg);opacity:1}
[data-biu="sidebar-group-action"] svg{width:12px;height:12px;display:block}

[data-biu="sidebar-row"]{position:relative;display:flex;align-items:center}
[data-biu="sidebar-row"] > [data-biu="sidebar-item"]{flex:1;min-width:0}
[data-biu="sidebar-item-action"]{
  position:absolute;right:8px;top:50%;transform:translateY(-50%);z-index:2;
  opacity:0;pointer-events:none;transition:opacity 120ms ease;display:inline-flex;align-items:center;
}
[data-biu="sidebar-row"]:hover [data-biu="sidebar-item-action"],
[data-biu="sidebar-row"]:focus-within [data-biu="sidebar-item-action"]{
  opacity:1;pointer-events:auto;
}
[data-biu="sidebar-node"][data-has-action] [data-biu="sidebar-row"]:hover [data-biu="sidebar-badge"],
[data-biu="sidebar-node"][data-has-action] [data-biu="sidebar-row"]:focus-within [data-biu="sidebar-badge"]{
  opacity:0;
}
[data-biu="sidebar-shortcut"]{
  margin-left:auto;min-width:20px;height:18px;padding:0 5px;border-radius:4px;
  border:1px solid var(--sb-border);display:inline-flex;align-items:center;justify-content:center;
  font:500 10px/1 var(--biu-font-mono, ui-monospace, monospace);color:var(--sb-muted);flex:none;
}
[data-biu="sidebar-status-dot"],[data-biu="sidebar-color-dot"]{
  width:7px;height:7px;border-radius:999px;flex:none;margin:0 4px;
}
[data-biu="sidebar-status-dot"][data-status="online"]{background:#22c55e}
[data-biu="sidebar-status-dot"][data-status="busy"]{background:#f59e0b}
[data-biu="sidebar-status-dot"][data-status="away"]{background:#94a3b8}
[data-biu="sidebar-status-dot"][data-status="offline"]{background:rgba(128,128,128,.36)}

[data-biu="sidebar-resize-handle"]{
  position:absolute;top:0;right:-2px;bottom:0;width:5px;z-index:10;
  cursor:col-resize;background:transparent;transition:background-color 140ms ease;
}
[data-biu="sidebar-resize-handle"]:hover,
[data-biu="sidebar"][data-resizing] [data-biu="sidebar-resize-handle"]{
  background:var(--biu-color-focus, rgba(0,96,226,.45));
}
[data-biu="sidebar"][data-variant="inset"]{border-right:0;background:transparent}
[data-biu="sidebar"][data-variant="floating"]{
  border:0;border-radius:12px;background:var(--sb-surface);
  box-shadow:0 0 0 .5px rgba(20,20,22,.1),0 4px 16px -4px rgba(20,20,22,.08);
}

[data-biu="sidebar-header"]{
  position:relative;
  display:flex;align-items:center;justify-content:space-between;gap:6px;
  min-height:48px;padding:9px 12px 8px 10px;border-bottom:1px solid var(--sb-border);flex:none;
}
[data-biu="sidebar"][data-collapsed] [data-biu="sidebar-header"]{justify-content:center;padding:9px 8px 8px}
[data-biu="sidebar-brand"]{flex:1;min-width:0;overflow:hidden}
[data-biu="sidebar-logo-slot"]{
  display:grid;place-items:center;width:30px;height:30px;overflow:hidden;pointer-events:none;
  transition:opacity 140ms ease;
}
[data-biu="sidebar-logo"]{
  width:22px;height:22px;border-radius:6px;flex:none;
  background:var(--biu-color-primary, #171719);color:var(--biu-color-on-primary, #fff);
  display:grid;place-items:center;font-size:11px;font-weight:650;line-height:1;
}
[data-biu="sidebar-workspace-btn"],[data-biu="sidebar-workspace-static"]{
  flex:1;min-width:0;height:30px;padding:0 6px;border:0;border-radius:8px;
  background:transparent;color:var(--sb-fg);font:inherit;font-weight:580;
  display:flex;align-items:center;gap:8px;text-align:left;
}
[data-biu="sidebar-workspace-btn"]{cursor:pointer;transition:background-color 140ms ease}
[data-biu="sidebar-workspace-btn"]:hover{background:var(--sb-hover)}
[data-biu="sidebar-workspace-btn"]:focus-visible{outline:2px solid var(--sb-focus);outline-offset:-1px}
[data-biu="sidebar-workspace-name"]{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px}
[data-biu="sidebar-ws-chev"]{width:13px;height:13px;flex:none;color:var(--sb-muted);opacity:.78}
[data-biu="sidebar-account-btn"] [data-biu="sidebar-ws-chev"]{width:20px;height:20px;padding:3.5px;box-sizing:border-box}

[data-biu="sidebar-rail-expand"]{
  position:absolute;inset:0;margin:auto;width:30px;height:30px;padding:0;border:0;border-radius:8px;
  background:transparent;color:var(--sb-fg);display:grid;place-items:center;cursor:pointer;
  opacity:0;transition:opacity 140ms ease,background-color 140ms ease,transform 120ms ease;
}
[data-biu="sidebar-rail-expand"] svg{width:15px;height:15px}
[data-biu="sidebar-rail-expand"]:hover{background:var(--sb-hover)}
[data-biu="sidebar-rail-expand"]:active{transform:scale(.93)}
[data-biu="sidebar-rail-expand"]:focus-visible{outline:2px solid var(--sb-focus);outline-offset:1px;opacity:1}
[data-biu="sidebar-rail-expand"][data-always-visible]{opacity:1}
[data-biu="sidebar"][data-collapsed][data-collapse-mode="rail"]:not([data-collapsing]):hover [data-biu="sidebar-rail-expand"]{opacity:1}
[data-biu="sidebar"][data-collapsed][data-collapse-mode="rail"]:not([data-collapsing]):hover [data-biu="sidebar-logo-slot"],
[data-biu="sidebar"][data-collapsed][data-collapse-mode="rail"] [data-biu="sidebar-header"]:has([data-biu="sidebar-rail-expand"]:focus-visible) [data-biu="sidebar-logo-slot"]{opacity:0}

[data-biu="sidebar-search-rail-btn"]{
  width:32px;height:32px;margin:0 auto;padding:0;border:0;border-radius:8px;
  background:transparent;color:var(--sb-muted);display:grid;place-items:center;cursor:pointer;
  transition:background-color 140ms ease,color 140ms ease;
}
[data-biu="sidebar-search-rail-btn"]:hover{background:var(--sb-hover);color:var(--sb-fg)}
[data-biu="sidebar-search-rail-btn"]:focus-visible{outline:2px solid var(--sb-focus);outline-offset:-1px}
[data-biu="sidebar-search-rail-btn"] svg{width:15px;height:15px}

[data-biu="sidebar-promo-deck"]{position:relative;margin-bottom:8px}
[data-biu="sidebar-promo-deck"][data-stacked]{padding-top:10px}
[data-biu="sidebar-promo-back"]{
  position:absolute;top:0;left:8px;right:8px;height:24px;padding:3px 10px 0;
  border-radius:9px 9px 0 0;border:1px solid var(--sb-border);border-bottom:0;
  background:var(--sb-bg);color:var(--sb-muted);font-size:9.5px;font-weight:650;
  letter-spacing:.04em;text-transform:uppercase;opacity:.75;overflow:hidden;
}
[data-biu="sidebar-promo-card"]{
  position:relative;z-index:1;padding:10px 11px;border-radius:10px;
  border:1px solid var(--sb-border);background:var(--sb-surface);
  display:grid;gap:4px;box-shadow:0 1px 2px rgba(0,0,0,.04);
}
[data-biu="sidebar-promo-top"]{display:flex;align-items:center;justify-content:space-between;gap:6px}
[data-biu="sidebar-promo-eyebrow"]{
  font-size:9.5px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--sb-muted);
}
[data-biu="sidebar-promo-dismiss"]{
  width:18px;height:18px;padding:0;border:0;border-radius:5px;background:transparent;
  color:var(--sb-muted);display:grid;place-items:center;font-size:14px;line-height:1;cursor:pointer;
}
[data-biu="sidebar-promo-dismiss"]:hover{background:var(--sb-hover);color:var(--sb-fg)}
[data-biu="sidebar-promo-title"]{font-size:12px;font-weight:560;line-height:1.4;color:var(--sb-fg)}
[data-biu="sidebar-promo-link"]{
  justify-self:start;padding:0;border:0;background:transparent;color:var(--sb-muted);
  font-family:inherit;font-size:11.5px;font-weight:500;line-height:1.4;display:inline-flex;align-items:center;gap:3px;cursor:pointer;
}
[data-biu="sidebar-promo-link"]:hover{color:var(--sb-fg)}

[data-biu="sidebar-account-btn"]{
  width:100%;height:38px;padding:0 6px;border:0;border-radius:9px;background:transparent;
  color:var(--sb-fg);font:inherit;display:flex;align-items:center;gap:8px;cursor:pointer;
  text-align:left;transition:background-color 140ms ease;
}
[data-biu="sidebar-account-btn"]:hover{background:var(--sb-hover)}
[data-biu="sidebar-account-btn"]:focus-visible{outline:2px solid var(--sb-focus);outline-offset:-1px}
[data-biu="sidebar"][data-collapsed] [data-biu="sidebar-account-btn"]{
  width:34px;height:34px;padding:0;justify-content:center;
}
[data-biu="sidebar-account-copy"]{flex:1;min-width:0;display:grid;line-height:1.25}
[data-biu="sidebar-account-name"]{font-size:12.5px;font-weight:560;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
[data-biu="sidebar-account-email"]{font-size:11px;color:var(--sb-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
[data-biu="sidebar-account-menu-head"]{display:flex;align-items:center;gap:10px;padding:2px 0}
[data-biu="sidebar-account-menu-meta"]{flex:1;min-width:0;display:grid;gap:1px}
[data-biu="sidebar-account-menu-row"]{display:flex;align-items:center;gap:6px}
[data-biu="sidebar-account-menu-meta"] strong{font-size:13px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
[data-biu="sidebar-account-menu-meta"] > span{font-size:11.5px;opacity:.64;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
[data-biu="sidebar-account-badge"]{
  padding:1px 6px;border-radius:999px;background:rgba(128,128,128,.16);font-size:10px;font-weight:650;line-height:15px;
}
[data-biu="sidebar-custom-footer"]{width:100%}
[data-biu="sidebar"][data-collapsed] [data-biu="sidebar-custom-footer"]{display:flex;justify-content:center}

[data-biu="sidebar-toggle"]{
  display:grid;place-items:center;width:28px;height:28px;flex:none;padding:0;border:0;
  border-radius:7px;background:transparent;color:var(--sb-muted);cursor:pointer;
  transition:background-color 140ms ease,color 140ms ease,transform 120ms ease;
}
[data-biu="sidebar-toggle"]:hover{background:var(--sb-hover);color:var(--sb-fg)}
[data-biu="sidebar-toggle"]:active{transform:scale(.93)}
[data-biu="sidebar-toggle"]:focus-visible{outline:2px solid var(--sb-focus);outline-offset:1px}
[data-biu="sidebar-toggle"] svg{width:15px;height:15px}

[data-biu="sidebar-nav"]{
  position:relative;
  padding:8px;display:flex;flex-direction:column;gap:12px;
}
[data-biu="sidebar-highlight"]{
  position:absolute;top:0;left:0;z-index:0;border-radius:8px;
  background:var(--sb-hover);pointer-events:none;opacity:0;
}
[data-biu="sidebar-highlight"][data-visible]{opacity:1}
[data-biu="sidebar-highlight"][data-ready]{
  transition:transform var(--biu-duration-base, 200ms) var(--biu-ease-out, cubic-bezier(.22,1,.36,1)),
             width var(--biu-duration-base, 200ms) var(--biu-ease-out, cubic-bezier(.22,1,.36,1)),
             height var(--biu-duration-base, 200ms) var(--biu-ease-out, cubic-bezier(.22,1,.36,1)),
             opacity 110ms ease;
}
[data-biu="sidebar-active-pill"]{
  position:absolute;top:0;left:0;z-index:0;border-radius:8px;
  background:var(--sb-surface);
  box-shadow:0 0 0 .5px rgba(20,20,22,.09),0 1px 2.5px rgba(20,20,22,.06);
  pointer-events:none;opacity:0;
}
[data-biu="sidebar"][data-variant="floating"] [data-biu="sidebar-active-pill"]{
  background:rgba(20,20,22,.06);box-shadow:none;
}
[data-biu="sidebar-active-pill"][data-visible]{opacity:1}
[data-biu="sidebar-active-pill"][data-ready]{
  transition:transform 240ms cubic-bezier(.22,1,.36,1),
             width 240ms cubic-bezier(.22,1,.36,1),
             height 240ms cubic-bezier(.22,1,.36,1),
             opacity 140ms ease;
}

[data-biu="sidebar-group"]{display:flex;flex-direction:column;gap:2px}
[data-biu="sidebar-group-label"],[data-biu="sidebar-group-btn"]{
  display:flex;align-items:center;justify-content:flex-start;gap:5px;
  padding:4px 0;border:0;border-radius:6px;background:transparent;
  font-size:10.5px;font-weight:650;letter-spacing:.05em;text-transform:uppercase;
  color:var(--sb-muted);text-align:left;user-select:none;
}
[data-biu="sidebar-group-btn"]{cursor:pointer}
[data-biu="sidebar-group-btn"]:hover{color:var(--sb-fg)}
[data-biu="sidebar-chevron"]{
  width:13px;height:13px;transition:transform 260ms cubic-bezier(.4,0,.2,1);
}
[data-biu="sidebar-group-btn"][aria-expanded="false"] [data-biu="sidebar-chevron"]{transform:rotate(-90deg)}
[data-biu="sidebar-group-panel"],[data-biu="sidebar-sub-panel"]{
  display:grid;grid-template-rows:0fr;
  transition:grid-template-rows 200ms cubic-bezier(.22,1,.36,1);
}
[data-biu="sidebar-group-panel"][data-open],[data-biu="sidebar-sub-panel"][data-open]{grid-template-rows:1fr}
[data-biu="sidebar-group-inner"]{min-height:0;overflow:hidden;display:flex;flex-direction:column;gap:2px}
[data-biu="sidebar-sub-inner"]{
  min-height:0;overflow:hidden;display:flex;flex-direction:column;gap:2px;
  margin:2px 0 2px 15px;padding-left:10px;border-left:1px solid var(--sb-border);
}

[data-biu="sidebar-node"]{display:flex;flex-direction:column}
[data-biu="sidebar-item"],[data-biu="sidebar-sub-item"]{
  position:relative;z-index:1;display:flex;align-items:center;gap:8px;width:100%;
  min-height:32px;padding:6px 8px;border:0;border-radius:8px;background:transparent;
  color:var(--sb-muted);font:inherit;font-weight:450;text-align:left;text-decoration:none;
  cursor:pointer;white-space:nowrap;
  transition:color 140ms ease;
}
[data-biu="sidebar-sub-item"]{min-height:28px;padding:4px 8px;font-size:12.5px}
[data-biu="sidebar"][data-collapsed] [data-biu="sidebar-item"]{justify-content:center;padding:6px 0}
[data-biu="sidebar-item"]:hover:not([data-disabled]),
[data-biu="sidebar-sub-item"]:hover:not([data-disabled]){color:var(--sb-fg)}
[data-biu="sidebar-item"]:focus-visible,[data-biu="sidebar-sub-item"]:focus-visible{
  outline:2px solid var(--sb-focus);outline-offset:-2px;
}
[data-biu="sidebar-item"][data-active],[data-biu="sidebar-sub-item"][data-active]{
  color:var(--sb-fg);font-weight:560;
}
[data-biu="sidebar-item"][data-disabled],[data-biu="sidebar-sub-item"][data-disabled]{opacity:.42;cursor:default}

[data-biu="sidebar-icon"]{display:grid;place-items:center;width:16px;height:16px;flex:none;opacity:.76}
[data-biu="sidebar-item"][data-active] [data-biu="sidebar-icon"]{opacity:1}
[data-biu="sidebar-icon"] svg{width:15px;height:15px}
[data-biu="sidebar-sub-chevron"]{
  width:20px;height:20px;padding:3.5px;box-sizing:border-box;flex:none;opacity:.55;margin-left:auto;
  transition:transform 260ms cubic-bezier(.4,0,.2,1);
}
[data-biu="sidebar-sub-chevron"][data-open]{transform:rotate(90deg);opacity:.85}
[data-biu="sidebar-monogram"]{
  display:grid;place-items:center;width:20px;height:20px;border-radius:5px;
  background:rgba(20,20,22,.06);font-size:11px;font-weight:600;
}
[data-biu="sidebar-label"]{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis}
[data-biu="sidebar-badge"]{
  margin-left:auto;min-width:20px;height:18px;padding:0 5px;border-radius:999px;
  display:inline-flex;align-items:center;justify-content:center;flex:none;
  background:rgba(20,20,22,.07);color:var(--sb-muted);
  font-size:10.5px;font-weight:600;line-height:1;font-variant-numeric:tabular-nums;
}
[data-biu="sidebar-item"][data-active] [data-biu="sidebar-badge"]{color:var(--sb-fg)}

[data-biu="sidebar-footer"]{padding:10px;border-top:1px solid var(--sb-border);flex:none}
[data-biu="sidebar"][data-collapsed] [data-biu="sidebar-footer"]{display:flex;justify-content:center;padding:10px 6px}

[data-biu="sidebar-rail-positioner"]{z-index:1000}
[data-biu="sidebar-rail-submenu"]{
  box-sizing:border-box;width:180px;max-width:var(--available-width);max-height:var(--available-height);
  display:flex;flex-direction:column;overflow:hidden;border-radius:var(--biu-radius-panel, 12px);outline:0;
  background:var(--sb-surface);color:var(--sb-fg);
  box-shadow:var(--biu-shadow-popup, 0 0 0 .5px rgba(0,0,0,.1),0 14px 34px -8px rgba(0,0,0,.18),0 4px 10px -3px rgba(0,0,0,.08));
}
[data-slot="sidebar-rail-submenu-scroll"]{flex:0 1 auto;min-height:0;max-height:100%;display:flex;flex-direction:column}
[data-slot="sidebar-rail-submenu-scroll"] [data-biu="scroll-viewport"]{flex:1;min-height:0}
[data-biu="sidebar-rail-submenu-inner"]{padding:4px;display:flex;flex-direction:column;gap:2px}
[data-biu="sidebar-rail-submenu-title"]{padding:4px 8px;font-size:11px;font-weight:650;color:var(--sb-muted)}
[data-biu="sidebar-rail-submenu"] [data-biu="sidebar-sub-item"]:is([data-active],:hover:not([data-disabled])){background:var(--sb-hover)}

[data-biu="sidebar-rail-tip"]{
  position:fixed;z-index:80;transform:translateY(-50%);
  display:inline-flex;align-items:center;gap:6px;padding:5px 9px;border-radius:8px;
  background:#17171a;color:#fff;font-size:12px;font-weight:500;line-height:16px;
  white-space:nowrap;pointer-events:none;box-shadow:0 8px 20px -6px rgba(0,0,0,.35);
  animation:biu-rail-tip-in 150ms cubic-bezier(.22,1,.36,1) both;
}
[data-biu="sidebar-rail-tip"] small{
  padding:0 5px;border-radius:999px;background:rgba(255,255,255,.16);font-size:10.5px;
}
@keyframes biu-rail-tip-in{
  from{opacity:0;transform:translateY(-50%) translateX(-4px) scale(.96)}
  to{opacity:1;transform:translateY(-50%) translateX(0) scale(1)}
}

@media(prefers-reduced-motion:reduce){
  [data-biu="sidebar"],[data-biu="sidebar-highlight"],[data-biu="sidebar-active-pill"],
  [data-biu="sidebar-group-panel"],[data-biu="sidebar-sub-panel"],
  [data-biu="sidebar-chevron"],[data-biu="sidebar-sub-chevron"]{transition:none!important}
  [data-biu="sidebar-rail-tip"]{animation:none!important}
}
}
`;
