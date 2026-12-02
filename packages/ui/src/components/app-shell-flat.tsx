'use client';
import React, {
  memo,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { Avatar } from './avatar';
import { Button } from './button';
import { CommandMenu, type CommandGroup } from './command-menu';
import { Dialog } from './dialog';
import { DropdownMenu, type DropdownMenuItem } from './dropdown-menu';
import { EmptyState } from './empty-state';
import { IconButton } from './icon-button';
import { ScrollArea } from './scroll-area';
import { Tooltip } from './tooltip';

export type AppShellNavItem = {
  id: string;
  label: string;
  icon?: ReactNode;
  badge?: string | number;
  shortcut?: string;
};

export type AppShellNavGroup = {
  id: string;
  label: string;
  /** Allows users to fold and unfold this sidebar group. Defaults to `false`. */
  collapsible?: boolean;
  /** Initial expanded state when `collapsible` is `true`. Defaults to `true`. */
  defaultOpen?: boolean;
  /** Optional compact counter or status shown beside the group heading. */
  badge?: string | number;
  /** Optional trailing action control rendered on the right of the group heading (e.g. a `+` button). */
  action?: ReactNode;
  items: readonly AppShellNavItem[];
};

export type AppShellPromoCard = {
  id: string;
  eyebrow: string;
  title: string;
  linkLabel?: string;
};

export type AppShellSetupStep = {
  id: string;
  group: string;
  label: string;
  done?: boolean;
  disabled?: boolean;
};

export type AppShellToolItem = {
  id: string;
  label: string;
  shortcut?: string;
  icon?: ReactNode;
};

export type AppShellSuggestedItem = {
  id: string;
  monogram: string;
  title: string;
  domain: string;
  summary?: string;
};

export type AppShellUser = {
  name: string;
  email?: string;
  avatar?: string;
};

export type AppShellFlatLabels = {
  skipToContent?: string;
  searchPlaceholder: string;
  commandDialogTitle: string;
  mainMenuAria: string;
  projectsHeading: string;
  collapseSidebar: string;
  expandSidebar: string;
  openSidebar: string;
  share: string;
  more: string;
  workspaceAria: string;
  newTab: string;
  closeTab: (title: string) => string;
  closeWorkspace: string;
  openWorkspace: string;
  urlPlaceholder: string;
  toolsHeading: string;
  suggestedHeading: string;
  moreForTool: (label: string) => string;
  gettingStarted: string;
  doneProgress: (pct: number) => string;
  greatStart: string;
  allDone: string;
  dismissPromo: string;
  resizeSidebar: string;
  resizeWorkspace: string;
  emptyTitle: string;
  emptyDescription: string;
};

export type AppShellLayout = 'flat' | 'inset';

export type AppShellCollapseMode = 'rail' | 'hide';

export type AppShellTopBarContext = {
  /** Whether the left sidebar is currently collapsed (rail or hidden). */
  sidebarCollapsed: boolean;
  /** Toggles the left sidebar collapsed state. */
  toggleSidebar: () => void;
  /** Sets the left sidebar collapsed state explicitly. */
  setSidebarCollapsed: (collapsed: boolean) => void;
  /** Width of the persistent primary `rail` in pixels (`0` when `rail` is omitted). */
  railWidth: number;
  /** Current expanded width of the left sidebar in pixels (tracks live drag-resize). */
  sidebarWidth: number;
  /** Whether the right workspace panel is currently open. */
  workspaceOpen: boolean;
  /** Toggles the right workspace panel open/closed. */
  toggleWorkspace: () => void;
  /** Opens the built-in ⌘K Command Menu dialog. */
  openSearch: () => void;
  /** True while the user is actively drag-resizing the left sidebar divider. */
  resizing: boolean;
};

export type AppShellFlatProps = {
  /** Shell geometry: `'flat'` (edge-to-edge hairlines) or `'inset'` (rounded floating cards on subtle canvas). */
  layout?: AppShellLayout;
  /** How the left sidebar collapses: `'rail'` shrinks to a `48px` icon rail (default); `'hide'` slides cleanly to `0px`. */
  sidebarCollapseMode?: AppShellCollapseMode;
  /** Optional full-width top chrome / tab strip rendered above the workspace panes. Pass a render function to receive `sidebarCollapsed`, `toggleSidebar`, `railWidth`, `sidebarWidth`, and `resizing` for lockstep tab alignment. */
  topBar?: ReactNode | ((ctx: AppShellTopBarContext) => ReactNode);
  /** Optional full-width slim status bar rendered below the workspace panes. */
  bottomBar?: ReactNode;
  /** Optional persistent far-left primary icon rail for dual-rail shells (stays visible when the secondary sidebar collapses in `'hide'` mode). */
  rail?: ReactNode;
  /** Width of the persistent primary `rail` in pixels. Defaults to `52`. */
  railWidth?: number;
  /** Custom header inside the left sidebar replacing the default workspace switcher, or `false` to omit. */
  sidebarHeader?: ReactNode | false;
  /** Whether to show the `Search… ⌘K` button inside the left sidebar. Defaults to `true`. */
  sidebarSearch?: boolean;
  /** Initial expanded width of the left sidebar in pixels. Defaults to `264`. */
  sidebarWidth?: number;
  /** Initial expanded width of the right workspace panel in pixels. Defaults to `356`. */
  workspaceWidth?: number;
  /** Workspace name shown in the top-left switcher. Defaults to `'Acme'`. */
  workspace?: string;
  /** Signed-in user rendered in the sidebar footer. */
  user?: AppShellUser;
  /** Primary navigation items above Projects / groups. */
  nav?: readonly AppShellNavItem[];
  /** Multi-section sidebar groups rendered below `nav` (replaces `projects` when provided). */
  groups?: readonly AppShellNavGroup[];
  /** Project folder entries rendered under the Projects heading when `groups` is not provided. */
  projects?: readonly string[];
  /** Custom footer rendered at the bottom of the left sidebar instead of the default account menu. Pass a render function `({ collapsed }) => ...` to adapt to the 48px icon rail, or `false` to hide. */
  sidebarFooter?: ReactNode | ((state: { collapsed: boolean }) => ReactNode) | false;
  /** Removes default `24px` padding and outer scroll wrapper on `<main>` so inner split panes (e.g. `ResizablePanelGroup`) fit edge-to-edge. */
  flushMain?: boolean;
  /** Controlled active navigation or project id. */
  active?: string;
  /** Uncontrolled initial active id. Defaults to `'new-chat'`. */
  defaultActive?: string;
  /** Fired when a navigation item or project is selected. */
  onNavigate?: (id: string) => void;
  /** Optional custom header override, or `false` to hide the main pane header bar. */
  header?: { title: ReactNode; actions?: ReactNode } | false;
  /** Main scrollable page content; defaults to a centered bare `<EmptyState />`. */
  children?: ReactNode;
  /** Stacked announcement cards pinned above the setup guide. Pass `[]` to hide. */
  promos?: readonly AppShellPromoCard[];
  /** Checklist items powering the interactive Getting started card. Pass `[]` to hide. */
  setupSteps?: readonly AppShellSetupStep[];
  /** Tools shown in the right workspace New tab view. */
  tools?: readonly AppShellToolItem[];
  /** Suggested source links shown in the right workspace New tab view. */
  suggested?: readonly AppShellSuggestedItem[];
  /** Custom content rendered directly inside the right work area instead of the default tabbed tools/sources view; pass `false` to omit the right workspace panel and its reopen button entirely. */
  panel?: ReactNode | false;
  /** Title shown in the right work area header when `panel` is provided. Defaults to `'Workspace'`. */
  panelTitle?: string;
  /** Controlled sidebar collapsed state (icon rail). */
  sidebarCollapsed?: boolean;
  /** Uncontrolled initial sidebar collapsed state. */
  defaultSidebarCollapsed?: boolean;
  onSidebarCollapsedChange?: (collapsed: boolean) => void;
  /** Controlled right workspace panel open state. */
  workspaceOpen?: boolean;
  /** Uncontrolled initial right workspace panel open state. Defaults to `true`. */
  defaultWorkspaceOpen?: boolean;
  onWorkspaceOpenChange?: (open: boolean) => void;
  /** Increment to reveal the right workspace panel on narrow screens. */
  workspaceOpenRequest?: number;
  /** Fired when an internal shell action runs (workspace menu, user menu, share, changelog, etc.). */
  onAction?: (action: string) => void;
  /** Localized UI labels. */
  labels?: Partial<AppShellFlatLabels>;
  className?: string;
  style?: CSSProperties;
};

type WorkspaceTab = {
  id: string;
  kind: 'new' | 'terminal' | 'browser' | 'notes' | 'doc';
  title: string;
  url?: string;
  summary?: string;
};

const DEFAULT_LABELS: AppShellFlatLabels = {
  skipToContent: 'Skip to content',
  searchPlaceholder: 'Search…',
  commandDialogTitle: 'Command menu',
  mainMenuAria: 'Main menu',
  projectsHeading: 'Projects',
  collapseSidebar: 'Collapse sidebar',
  expandSidebar: 'Expand sidebar',
  openSidebar: 'Open sidebar',
  share: 'Share',
  more: 'More',
  workspaceAria: 'Workspace',
  newTab: 'New tab',
  closeTab: (title) => `Close ${title}`,
  closeWorkspace: 'Close workspace',
  openWorkspace: 'Open workspace',
  urlPlaceholder: 'Search or enter URL',
  toolsHeading: 'Tools',
  suggestedHeading: 'Suggested',
  moreForTool: (label) => `More for ${label}`,
  gettingStarted: 'Getting started',
  doneProgress: (pct) => `${pct}% done`,
  greatStart: 'Great start!',
  allDone: 'All set!',
  dismissPromo: 'Dismiss',
  resizeSidebar: 'Resize sidebar',
  resizeWorkspace: 'Resize workspace',
  emptyTitle: 'Your page goes here',
  emptyDescription:
    'The flat shell brings both sidebars and the scroll container – put any screen inside.',
};

const Svg = ({
  d,
  size = 15,
  strokeWidth = 1.65,
  viewBox = '0 0 16 16',
}: {
  d: string | ReactNode;
  size?: number;
  strokeWidth?: number;
  viewBox?: string;
}) => (
  <svg
    width={size}
    height={size}
    viewBox={viewBox}
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    style={{ display: 'block', flex: 'none' }}
    aria-hidden="true"
  >
    {typeof d === 'string' ? <path d={d} /> : d}
  </svg>
);

const FlagBadge = ({ code }: { code: 'en' | 'de' | 'fr' | 'es' }) => {
  if (code === 'de') {
    return (
      <svg width="16" height="11" viewBox="0 0 16 11" style={{ display: 'block', borderRadius: 2.5 }} aria-hidden="true">
        <rect width="16" height="3.67" fill="#18181b" />
        <rect y="3.67" width="16" height="3.67" fill="#dc2626" />
        <rect y="7.33" width="16" height="3.67" fill="#facc15" />
      </svg>
    );
  }
  if (code === 'fr') {
    return (
      <svg width="16" height="11" viewBox="0 0 16 11" style={{ display: 'block', borderRadius: 2.5 }} aria-hidden="true">
        <rect width="5.33" height="11" fill="#1d4ed8" />
        <rect x="5.33" width="5.34" height="11" fill="#f8fafc" />
        <rect x="10.67" width="5.33" height="11" fill="#dc2626" />
      </svg>
    );
  }
  if (code === 'es') {
    return (
      <svg width="16" height="11" viewBox="0 0 16 11" style={{ display: 'block', borderRadius: 2.5 }} aria-hidden="true">
        <rect width="16" height="2.75" fill="#dc2626" />
        <rect y="2.75" width="16" height="5.5" fill="#facc15" />
        <rect y="8.25" width="16" height="2.75" fill="#dc2626" />
      </svg>
    );
  }
  return (
    <svg width="16" height="11" viewBox="0 0 16 11" style={{ display: 'block', borderRadius: 2.5 }} aria-hidden="true">
      <rect width="16" height="11" fill="#1d4ed8" />
      <path d="M0 0l16 11M16 0L0 11" stroke="#fff" strokeWidth="2.2" />
      <path d="M0 0l16 11M16 0L0 11" stroke="#dc2626" strokeWidth="1" />
      <path d="M8 0v11M0 5.5h16" stroke="#fff" strokeWidth="3.2" />
      <path d="M8 0v11M0 5.5h16" stroke="#dc2626" strokeWidth="1.8" />
    </svg>
  );
};

const Icons = {
  newChat: (
    <Svg
      size={15.5}
      strokeWidth={1.55}
      d={
        <>
          <path d="M13 8.6v3.1A1.8 1.8 0 0 1 11.2 13.5H4.3A1.8 1.8 0 0 1 2.5 11.7V4.8A1.8 1.8 0 0 1 4.3 3H7.4" />
          <path d="M11.6 2.3a1.2 1.2 0 0 1 1.7 1.7L8.2 9.1 6 9.6l.5-2.2 5.1-5.1Z" />
        </>
      }
    />
  ),
  folders: (
    <Svg
      size={15.5}
      strokeWidth={1.55}
      d="M2.2 4.6A1.4 1.4 0 0 1 3.6 3.2h2.5l1.3 1.4h5a1.4 1.4 0 0 1 1.4 1.4v5.7a1.4 1.4 0 0 1-1.4 1.4H3.6a1.4 1.4 0 0 1-1.4-1.4V4.6Z"
    />
  ),
  integrations: (
    <Svg
      size={15.5}
      strokeWidth={1.55}
      d={
        <>
          <rect x="2.3" y="2.3" width="4.6" height="4.6" rx="1.1" />
          <rect x="9.1" y="2.3" width="4.6" height="4.6" rx="1.1" />
          <rect x="2.3" y="9.1" width="4.6" height="4.6" rx="1.1" />
          <circle cx="11.4" cy="11.4" r="2.3" />
        </>
      }
    />
  ),
  project: (
    <Svg
      size={15.5}
      strokeWidth={1.55}
      d={
        <>
          <path d="M2.2 4.6A1.4 1.4 0 0 1 3.6 3.2h2.4l1.3 1.4h5.1a1.4 1.4 0 0 1 1.4 1.4v5.6a1.4 1.4 0 0 1-1.4 1.4H3.6a1.4 1.4 0 0 1-1.4-1.4V4.6Z" />
          <path d="M5.5 8.8h5" />
        </>
      }
    />
  ),
  sidebarLeft: (
    <Svg
      size={15.5}
      strokeWidth={1.5}
      d={
        <>
          <rect x="2" y="2.5" width="12" height="11" rx="2" />
          <path d="M6 2.5v11" />
        </>
      }
    />
  ),
  sidebarRight: (
    <Svg
      size={15.5}
      strokeWidth={1.5}
      d={
        <>
          <rect x="2" y="2.5" width="12" height="11" rx="2" />
          <path d="M10 2.5v11" />
        </>
      }
    />
  ),
  search: (
    <Svg
      size={14}
      strokeWidth={1.7}
      d={
        <>
          <circle cx="7.1" cy="7.1" r="4.3" />
          <path d="m10.4 10.4 3 3" />
        </>
      }
    />
  ),
  chevronDown: (
    <Svg size={13} strokeWidth={1.9} viewBox="0 0 24 24" d="m6 9 6 6 6-6" />
  ),
  chevronRight: (
    <Svg size={13} strokeWidth={1.85} viewBox="0 0 24 24" d="m9 6 6 6-6 6" />
  ),
  arrowUpRight: (
    <Svg
      size={14}
      strokeWidth={1.9}
      viewBox="0 0 24 24"
      d={
        <>
          <path d="M7 17 17 7" />
          <path d="M9 7h8v8" />
        </>
      }
    />
  ),
  share: (
    <Svg
      size={15.5}
      strokeWidth={1.55}
      d={
        <>
          <circle cx="11.8" cy="3.8" r="1.6" />
          <circle cx="4.2" cy="8" r="1.6" />
          <circle cx="11.8" cy="12.2" r="1.6" />
          <path d="m5.6 7.2 4.7-2.6M5.6 8.8l4.7 2.6" />
        </>
      }
    />
  ),
  more: (
    <Svg
      size={15}
      strokeWidth={1.6}
      d={
        <>
          <circle cx="3.5" cy="8" r="1" fill="currentColor" stroke="none" />
          <circle cx="8" cy="8" r="1" fill="currentColor" stroke="none" />
          <circle cx="12.5" cy="8" r="1" fill="currentColor" stroke="none" />
        </>
      }
    />
  ),
  globe: (
    <Svg
      size={14}
      strokeWidth={1.6}
      d={
        <>
          <circle cx="8" cy="8" r="5.6" />
          <path d="M2.6 8h10.8M8 2.4c1.6 1.5 2.4 3.4 2.4 5.6S9.6 12.1 8 13.6C6.4 12.1 5.6 10.2 5.6 8S6.4 3.9 8 2.4Z" />
        </>
      }
    />
  ),
  terminal: (
    <Svg
      size={14.5}
      strokeWidth={1.6}
      d={
        <>
          <rect x="2" y="2.8" width="12" height="10.4" rx="2" />
          <path d="m5 6.3 2 1.8-2 1.8M8.4 9.9h2.6" />
        </>
      }
    />
  ),
  notes: (
    <Svg
      size={14.5}
      strokeWidth={1.6}
      d={
        <>
          <rect x="2.6" y="2.2" width="10.8" height="11.6" rx="1.8" />
          <path d="M5.4 6h5.2M5.4 8.7h5.2M5.4 11.3h3.2" />
        </>
      }
    />
  ),
  doc: (
    <Svg
      size={14}
      strokeWidth={1.6}
      d={
        <>
          <path d="M9.6 2.4H4.8a1.4 1.4 0 0 0-1.4 1.4v8.4a1.4 1.4 0 0 0 1.4 1.4h6.4a1.4 1.4 0 0 0 1.4-1.4V5.4Z" />
          <path d="M9.4 2.4v3h3" />
        </>
      }
    />
  ),
  plus: <Svg size={14} strokeWidth={1.7} d="M8 3.2v9.6M3.2 8h9.6" />,
  close12: <Svg size={12} strokeWidth={1.9} d="m4 4 8 8m0-8-8 8" />,
  close10: <Svg size={10} strokeWidth={2.15} d="m3.5 3.5 9 9m0-9-9 9" />,

  /* Account & Workspace Menu Icons (15×15, stroke 1.5) */
  language: (
    <Svg
      size={15}
      strokeWidth={1.5}
      d={
        <>
          <path d="M2.5 4.2h6.4M5.7 2.5v1.7M3.4 4.2c.5 2.4 2 4.3 4.2 5.4M7.7 4.2C7.1 6.7 5.3 8.8 2.8 10" />
          <path d="m8.6 13.5 2.4-6.2 2.4 6.2M9.4 11.4h3.2" />
        </>
      }
    />
  ),
  palette: (
    <Svg
      size={15}
      strokeWidth={1.5}
      d={
        <>
          <path d="M8 2.2a5.8 5.8 0 1 0 0 11.6c.9 0 1.5-.6 1.5-1.3 0-.4-.1-.7-.3-1-.2-.2-.3-.5-.3-.8 0-.7.6-1.2 1.3-1.2h1.4a2.2 2.2 0 0 0 2.2-2.2c0-2.9-2.6-5.1-5.8-5.1Z" />
          <circle cx="5.2" cy="7.2" r=".6" fill="currentColor" stroke="none" />
          <circle cx="7.4" cy="5.1" r=".6" fill="currentColor" stroke="none" />
          <circle cx="10.3" cy="5.6" r=".6" fill="currentColor" stroke="none" />
        </>
      }
    />
  ),
  plug: (
    <Svg
      size={15}
      strokeWidth={1.5}
      d={
        <>
          <path d="M6.2 2.5v3M9.8 2.5v3M4.5 5.5h7v2.4a3.5 3.5 0 0 1-7 0V5.5ZM8 11.4v2.4" />
        </>
      }
    />
  ),
  settings: (
    <Svg
      size={15}
      strokeWidth={1.5}
      d={
        <>
          <circle cx="8" cy="8" r="2.1" />
          <path d="M8 2.2v1.4M8 12.4v1.4M2.2 8h1.4M12.4 8h1.4M3.9 3.9l1 1M11.1 11.1l1 1M12.1 3.9l-1 1M4.9 11.1l-1 1" />
        </>
      }
    />
  ),
  download: (
    <Svg
      size={15}
      strokeWidth={1.5}
      d={
        <>
          <path d="M8 2.6v7.1M5.3 7.2 8 9.9l2.7-2.7" />
          <path d="M2.8 10.8v1.6a1.2 1.2 0 0 0 1.2 1.2h8a1.2 1.2 0 0 0 1.2-1.2v-1.6" />
        </>
      }
    />
  ),
  clock: (
    <Svg
      size={15}
      strokeWidth={1.5}
      d={
        <>
          <circle cx="8" cy="8" r="5.6" />
          <path d="M8 4.8v3.4l2.2 1.4" />
        </>
      }
    />
  ),
  info: (
    <Svg
      size={15}
      strokeWidth={1.5}
      d={
        <>
          <circle cx="8" cy="8" r="5.6" />
          <path d="M8 7.4v3.4M8 5.2h.01" />
        </>
      }
    />
  ),
  logout: (
    <Svg
      size={15}
      strokeWidth={1.5}
      d={
        <>
          <path d="M6.4 13.4H4.1a1.5 1.5 0 0 1-1.5-1.5V4.1a1.5 1.5 0 0 1 1.5-1.5h2.3" />
          <path d="M10.4 5.4 13.2 8l-2.8 2.6M13.1 8H6.3" />
        </>
      }
    />
  ),
  userPlus: (
    <Svg
      size={15}
      strokeWidth={1.5}
      d={
        <>
          <circle cx="6.2" cy="5.2" r="2.3" />
          <path d="M2.4 13.2c.4-2.1 1.8-3.2 3.8-3.2s3.4 1.1 3.8 3.2" />
          <path d="M12.2 5.4v4M10.2 7.4h4" />
        </>
      }
    />
  ),
  analytics: (
    <Svg
      size={15}
      strokeWidth={1.5}
      d={
        <>
          <rect x="2.4" y="2.4" width="11.2" height="11.2" rx="2.2" />
          <path d="M5.4 10.8V8.4M8 10.8V5.6M10.6 10.8V7.2" />
        </>
      }
    />
  ),
  billing: (
    <Svg
      size={15}
      strokeWidth={1.5}
      d={
        <>
          <rect x="2.2" y="3.6" width="11.6" height="8.8" rx="1.8" />
          <path d="M2.2 6.6h11.6M5 9.8h2.4" />
        </>
      }
    />
  ),
  usage: (
    <Svg
      size={15}
      strokeWidth={1.5}
      d={
        <>
          <rect x="2.4" y="2.4" width="11.2" height="11.2" rx="2.2" />
          <path d="m4.8 9.8 2.1-2.4 1.9 1.4 2.4-3.1" />
        </>
      }
    />
  ),
  members: (
    <Svg
      size={15}
      strokeWidth={1.5}
      d={
        <>
          <circle cx="6" cy="5.4" r="2.1" />
          <path d="M2.4 13.1c.4-2 1.7-3 3.6-3s3.2 1 3.6 3" />
          <circle cx="10.7" cy="6.1" r="1.6" />
          <path d="M10.8 10.3c1.3.2 2.3 1 2.7 2.8" />
        </>
      }
    />
  ),
  swap: (
    <Svg
      size={15}
      strokeWidth={1.5}
      d={
        <>
          <path d="M3 5.5h10M10.6 3.2 13 5.5l-2.4 2.3" />
          <path d="M13 10.5H3M5.4 8.2 3 10.5l2.4 2.3" />
        </>
      }
    />
  ),
  book: (
    <Svg
      size={15}
      strokeWidth={1.5}
      d={
        <>
          <path d="M2.8 3.6h4a1.6 1.6 0 0 1 1.6 1.6v7.6a1.4 1.4 0 0 0-1.4-1.2H2.8V3.6Z" />
          <path d="M13.2 3.6h-4A1.6 1.6 0 0 0 7.6 5.2v7.6a1.4 1.4 0 0 1 1.4-1.2h4.2V3.6Z" />
        </>
      }
    />
  ),
  help: (
    <Svg
      size={15}
      strokeWidth={1.5}
      d={
        <>
          <circle cx="8" cy="8" r="5.6" />
          <path d="M6.4 6.2a1.7 1.7 0 0 1 3.2.8c0 1.1-1.6 1.3-1.6 2.3M8 11.4h.01" />
        </>
      }
    />
  ),
  monitor: (
    <Svg
      size={15}
      strokeWidth={1.5}
      d={
        <>
          <rect x="2.2" y="2.8" width="11.6" height="8.2" rx="1.6" />
          <path d="M5.6 13.4h4.8M8 11v2.4" />
        </>
      }
    />
  ),
  sun: (
    <Svg
      size={15}
      strokeWidth={1.5}
      d={
        <>
          <circle cx="8" cy="8" r="2.6" />
          <path d="M8 2.2v1.3M8 12.5v1.3M2.2 8h1.3M12.5 8h1.3M3.9 3.9l.9.9M11.2 11.2l.9.9M12.1 3.9l-.9.9M4.8 11.2l-.9.9" />
        </>
      }
    />
  ),
  moon: (
    <Svg
      size={15}
      strokeWidth={1.5}
      d="M12.7 9.8A5 5 0 0 1 6.2 3.3a5.2 5.2 0 1 0 6.5 6.5Z"
    />
  ),
};

const DEFAULT_NAV: readonly AppShellNavItem[] = [
  { id: 'new-chat', label: 'New chat', icon: Icons.newChat },
  { id: 'folders', label: 'Folders', icon: Icons.folders },
  { id: 'integrations', label: 'Integrations', icon: Icons.integrations },
];

const DEFAULT_PROJECTS: readonly string[] = [
  'Q3 Campaign',
  'Brand assets',
  'Hiring',
  'Research',
];

const DEFAULT_PROMOS: readonly AppShellPromoCard[] = [
  {
    id: 'shared-folders',
    eyebrow: 'New in Acme',
    title: 'Shared folders',
    linkLabel: 'Full changelog',
  },
  {
    id: 'scheduled-chats',
    eyebrow: 'New in Acme',
    title: 'Scheduled chats',
    linkLabel: 'Full changelog',
  },
];

const DEFAULT_SETUP_STEPS: readonly AppShellSetupStep[] = [
  { id: 'name-ws', group: 'Set up your workspace', label: 'Name your workspace', done: true },
  { id: 'invite-team', group: 'Set up your workspace', label: 'Invite your teammates', done: false },
  { id: 'connect-app', group: 'Set up your workspace', label: 'Connect your first app', done: false, disabled: true },
  { id: 'first-chat', group: 'Start working', label: 'Start your first thread', done: false },
  { id: 'pin-folder', group: 'Start working', label: 'Create a shared folder', done: false },
  { id: 'open-tool', group: 'Start working', label: 'Try the side workspace', done: false },
  { id: 'shortcut', group: 'Make it yours', label: 'Press ⌘K to search', done: false },
  { id: 'theme', group: 'Make it yours', label: 'Choose your appearance', done: false },
];

const DEFAULT_TOOLS: readonly AppShellToolItem[] = [
  { id: 'terminal', label: 'Terminal', shortcut: '⌃`', icon: Icons.terminal },
  { id: 'browser', label: 'Browser', shortcut: '⌘⇧B', icon: Icons.globe },
  { id: 'notes', label: 'Notes', shortcut: '⌘⇧N', icon: Icons.notes },
];

const DEFAULT_SUGGESTED: readonly AppShellSuggestedItem[] = [
  {
    id: 'geo-paper',
    monogram: 'A',
    title: 'GEO: Generative Engine Optimization',
    domain: 'arxiv.org',
    summary:
      'Framework for optimizing visibility and citation grounding across generative answer engines.',
  },
  {
    id: 'design-tokens',
    monogram: 'N',
    title: 'Design tokens – naming guide',
    domain: 'notion.so',
    summary:
      'Semantic color, radius, and surface elevation conventions shared across web and native clients.',
  },
  {
    id: 'launch-checklist',
    monogram: 'L',
    title: 'Q3 launch checklist',
    domain: 'linear.app',
    summary:
      '14 milestone issues across billing webhooks, onboarding emails, and production telemetry.',
  },
  {
    id: 'launch-budget',
    monogram: 'S',
    title: 'Q3 launch budget',
    domain: 'sheets.google.com',
    summary:
      'Allocated spend across infrastructure, paid channels, and partner co-marketing ($48,200 total).',
  },
];

const DEFAULT_SIDE_W = 264;
const MIN_SIDE_W = 204;
const MAX_SIDE_W = 360;
const RAIL_W = 48;

const DEFAULT_WORK_W = 356;
const MIN_WORK_W = 284;
const MAX_WORK_W = 460;

function StepCircle({ done, disabled }: { done?: boolean; disabled?: boolean }) {
  if (done) {
    return (
      <svg width="15" height="15" viewBox="0 0 16 16" fill="none" style={{ display: 'block', flex: 'none' }} aria-hidden="true">
        <circle cx="8" cy="8" r="6.5" fill="var(--asf-accent)" />
        <path d="m5.2 8.2 1.9 1.9 3.8-4.1" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (disabled) {
    return (
      <svg width="15" height="15" viewBox="0 0 16 16" fill="none" style={{ display: 'block', flex: 'none', opacity: 0.45 }} aria-hidden="true">
        <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.25" strokeDasharray="2.2 2.2" />
      </svg>
    );
  }
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" style={{ display: 'block', flex: 'none', opacity: 0.52 }} aria-hidden="true">
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}

const SidebarNavItems = memo(function SidebarNavItems({
  items,
  renderItem,
}: {
  items: readonly AppShellNavItem[];
  renderItem: (item: AppShellNavItem) => ReactNode;
}) {
  return items.map(renderItem);
});

export function AppShellFlat({
  layout = 'flat',
  sidebarCollapseMode = 'rail',
  topBar,
  bottomBar,
  rail,
  railWidth = 52,
  sidebarHeader,
  sidebarSearch = true,
  sidebarWidth: initialSidebarWidth = DEFAULT_SIDE_W,
  workspaceWidth: initialWorkspaceWidth = DEFAULT_WORK_W,
  workspace: workspaceProp = 'Acme',
  user = { name: 'Alex Morgan', email: 'alex@acme.com' },
  nav = DEFAULT_NAV,
  groups,
  projects = DEFAULT_PROJECTS,
  sidebarFooter,
  flushMain = false,
  active: controlledActive,
  defaultActive = 'new-chat',
  onNavigate,
  header,
  children,
  promos: initialPromos = DEFAULT_PROMOS,
  setupSteps: initialSetupSteps = DEFAULT_SETUP_STEPS,
  tools = DEFAULT_TOOLS,
  suggested = DEFAULT_SUGGESTED,
  panel,
  panelTitle,
  sidebarCollapsed: controlledCollapsed,
  defaultSidebarCollapsed = false,
  onSidebarCollapsedChange,
  workspaceOpen: controlledWorkspaceOpen,
  defaultWorkspaceOpen = true,
  onWorkspaceOpenChange,
  workspaceOpenRequest,
  onAction,
  labels: labelsProp,
  className,
  style,
}: AppShellFlatProps) {
  const labels = useMemo(() => ({ ...DEFAULT_LABELS, ...labelsProp }), [labelsProp]);
  const rootRef = useRef<HTMLDivElement>(null);
  const workspaceTabsId = useId();
  const mainContentId = `asf-main-${workspaceTabsId}`;

  // Local workspace switcher + account preferences
  const [currentWorkspace, setCurrentWorkspace] = useState(workspaceProp);
  useEffect(() => {
    setCurrentWorkspace(workspaceProp);
  }, [workspaceProp]);
  const [selectedLang, setSelectedLang] = useState<'en' | 'de' | 'fr' | 'es'>('en');
  const [selectedAppearance, setSelectedAppearance] = useState<'system' | 'light' | 'dark'>('system');
  const [openToolMenuId, setOpenToolMenuId] = useState<string | null>(null);

  // Active nav / project state
  const [internalActive, setInternalActive] = useState(defaultActive);
  const activeId = controlledActive ?? internalActive;
  const selectNav = useCallback(
    (id: string) => {
      if (controlledActive === undefined) setInternalActive(id);
      onNavigate?.(id);
      setDrawerOpen(null);
    },
    [controlledActive, onNavigate],
  );

  // Left sidebar collapse + resizable width
  const [internalCollapsed, setInternalCollapsed] = useState(defaultSidebarCollapsed);
  const collapsed = controlledCollapsed ?? internalCollapsed;
  const isRail = collapsed && sidebarCollapseMode === 'rail';
  const isHidden = collapsed && sidebarCollapseMode === 'hide';
  const hasTopBar = topBar !== undefined && topBar !== null && topBar !== false;
  const hasBottomBar = bottomBar !== undefined && bottomBar !== null && bottomBar !== false;
  const hasPrimaryRail = rail !== undefined && rail !== null && rail !== false;
  const hideInternalSidebarToggle =
    sidebarCollapseMode === 'hide' && typeof topBar === 'function';
  const [collapsing, setCollapsing] = useState(false);
  const collapseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const setCollapsed = useCallback(
    (next: boolean) => {
      if (collapseTimerRef.current) {
        clearTimeout(collapseTimerRef.current);
        collapseTimerRef.current = null;
      }
      if (next && sidebarCollapseMode === 'rail') {
        setCollapsing(true);
        collapseTimerRef.current = setTimeout(() => {
          setCollapsing(false);
          collapseTimerRef.current = null;
        }, 440);
      } else {
        setCollapsing(false);
      }
      if (controlledCollapsed === undefined) setInternalCollapsed(next);
      onSidebarCollapsedChange?.(next);
    },
    [controlledCollapsed, onSidebarCollapsedChange, sidebarCollapseMode],
  );
  useEffect(
    () => () => {
      if (collapseTimerRef.current) clearTimeout(collapseTimerRef.current);
    },
    [],
  );

  // Right workspace open + resizable width
  const hasWorkspacePanel = panel !== false;
  const [internalWorkOpen, setInternalWorkOpen] = useState(defaultWorkspaceOpen);
  const workOpen = hasWorkspacePanel ? (controlledWorkspaceOpen ?? internalWorkOpen) : false;
  const setWorkOpen = useCallback(
    (next: boolean) => {
      if (controlledWorkspaceOpen === undefined) setInternalWorkOpen(next);
      onWorkspaceOpenChange?.(next);
    },
    [controlledWorkspaceOpen, onWorkspaceOpenChange],
  );

  const [sideWidth, setSideWidth] = useState(initialSidebarWidth);
  const [workWidth, setWorkWidth] = useState(initialWorkspaceWidth);
  const [resizing, setResizing] = useState<'side' | 'work' | null>(null);

  // Mobile overlay drawer (used below 900px container width)
  const [drawerOpen, setDrawerOpen] = useState<'side' | 'work' | null>(null);
  const previousOpenRequest = useRef(workspaceOpenRequest);
  const [isNarrow, setIsNarrow] = useState(false);
  const sidebarRef = useRef<HTMLElement>(null);
  const workspaceRef = useRef<HTMLElement>(null);
  const mainRef = useRef<HTMLDivElement>(null);
  const mainContentRef = useRef<HTMLElement>(null);
  const sidebarOpener = useRef<HTMLButtonElement>(null);
  const workspaceOpener = useRef<HTMLButtonElement>(null);
  const previousDrawer = useRef<typeof drawerOpen>(null);
  const focusBeforeResize = useRef<typeof drawerOpen>(null);
  const visibleDrawer = isNarrow && (drawerOpen !== 'work' || hasWorkspacePanel) ? drawerOpen : null;
  const sidebarHidden = isNarrow ? visibleDrawer !== 'side' : isHidden;
  const workspaceHidden = isNarrow ? visibleDrawer !== 'work' : !workOpen;

  useLayoutEffect(() => {
    if (previousOpenRequest.current === workspaceOpenRequest) return;
    previousOpenRequest.current = workspaceOpenRequest;
    if (isNarrow && hasWorkspacePanel) setDrawerOpen('work');
  }, [hasWorkspacePanel, isNarrow, workspaceOpenRequest]);

  useLayoutEffect(() => {
    const root = rootRef.current;
    const frame = root?.parentElement;
    if (!root || !frame) return;
    let narrow = false;
    const measure = () => {
      // Read the same container query that moves the rails offscreen.
      const next = getComputedStyle(root).getPropertyValue('--asf-drawer-mode').trim() === '1';
      if (next === narrow) return;
      const focused = root.ownerDocument.activeElement;
      focusBeforeResize.current = sidebarRef.current?.contains(focused)
        ? 'side'
        : workspaceRef.current?.contains(focused) ? 'work' : null;
      narrow = next;
      setIsNarrow(next);
      if (!next) setDrawerOpen(null);
    };
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(frame);
    return () => observer?.disconnect();
  }, []);

  useLayoutEffect(() => {
    const previous = previousDrawer.current;
    const resizedFocus = focusBeforeResize.current;
    previousDrawer.current = visibleDrawer;
    focusBeforeResize.current = null;

    if (visibleDrawer && visibleDrawer !== previous) {
      (visibleDrawer === 'side' ? sidebarRef.current : workspaceRef.current)?.focus({ preventScroll: true });
    } else if (isNarrow && !visibleDrawer) {
      const closed = previous ?? resizedFocus;
      if (!closed) return;
      const opener = closed === 'side' ? sidebarOpener.current : workspaceOpener.current;
      (opener ?? mainRef.current)?.focus({ preventScroll: true });
    } else if (!isNarrow && ((resizedFocus === 'side' && sidebarHidden) || (resizedFocus === 'work' && workspaceHidden))) {
      mainRef.current?.focus({ preventScroll: true });
    }
  }, [isNarrow, sidebarHidden, visibleDrawer, workspaceHidden]);

  // Command palette dialog (Search ⌘K)
  const [searchOpen, setSearchOpen] = useState(false);

  // Stacked promo cards
  const [promoStack, setPromoStack] = useState<AppShellPromoCard[]>(() => [...initialPromos]);

  // Setup guide checklist
  const [setupExpanded, setSetupExpanded] = useState(false);
  const [setupItems, setSetupItems] = useState<AppShellSetupStep[]>(() => [...initialSetupSteps]);
  const [openGroup, setOpenGroup] = useState<string>(
    initialSetupSteps[0]?.group ?? 'Set up your workspace',
  );

  // Subtle status feedback pill in main header
  const [notice, setNotice] = useState<string | null>(null);
  const fireAction = useCallback(
    (action: string, feedback?: string) => {
      onAction?.(action);
      if (feedback) setNotice(feedback);
    },
    [onAction],
  );
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 2200);
    return () => clearTimeout(t);
  }, [notice]);

  // Right workspace tabs & interactive scratchpad state
  const [tabs, setTabs] = useState<WorkspaceTab[]>([
    { id: 'tab-1', kind: 'new', title: labels.newTab },
  ]);
  const [activeTabId, setActiveTabId] = useState('tab-1');
  const [urlQuery, setUrlQuery] = useState('');
  const [notesDraft, setNotesDraft] = useState(
    'Q3 launch notes\n- Confirm billing webhook retries\n- Share final design tokens link\n- Review onboarding funnel conversion',
  );
  const tabSeq = useRef(2);
  const pendingTabFocusRef = useRef<string | null>(null);

  const activeTab = tabs.find((t) => t.id === activeTabId) ?? tabs[0];

  useLayoutEffect(() => {
    const targetId = pendingTabFocusRef.current;
    if (!targetId) return;
    pendingTabFocusRef.current = null;
    rootRef.current?.ownerDocument.getElementById(`${workspaceTabsId}-${targetId}`)?.focus();
  }, [tabs, activeTabId, workspaceTabsId]);

  const openOrCreateTab = useCallback(
    (spec: Omit<WorkspaceTab, 'id'>, forceNewTab = false) => {
      setWorkOpen(true);
      const id = `tab-${tabSeq.current++}`;
      const reuseBlank = !forceNewTab && activeTab?.kind === 'new' && spec.kind !== 'new';
      setTabs((prev) => {
        if (reuseBlank) {
          return prev.map((t) => (t.id === activeTab.id ? { ...spec, id: activeTab.id } : t));
        }
        return [...prev, { ...spec, id }];
      });
      setActiveTabId(reuseBlank ? activeTab.id : id);
    },
    [activeTab, setWorkOpen],
  );

  const addBlankTab = useCallback(() => {
    const id = `tab-${tabSeq.current++}`;
    setTabs((prev) => [...prev, { id, kind: 'new', title: labels.newTab }]);
    setActiveTabId(id);
  }, [labels.newTab]);

  const closeTab = useCallback(
    (id: string) => {
      const doc = rootRef.current?.ownerDocument;
      const activeEl = doc?.activeElement;
      const closingTabEl = activeEl instanceof Element ? activeEl.closest('[data-biu="asf-tab"]') : null;
      const closingTrigger = doc?.getElementById(`${workspaceTabsId}-${id}`) ?? null;
      const restoreFocus = Boolean(closingTabEl && closingTrigger && closingTabEl.contains(closingTrigger));
      setTabs((prev) => {
        if (prev.length <= 1) {
          const reset: WorkspaceTab = { id: `tab-${tabSeq.current++}`, kind: 'new', title: labels.newTab };
          if (restoreFocus) pendingTabFocusRef.current = reset.id;
          setActiveTabId(reset.id);
          return [reset];
        }
        const idx = prev.findIndex((t) => t.id === id);
        const next = prev.filter((t) => t.id !== id);
        const fallbackId = next[Math.max(0, idx - 1)].id;
        if (id === activeTabId) {
          setActiveTabId(fallbackId);
          if (restoreFocus) pendingTabFocusRef.current = fallbackId;
        } else if (restoreFocus) {
          pendingTabFocusRef.current = next.some((t) => t.id === activeTabId) ? activeTabId : fallbackId;
        }
        return next;
      });
    },
    [activeTabId, labels.newTab, workspaceTabsId],
  );

  // Scoped Cmd/Ctrl+K hotkey when focus is inside the shell
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.altKey) return;
      if (event.key.toLowerCase() === 'k' && rootRef.current?.contains(document.activeElement)) {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const resizeCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => () => {
    resizeCleanupRef.current?.();
    resizeCleanupRef.current = null;
  }, []);

  // Drag resize logic for left sidebar & right workspace panel (DOM-direct during drag, commit on pointerup)
  const startResize = (which: 'side' | 'work') => (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    resizeCleanupRef.current?.();
    const target = event.currentTarget;
    target.setPointerCapture?.(event.pointerId);
    const startX = event.clientX;
    let dragCollapsed = collapsed;
    const startW = which === 'side' ? (dragCollapsed ? RAIL_W : sideWidth) : workWidth;
    let liveWidth = which === 'side' ? sideWidth : workWidth;
    let widthDirty = false;
    setResizing(which);

    const onMove = (moveEvent: PointerEvent) => {
      const dx = moveEvent.clientX - startX;
      if (which === 'side') {
        const raw = startW + dx;
        if (raw < 130) {
          if (!dragCollapsed) {
            dragCollapsed = true;
            setCollapsed(true);
            target.setAttribute('aria-valuenow', String(RAIL_W));
          }
        } else {
          if (dragCollapsed) {
            dragCollapsed = false;
            setCollapsed(false);
          }
          const next = Math.max(MIN_SIDE_W, Math.min(MAX_SIDE_W, Math.round(raw)));
          if (next !== liveWidth) {
            liveWidth = next;
            widthDirty = true;
            rootRef.current?.style.setProperty('--asf-side-w', `${next}px`);
            target.setAttribute('aria-valuenow', String(next));
          }
        }
      } else {
        const raw = startW - dx;
        const next = Math.max(MIN_WORK_W, Math.min(MAX_WORK_W, Math.round(raw)));
        if (next !== liveWidth) {
          liveWidth = next;
          widthDirty = true;
          rootRef.current?.style.setProperty('--asf-work-w', `${next}px`);
          target.setAttribute('aria-valuenow', String(next));
        }
      }
    };

    const cleanup = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      if (resizeCleanupRef.current === cleanup) resizeCleanupRef.current = null;
    };

    const onUp = () => {
      if (widthDirty) {
        if (which === 'side') setSideWidth(liveWidth);
        else setWorkWidth(liveWidth);
      }
      setResizing(null);
      cleanup();
    };

    resizeCleanupRef.current = cleanup;
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const handleResizeKey =
    (which: 'side' | 'work') => (event: ReactKeyboardEvent<HTMLDivElement>) => {
      const step = event.shiftKey ? 32 : 12;
      if (which === 'side') {
        if (event.key === 'ArrowRight') {
          event.preventDefault();
          setCollapsed(false);
          setSideWidth((w) => Math.min(MAX_SIDE_W, w + step));
        } else if (event.key === 'ArrowLeft') {
          event.preventDefault();
          setSideWidth((w) => Math.max(MIN_SIDE_W, w - step));
        } else if (event.key === 'Enter') {
          event.preventDefault();
          setCollapsed(!collapsed);
        }
      } else {
        if (event.key === 'ArrowLeft') {
          event.preventDefault();
          setWorkWidth((w) => Math.min(MAX_WORK_W, w + step));
        } else if (event.key === 'ArrowRight') {
          event.preventDefault();
          setWorkWidth((w) => Math.max(MIN_WORK_W, w - step));
        } else if (event.key === 'Enter') {
          event.preventDefault();
          setWorkOpen(!workOpen);
        }
      }
    };

  // Setup guide metrics
  const doneCount = setupItems.filter((s) => s.done).length;
  const totalCount = setupItems.length;
  const donePct = totalCount ? Math.round((doneCount / totalCount) * 100) : 0;
  const setupGroups = useMemo(() => {
    const map = new Map<string, AppShellSetupStep[]>();
    for (const step of setupItems) {
      const list = map.get(step.group) ?? [];
      list.push(step);
      map.set(step.group, list);
    }
    return [...map.entries()];
  }, [setupItems]);

  // Collapsible sidebar group open states
  const [groupOpenMap, setGroupOpenMap] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const group of groups ?? []) {
      initial[group.id] = group.defaultOpen ?? true;
    }
    return initial;
  });

  // Resolve active title
  const activeTitle = useMemo(() => {
    const navMatch = nav.find((item) => item.id === activeId);
    if (navMatch) return navMatch.label;
    if (groups) {
      for (const group of groups) {
        const found = group.items.find((item) => item.id === activeId);
        if (found) return found.label;
      }
    }
    const projMatch = projects.find((p) => `project:${p}` === activeId || p === activeId);
    if (projMatch) return projMatch;
    return 'New chat';
  }, [activeId, groups, nav, projects]);

  // Workspace Menu (1:1 with AffectUI icons, dividers, & rich submenus)
  const workspaceMenuItems: DropdownMenuItem[] = useMemo(
    () => [
      {
        label: 'Invite people',
        icon: Icons.userPlus,
        onSelect: () => fireAction('invite', 'Invite dialog ready'),
      },
      {
        label: 'Workspace settings',
        icon: Icons.settings,
        divider: true,
        onSelect: () => fireAction('settings', 'Opened workspace settings'),
      },
      {
        label: 'Analytics',
        icon: Icons.analytics,
        onSelect: () => fireAction('analytics', 'Viewing analytics'),
      },
      {
        label: 'Billing',
        icon: Icons.billing,
        onSelect: () => fireAction('billing', 'Viewing billing'),
      },
      {
        label: 'Usage & limits',
        icon: Icons.usage,
        onSelect: () => fireAction('usage', 'Viewing usage & limits'),
      },
      {
        label: 'Members',
        icon: Icons.members,
        onSelect: () => fireAction('members', 'Viewing members'),
      },
      {
        label: 'Learn more',
        icon: Icons.info,
        divider: true,
        submenu: [
          { label: 'Documentation', icon: Icons.book, onSelect: () => fireAction('docs', 'Opened docs') },
          { label: 'Changelog', icon: Icons.clock, onSelect: () => fireAction('changelog', 'Viewing changelog') },
          { label: 'Help & feedback', icon: Icons.help, onSelect: () => fireAction('help', 'Opened help') },
        ],
      },
      {
        label: 'Switch workspace',
        icon: Icons.swap,
        divider: true,
        submenu: [
          {
            label: workspaceProp,
            description: 'Pro · 8 members',
            type: 'radio',
            checked: currentWorkspace === workspaceProp,
            onSelect: () => {
              setCurrentWorkspace(workspaceProp);
              fireAction('switch-workspace', `Switched to ${workspaceProp}`);
            },
          },
          {
            label: 'Personal',
            description: 'Free',
            type: 'radio',
            checked: currentWorkspace === 'Personal',
            onSelect: () => {
              setCurrentWorkspace('Personal');
              fireAction('switch-workspace', 'Switched to Personal');
            },
          },
          {
            label: 'Create workspace',
            icon: Icons.plus,
            divider: true,
            onSelect: () => fireAction('create-workspace', 'Create workspace'),
          },
        ],
      },
    ],
    [currentWorkspace, fireAction, workspaceProp],
  );

  // Account Menu (1:1 with AffectUI rich Avatar+Email header, icons, dividers, & submenus)
  const userMenuItems: DropdownMenuItem[] = useMemo(
    () => [
      {
        label: 'Language',
        icon: Icons.language,
        submenu: [
          {
            label: 'English',
            icon: <FlagBadge code="en" />,
            type: 'radio',
            checked: selectedLang === 'en',
            onSelect: () => {
              setSelectedLang('en');
              fireAction('language:en', 'Language: English');
            },
          },
          {
            label: 'Deutsch',
            icon: <FlagBadge code="de" />,
            type: 'radio',
            checked: selectedLang === 'de',
            onSelect: () => {
              setSelectedLang('de');
              fireAction('language:de', 'Language: Deutsch');
            },
          },
          {
            label: 'Français',
            icon: <FlagBadge code="fr" />,
            type: 'radio',
            checked: selectedLang === 'fr',
            onSelect: () => {
              setSelectedLang('fr');
              fireAction('language:fr', 'Language: Français');
            },
          },
          {
            label: 'Español',
            icon: <FlagBadge code="es" />,
            type: 'radio',
            checked: selectedLang === 'es',
            onSelect: () => {
              setSelectedLang('es');
              fireAction('language:es', 'Language: Español');
            },
          },
        ],
      },
      {
        label: 'Appearance',
        icon: Icons.palette,
        submenu: [
          {
            label: 'System',
            icon: Icons.monitor,
            type: 'radio',
            checked: selectedAppearance === 'system',
            onSelect: () => {
              setSelectedAppearance('system');
              fireAction('appearance:system', 'Appearance: System');
            },
          },
          {
            label: 'Light',
            icon: Icons.sun,
            type: 'radio',
            checked: selectedAppearance === 'light',
            onSelect: () => {
              setSelectedAppearance('light');
              fireAction('appearance:light', 'Appearance: Light');
            },
          },
          {
            label: 'Dark',
            icon: Icons.moon,
            type: 'radio',
            checked: selectedAppearance === 'dark',
            onSelect: () => {
              setSelectedAppearance('dark');
              fireAction('appearance:dark', 'Appearance: Dark');
            },
          },
        ],
      },
      {
        label: 'Integrations',
        icon: Icons.plug,
        onSelect: () => selectNav('integrations'),
      },
      {
        label: 'Settings',
        icon: Icons.settings,
        onSelect: () => fireAction('account-settings', 'Opened settings'),
      },
      {
        label: 'Download apps',
        icon: Icons.download,
        divider: true,
        onSelect: () => fireAction('download', 'Desktop app link copied'),
      },
      {
        label: 'Changelog',
        icon: Icons.clock,
        divider: true,
        onSelect: () => fireAction('changelog', 'Viewing changelog'),
      },
      {
        label: 'Learn more',
        icon: Icons.info,
        submenu: [
          { label: 'Documentation', icon: Icons.book, onSelect: () => fireAction('docs', 'Opened documentation') },
          { label: 'Help & feedback', icon: Icons.help, onSelect: () => fireAction('help', 'Opened help & feedback') },
        ],
      },
      {
        label: 'Log out',
        icon: Icons.logout,
        divider: true,
        onSelect: () => fireAction('logout', 'Signed out'),
      },
    ],
    [fireAction, selectNav, selectedAppearance, selectedLang],
  );

  const mainTitleMenuItems: DropdownMenuItem[] = useMemo(
    () => [
      ...nav.map((item) => ({
        label: item.label,
        icon: item.icon,
        type: 'radio' as const,
        checked: activeId === item.id,
        onSelect: () => selectNav(item.id),
      })),
      ...(groups
        ? groups.flatMap((group) =>
            group.items.map((item, idx) => ({
              label: item.label,
              icon: item.icon ?? Icons.folders,
              divider: idx === 0,
              section: idx === 0 ? group.label : undefined,
              type: 'radio' as const,
              checked: activeId === item.id,
              onSelect: () => selectNav(item.id),
            })),
          )
        : projects.map((project, idx) => ({
            label: project,
            icon: Icons.project,
            divider: idx === 0,
            type: 'radio' as const,
            checked: activeId === `project:${project}`,
            onSelect: () => selectNav(`project:${project}`),
          }))),
    ],
    [activeId, groups, nav, projects, selectNav],
  );

  const moreMenuItems: DropdownMenuItem[] = useMemo(
    () => [
      { label: 'Duplicate thread', icon: Icons.newChat, onSelect: () => fireAction('duplicate', 'Thread duplicated') },
      { label: 'Export Markdown', icon: Icons.download, onSelect: () => fireAction('export', 'Exported Markdown') },
      {
        label: workOpen ? labels.closeWorkspace : labels.openWorkspace,
        icon: Icons.sidebarRight,
        divider: true,
        onSelect: () => setWorkOpen(!workOpen),
      },
    ],
    [fireAction, labels.closeWorkspace, labels.openWorkspace, setWorkOpen, workOpen],
  );

  const commandGroups: CommandGroup[] = useMemo(
    () => [
      {
        id: 'suggestions',
        label: 'Suggestions',
        commands: [
          { id: 'cmd:new-chat', label: 'New chat', icon: Icons.newChat, keys: ['N'] },
          { id: 'cmd:toggle-work', label: workOpen ? 'Hide workspace panel' : 'Open workspace panel', icon: Icons.sidebarRight },
          { id: 'cmd:terminal', label: 'Open Terminal', icon: Icons.terminal, keys: ['⌃', '`'] },
          { id: 'cmd:notes', label: 'Open Notes', icon: Icons.notes, keys: ['⌘', '⇧', 'N'] },
        ],
      },
      {
        id: 'goto',
        label: 'Go to',
        commands: [
          ...nav.map((item) => ({ id: `nav:${item.id}`, label: item.label, icon: item.icon })),
          ...(groups
            ? groups.flatMap((group) =>
                group.items.map((item) => ({
                  id: `nav:${item.id}`,
                  label: item.label,
                  hint: group.label,
                  icon: item.icon ?? Icons.folders,
                })),
              )
            : projects.map((p) => ({
                id: `nav:project:${p}`,
                label: p,
                hint: 'Project',
                icon: Icons.project,
              }))),
        ],
      },
      {
        id: 'sources',
        label: 'Suggested sources',
        commands: suggested.map((item) => ({
          id: `doc:${item.id}`,
          label: item.title,
          hint: item.domain,
          icon: Icons.doc,
        })),
      },
    ],
    [groups, nav, projects, suggested, workOpen],
  );

  const runCommand = (id: string, query?: string) => {
    setSearchOpen(false);
    if (id === 'cmd:new-chat') {
      selectNav('new-chat');
    } else if (id === 'cmd:toggle-work') {
      setWorkOpen(!workOpen);
    } else if (id === 'cmd:terminal') {
      openOrCreateTab({ kind: 'terminal', title: 'Terminal' });
    } else if (id === 'cmd:notes') {
      openOrCreateTab({ kind: 'notes', title: 'Notes' });
    } else if (id.startsWith('nav:')) {
      selectNav(id.slice(4));
    } else if (id.startsWith('doc:')) {
      const found = suggested.find((s) => s.id === id.slice(4));
      if (found) {
        openOrCreateTab({
          kind: 'doc',
          title: found.title,
          url: found.domain,
          summary: found.summary,
        });
      }
    } else if (id === 'ask' && query) {
      fireAction('ask', `Asked: “${query}”`);
    }
  };

  const monogram = currentWorkspace.trim().charAt(0).toUpperCase() || 'A';

  const renderSidebarNavItem = useCallback((item: AppShellNavItem) => {
    const isActive = activeId === item.id;
    const btn = (
      <button
        key={item.id}
        type="button"
        data-biu="asf-nav-item"
        data-active={isActive || undefined}
        aria-current={isActive ? 'page' : undefined}
        onClick={() => selectNav(item.id)}
      >
        <span data-biu="asf-nav-icon" aria-hidden="true">
          {item.icon ?? Icons.folders}
        </span>
        <span data-biu="asf-nav-label">{item.label}</span>
        {item.badge != null && <span data-biu="asf-nav-badge">{item.badge}</span>}
        {item.shortcut != null && <kbd data-biu="asf-nav-kbd">{item.shortcut}</kbd>}
      </button>
    );
    return isRail ? (
      <Tooltip key={item.id} side="right" trigger={btn}>
        {item.label}
      </Tooltip>
    ) : (
      btn
    );
  }, [activeId, isRail, selectNav]);

  const renderProjectItem = (project: string) => {
    const id = `project:${project}`;
    const isActive = activeId === id;
    const btn = (
      <button
        key={id}
        type="button"
        data-biu="asf-nav-item"
        data-active={isActive || undefined}
        aria-current={isActive ? 'page' : undefined}
        onClick={() => selectNav(id)}
      >
        <span data-biu="asf-nav-icon" aria-hidden="true">
          {Icons.project}
        </span>
        <span data-biu="asf-nav-label">{project}</span>
      </button>
    );
    return isRail ? (
      <Tooltip key={id} side="right" trigger={btn}>
        {project}
      </Tooltip>
    ) : (
      btn
    );
  };

  const renderDefaultMain = () => {
    if (activeId === 'new-chat') {
      return (
        <EmptyState
          bare
          tall
          title={labels.emptyTitle}
          description={labels.emptyDescription}
        />
      );
    }
    return (
      <EmptyState
        bare
        tall
        icon={
          activeId.startsWith('project:')
            ? Icons.project
            : activeId === 'integrations'
              ? Icons.integrations
              : Icons.folders
        }
        title={activeTitle}
        description="This view is empty in the shell preview. Drop your screen, list, or detail view into children."
        action={
          <Button variant="secondary" size="sm" onClick={() => selectNav('new-chat')}>
            Back to New chat
          </Button>
        }
      />
    );
  };

  const accountHeader = (
    <div data-biu="asf-account-head">
      <Avatar
        name={user.name}
        src={user.avatar}
        size="sm"
        variant="soft"
        color="#0070d6"
      />
      <div data-biu="asf-account-copy">
        <b>{user.name}</b>
        {user.email && <small>{user.email}</small>}
      </div>
    </div>
  );

  const topBarContext: AppShellTopBarContext = {
    sidebarCollapsed: collapsed,
    toggleSidebar: () => setCollapsed(!collapsed),
    setSidebarCollapsed: setCollapsed,
    railWidth: hasPrimaryRail ? railWidth : 0,
    sidebarWidth: sideWidth,
    workspaceOpen: workOpen,
    toggleWorkspace: () => setWorkOpen(!workOpen),
    openSearch: () => setSearchOpen(true),
    resizing: resizing === 'side',
  };

  return (
    <>
      <style href="biu-app-shell-flat-v1" precedence="default">
        {css}
      </style>
      <div data-biu="app-shell-flat-frame" className={className} style={style}>
        <div
          ref={rootRef}
          data-biu="app-shell-flat"
          data-slot="app-shell-flat"
          data-layout={layout}
          data-collapse-mode={sidebarCollapseMode}
          data-has-rail={hasPrimaryRail ? '' : undefined}
          data-has-topbar={hasTopBar ? '' : undefined}
          data-has-bottombar={hasBottomBar ? '' : undefined}
          data-header={header !== false ? '' : undefined}
          data-collapsed={collapsed || undefined}
          data-rail={isRail || undefined}
          data-collapsing={collapsing || undefined}
          data-work-open={workOpen ? 'true' : 'false'}
          data-resizing={resizing ?? undefined}
          data-drawer={visibleDrawer ?? undefined}
          onKeyDown={(event) => {
            if (visibleDrawer && !searchOpen && !event.defaultPrevented && event.key === 'Escape') {
              event.preventDefault();
              setDrawerOpen(null);
            }
          }}
          style={
            {
              '--asf-rail-w': `${railWidth}px`,
              '--asf-side-w': `${sideWidth}px`,
              '--asf-work-w': `${workWidth}px`,
            } as CSSProperties
          }
        >
          <a
            data-biu="asf-skip-link"
            href={`#${mainContentId}`}
            onClick={(event) => {
              event.preventDefault();
              mainContentRef.current?.focus();
            }}
          >
            {labels.skipToContent ?? 'Skip to content'}
          </a>
          {/* Mobile scrim for narrow container drawers */}
          {visibleDrawer && (
            <div
              data-biu="asf-scrim"
              aria-hidden="true"
              onClick={() => setDrawerOpen(null)}
            />
          )}

          {/* Optional full-width top bar / window tab strip */}
          {hasTopBar && (
            <div data-biu="asf-topbar">
              {typeof topBar === 'function' ? topBar(topBarContext) : topBar}
            </div>
          )}

          {/* Optional persistent far-left primary icon rail (dual-rail layout) */}
          {hasPrimaryRail && (
            <nav data-biu="asf-rail" aria-label={labels.mainMenuAria}>
              {rail}
            </nav>
          )}

          {/* 1. LEFT SIDEBAR */}
          <aside
            ref={sidebarRef}
            data-biu="asf-sidebar"
            aria-label={currentWorkspace}
            inert={sidebarHidden}
            aria-hidden={sidebarHidden || undefined}
            tabIndex={-1}
            onPointerLeave={() => {
              if (collapsing) setCollapsing(false);
            }}
          >
            <div data-biu="asf-sidebar-clip">
              {sidebarHeader !== false && (
                <div data-biu="asf-bar" data-side="left">
                  {sidebarHeader !== undefined ? (
                    sidebarHeader
                  ) : (
                    <>
                      <DropdownMenu
                        align="start"
                        style={{ width: 240 }}
                        items={workspaceMenuItems}
                        trigger={
                          <button
                            type="button"
                            data-biu="asf-workspace-btn"
                            tabIndex={collapsed ? -1 : 0}
                          >
                            <span data-biu="asf-logo">{monogram}</span>
                            <span data-biu="asf-workspace-name">{currentWorkspace}</span>
                            <span data-biu="asf-chevron" aria-hidden="true">
                              {Icons.chevronDown}
                            </span>
                          </button>
                        }
                      />
                      {!isRail && !hideInternalSidebarToggle && (
                        <Tooltip
                          side="right"
                          trigger={
                            <IconButton
                              size="sm"
                              variant="ghost"
                              label={labels.collapseSidebar}
                              icon={Icons.sidebarLeft}
                              tabIndex={isHidden ? -1 : 0}
                              onClick={() => {
                                if (visibleDrawer === 'side') setDrawerOpen(null);
                                else setCollapsed(true);
                              }}
                            />
                          }
                        >
                          {labels.collapseSidebar}
                        </Tooltip>
                      )}
                      {isRail && (
                        <Tooltip
                          side="right"
                          trigger={
                            <button
                              type="button"
                              data-biu="asf-rail-expand"
                              aria-label={labels.expandSidebar}
                              onClick={() => setCollapsed(false)}
                            >
                              {Icons.sidebarLeft}
                            </button>
                          }
                        >
                          {labels.expandSidebar}
                        </Tooltip>
                      )}
                    </>
                  )}
                </div>
              )}

              <div data-biu="asf-sidebar-body">
                {sidebarSearch && (
                  <div data-biu="asf-search-wrap">
                    {isRail ? (
                      <Tooltip
                        side="right"
                        trigger={
                          <button
                            type="button"
                            data-biu="asf-search-btn"
                            aria-label={labels.searchPlaceholder}
                            onClick={() => setSearchOpen(true)}
                          >
                            <span data-biu="asf-search-icon" aria-hidden="true">
                              {Icons.search}
                            </span>
                          </button>
                        }
                      >
                        {labels.searchPlaceholder} ⌘K
                      </Tooltip>
                    ) : (
                      <button
                        type="button"
                        data-biu="asf-search-btn"
                        tabIndex={isHidden ? -1 : 0}
                        onClick={() => setSearchOpen(true)}
                      >
                        <span data-biu="asf-search-icon" aria-hidden="true">
                          {Icons.search}
                        </span>
                        <span data-biu="asf-search-text">{labels.searchPlaceholder}</span>
                        <kbd data-biu="asf-search-kbd">⌘K</kbd>
                      </button>
                    )}
                  </div>
                )}

                <div data-biu="asf-sidebar-scroll">
                  {nav.length > 0 && (
                    <nav data-biu="asf-nav" aria-label={labels.mainMenuAria}>
                      <SidebarNavItems items={nav} renderItem={renderSidebarNavItem} />
                    </nav>
                  )}

                  {groups ? (
                    groups.map((group) => {
                      const isOpen = group.collapsible
                        ? (groupOpenMap[group.id] ?? group.defaultOpen ?? true)
                        : true;
                      return (
                        <div key={group.id} data-biu="asf-projects" data-group-id={group.id}>
                          <div data-biu="asf-section-row">
                            {group.collapsible ? (
                              <button
                                type="button"
                                data-biu="asf-section-btn"
                                aria-expanded={isOpen}
                                onClick={() =>
                                  setGroupOpenMap((prev) => ({
                                    ...prev,
                                    [group.id]: !(prev[group.id] ?? group.defaultOpen ?? true),
                                  }))
                                }
                              >
                                <span>{group.label}</span>
                                {group.badge != null && (
                                  <span data-biu="asf-section-badge">{group.badge}</span>
                                )}
                                <span
                                  data-biu="asf-section-chev"
                                  data-open={isOpen || undefined}
                                  aria-hidden="true"
                                >
                                  {Icons.chevronRight}
                                </span>
                              </button>
                            ) : (
                              <div data-biu="asf-section-label">
                                <span>{group.label}</span>
                                {group.badge != null && (
                                  <span data-biu="asf-section-badge">{group.badge}</span>
                                )}
                              </div>
                            )}
                            {group.action && (
                              <div data-biu="asf-section-action">{group.action}</div>
                            )}
                          </div>
                          {(isOpen || isRail) && (
                            <div data-biu="asf-nav">
                              <SidebarNavItems items={group.items} renderItem={renderSidebarNavItem} />
                            </div>
                          )}
                        </div>
                      );
                    })
                  ) : (
                    projects.length > 0 && (
                      <div data-biu="asf-projects">
                        <div data-biu="asf-section-label">
                          <span>{labels.projectsHeading}</span>
                        </div>
                        <div data-biu="asf-nav">{projects.map(renderProjectItem)}</div>
                      </div>
                    )
                  )}
                </div>

                {/* Footer stack: Promo deck + Getting started + User profile */}
                <div data-biu="asf-sidebar-footer">
                  {(promoStack.length > 0 || totalCount > 0) && (
                    <div data-biu="asf-footer-cards" aria-hidden={isRail || undefined}>
                      {promoStack.length > 0 && (
                        <div
                          data-biu="asf-promo-deck"
                          data-stacked={promoStack.length > 1 || undefined}
                        >
                          {promoStack.length > 1 && (
                            <div data-biu="asf-promo-back" aria-hidden="true">
                              <span>{promoStack[1].eyebrow}</span>
                              <span data-biu="asf-promo-back-x">{Icons.close12}</span>
                            </div>
                          )}
                          <div data-biu="asf-promo-card">
                            <div data-biu="asf-promo-top">
                              <span data-biu="asf-promo-eyebrow">{promoStack[0].eyebrow}</span>
                              <button
                                type="button"
                                data-biu="asf-promo-dismiss"
                                aria-label={labels.dismissPromo}
                                tabIndex={collapsed ? -1 : 0}
                                onClick={() => setPromoStack((prev) => prev.slice(1))}
                              >
                                {Icons.close12}
                              </button>
                            </div>
                            <div data-biu="asf-promo-title">{promoStack[0].title}</div>
                            {promoStack[0].linkLabel && (
                              <button
                                type="button"
                                data-biu="asf-promo-link"
                                tabIndex={collapsed ? -1 : 0}
                                onClick={() =>
                                  fireAction('changelog', `Opened ${promoStack[0].title}`)
                                }
                              >
                                <span>{promoStack[0].linkLabel}</span>
                                <span data-biu="asf-chevron" aria-hidden="true">
                                  {Icons.chevronRight}
                                </span>
                              </button>
                            )}
                          </div>
                        </div>
                      )}

                      {totalCount > 0 && (
                        <div data-biu="asf-setup-slot">
                          <div data-biu="asf-setup" data-expanded={setupExpanded || undefined}>
                            {!setupExpanded ? (
                              <button
                                type="button"
                                data-biu="asf-setup-summary"
                                aria-expanded="false"
                                tabIndex={collapsed ? -1 : 0}
                                onClick={() => setSetupExpanded(true)}
                              >
                                <div data-biu="asf-setup-head">
                                  <span data-biu="asf-setup-title">{labels.gettingStarted}</span>
                                  <span data-biu="asf-chevron" aria-hidden="true">
                                    {Icons.chevronRight}
                                  </span>
                                </div>
                                <div data-biu="asf-setup-meta">
                                  <span>{labels.doneProgress(donePct)}</span>
                                  <span aria-hidden="true">·</span>
                                  <span data-biu="asf-setup-accent">
                                    {donePct === 100 ? labels.allDone : labels.greatStart}
                                  </span>
                                </div>
                                <div data-biu="asf-progress-track" aria-hidden="true">
                                  <div
                                    data-biu="asf-progress-fill"
                                    style={{ width: `${Math.max(4, donePct)}%` }}
                                  />
                                </div>
                              </button>
                            ) : (
                              <div data-biu="asf-setup-panel">
                                <div data-biu="asf-setup-head">
                                  <span data-biu="asf-setup-title">{labels.gettingStarted}</span>
                                  <button
                                    type="button"
                                    data-biu="asf-promo-dismiss"
                                    aria-label="Close setup guide"
                                    onClick={() => setSetupExpanded(false)}
                                  >
                                    {Icons.close12}
                                  </button>
                                </div>
                                <div data-biu="asf-setup-bar-row">
                                  <div data-biu="asf-progress-track" aria-hidden="true">
                                    <div
                                      data-biu="asf-progress-fill"
                                      style={{ width: `${Math.max(4, donePct)}%` }}
                                    />
                                  </div>
                                  <span data-biu="asf-setup-count">
                                    {doneCount}/{totalCount}
                                  </span>
                                </div>
                                <div data-biu="asf-setup-groups">
                                  {setupGroups.map(([group, list]) => {
                                    const isOpen = openGroup === group;
                                    return (
                                      <div key={group} data-biu="asf-setup-group">
                                        <button
                                          type="button"
                                          data-biu="asf-setup-group-btn"
                                          aria-expanded={isOpen}
                                          onClick={() => setOpenGroup(isOpen ? '' : group)}
                                        >
                                          <span>{group}</span>
                                          <span
                                            data-biu="asf-setup-group-chev"
                                            data-open={isOpen || undefined}
                                            aria-hidden="true"
                                          >
                                            {Icons.chevronRight}
                                          </span>
                                        </button>
                                        {isOpen && (
                                          <div data-biu="asf-setup-items">
                                            {list.map((step) => (
                                              <label
                                                key={step.id}
                                                data-biu="asf-step-row"
                                                data-done={step.done || undefined}
                                                data-disabled={step.disabled || undefined}
                                              >
                                                <input
                                                  type="checkbox"
                                                  data-biu="asf-step-input"
                                                  checked={Boolean(step.done)}
                                                  disabled={step.disabled}
                                                  onChange={(e) => {
                                                    const checked = e.target.checked;
                                                    setSetupItems((prev) =>
                                                      prev.map((item) =>
                                                        item.id === step.id
                                                          ? { ...item, done: checked }
                                                          : item,
                                                      ),
                                                    );
                                                  }}
                                                />
                                                <StepCircle done={step.done} disabled={step.disabled} />
                                                <span data-biu="asf-step-label">{step.label}</span>
                                              </label>
                                            ))}
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {sidebarFooter === undefined ? (
                    <DropdownMenu
                      align="start"
                      side="top"
                      style={{ width: 280 }}
                      header={accountHeader}
                      items={userMenuItems}
                      trigger={
                        <button
                          type="button"
                          data-biu="asf-user-btn"
                          aria-label={user.name}
                        >
                          <Avatar
                            name={user.name}
                            src={user.avatar}
                            size="xs"
                            variant="soft"
                            color="#0070d6"
                          />
                          <span data-biu="asf-user-name">{user.name}</span>
                          <span data-biu="asf-chevron" aria-hidden="true">
                            {Icons.chevronDown}
                          </span>
                        </button>
                      }
                    />
                  ) : sidebarFooter !== false ? (
                    <div
                      data-biu="asf-custom-footer"
                      data-adaptive={typeof sidebarFooter === 'function' || undefined}
                      aria-hidden={isRail && typeof sidebarFooter !== 'function' ? true : undefined}
                    >
                      {typeof sidebarFooter === 'function' ? sidebarFooter({ collapsed }) : sidebarFooter}
                    </div>
                  ) : null}
                </div>
              </div>
            </div>

            {/* Resize handle between left sidebar & main pane */}
            {!isHidden && (
              <div
                role="separator"
                aria-orientation="vertical"
                aria-label={labels.resizeSidebar}
                aria-valuenow={isRail ? RAIL_W : sideWidth}
                aria-valuemin={MIN_SIDE_W}
                aria-valuemax={MAX_SIDE_W}
                tabIndex={0}
                data-biu="asf-resize-handle"
                data-edge="side"
                onPointerDown={startResize('side')}
                onDoubleClick={() => {
                  setCollapsed(false);
                  setSideWidth(DEFAULT_SIDE_W);
                }}
                onKeyDown={handleResizeKey('side')}
              />
            )}
          </aside>

          {/* 2. MAIN PANE */}
          <div ref={mainRef} data-biu="asf-main-col" tabIndex={-1}>
            {sidebarCollapseMode === 'hide' && !hasTopBar && (
              <span data-biu="asf-side-open-wrap" aria-hidden={!isHidden || undefined}>
                <Tooltip
                  side="bottom"
                  trigger={
                    <IconButton
                      size="sm"
                      variant="ghost"
                      label={labels.expandSidebar}
                      icon={Icons.sidebarLeft}
                      tabIndex={isHidden ? 0 : -1}
                      onClick={() => setCollapsed(false)}
                    />
                  }
                >
                  {labels.expandSidebar}
                </Tooltip>
              </span>
            )}
            {header !== false && (
              <header data-biu="asf-bar" data-side="main">
                <div data-biu="asf-main-left">
                  <span data-biu="asf-mobile-only">
                    <IconButton
                      ref={sidebarOpener}
                      size="sm"
                      variant="ghost"
                      label={labels.openSidebar}
                      aria-expanded={visibleDrawer === 'side'}
                      icon={Icons.sidebarLeft}
                      onClick={() => setDrawerOpen((d) => (d === 'side' ? null : 'side'))}
                    />
                  </span>
                  {header?.title !== undefined ? (
                    <div data-biu="asf-header-custom-title">{header.title}</div>
                  ) : (
                    <DropdownMenu
                      align="start"
                      style={{ width: 210 }}
                      items={mainTitleMenuItems}
                      trigger={
                        <button type="button" data-biu="asf-title-btn">
                          <span>{activeTitle}</span>
                          <span data-biu="asf-chevron" aria-hidden="true">
                            {Icons.chevronDown}
                          </span>
                        </button>
                      }
                    />
                  )}
                </div>

                <div data-biu="asf-main-right">
                  {notice && (
                    <span data-biu="asf-notice" role="status">
                      {notice}
                    </span>
                  )}
                  {header?.actions !== undefined ? (
                    header.actions
                  ) : (
                    <>
                      <Tooltip
                        side="bottom"
                        trigger={
                          <IconButton
                            size="sm"
                            variant="ghost"
                            label={labels.share}
                            icon={Icons.share}
                            onClick={() => fireAction('share', 'Share link copied')}
                          />
                        }
                      >
                        {labels.share}
                      </Tooltip>
                      <DropdownMenu
                        align="end"
                        style={{ width: 204 }}
                        items={moreMenuItems}
                        trigger={
                          <IconButton
                            size="sm"
                            variant="ghost"
                            label={labels.more}
                            icon={Icons.more}
                          />
                        }
                      />
                    </>
                  )}
                  {hasWorkspacePanel && (
                    <span data-biu="asf-mobile-only">
                      <IconButton
                        ref={workspaceOpener}
                        size="sm"
                        variant="ghost"
                        label={labels.openWorkspace}
                        aria-expanded={visibleDrawer === 'work'}
                        icon={Icons.sidebarRight}
                        onClick={() => setDrawerOpen((d) => (d === 'work' ? null : 'work'))}
                      />
                    </span>
                  )}
                </div>
              </header>
            )}

            {header === false && (
              <div data-biu="asf-mobile-bar">
                <IconButton
                  ref={sidebarOpener}
                  size="sm"
                  variant="ghost"
                  label={labels.openSidebar}
                  aria-expanded={visibleDrawer === 'side'}
                  icon={Icons.sidebarLeft}
                  onClick={() => setDrawerOpen((d) => (d === 'side' ? null : 'side'))}
                />
                {hasWorkspacePanel && (
                  <IconButton
                    ref={workspaceOpener}
                    size="sm"
                    variant="ghost"
                    label={labels.openWorkspace}
                    aria-expanded={visibleDrawer === 'work'}
                    icon={Icons.sidebarRight}
                    onClick={() => setDrawerOpen((d) => (d === 'work' ? null : 'work'))}
                  />
                )}
              </div>
            )}

            {hasWorkspacePanel && (
              <span data-biu="asf-work-open-wrap" aria-hidden={workOpen || undefined}>
                <Tooltip
                  side="bottom"
                  trigger={
                    <IconButton
                      size="sm"
                      variant="ghost"
                      label={labels.openWorkspace}
                      icon={Icons.sidebarRight}
                      tabIndex={workOpen ? -1 : 0}
                      onClick={() => setWorkOpen(true)}
                    />
                  }
                >
                  {labels.openWorkspace}
                </Tooltip>
              </span>
            )}

            <div data-biu="asf-main-surface" data-flush={flushMain || undefined}>
              {flushMain ? (
                <main ref={mainContentRef} id={mainContentId} tabIndex={-1} data-biu="asf-main" data-flush="">
                  {children ?? renderDefaultMain()}
                </main>
              ) : (
                <ScrollArea style={{ flex: 1, minHeight: 0 }}>
                  <main ref={mainContentRef} id={mainContentId} tabIndex={-1} data-biu="asf-main">
                    {children ?? renderDefaultMain()}
                  </main>
                </ScrollArea>
              )}
            </div>
          </div>

          {/* 3. RIGHT WORKSPACE PANEL */}
          <aside
            ref={workspaceRef}
            data-biu="asf-workspace"
            aria-label={labels.workspaceAria}
            inert={workspaceHidden}
            aria-hidden={workspaceHidden || undefined}
            tabIndex={-1}
          >
            {/* Resize handle between main pane & right workspace */}
            {workOpen && (
              <div
                role="separator"
                aria-orientation="vertical"
                aria-label={labels.resizeWorkspace}
                aria-valuenow={workWidth}
                aria-valuemin={MIN_WORK_W}
                aria-valuemax={MAX_WORK_W}
                tabIndex={0}
                data-biu="asf-resize-handle"
                data-edge="work"
                onPointerDown={startResize('work')}
                onDoubleClick={() => setWorkWidth(DEFAULT_WORK_W)}
                onKeyDown={handleResizeKey('work')}
              />
            )}

            <div data-biu="asf-workspace-clip">
              <div data-biu="asf-workspace-inner">
                <div data-biu="asf-bar" data-side="work">
              {panel !== undefined ? (
                <div data-biu="asf-panel-title">{panelTitle ?? labels.workspaceAria}</div>
              ) : (
                <div data-biu="asf-tabstrip" role="tablist" aria-label={labels.workspaceAria}>
                  {tabs.map((tab, index) => {
                    const selected = tab.id === activeTab?.id;
                    const tabIcon =
                      tab.kind === 'terminal'
                        ? Icons.terminal
                        : tab.kind === 'notes'
                          ? Icons.notes
                          : tab.kind === 'doc'
                            ? Icons.doc
                            : Icons.globe;
                    return (
                      <div
                        key={tab.id}
                        data-biu="asf-tab"
                        data-selected={selected || undefined}
                      >
                        <button
                          type="button"
                          role="tab"
                          id={`${workspaceTabsId}-${tab.id}`}
                          aria-controls={`${workspaceTabsId}-panel`}
                          aria-selected={selected}
                          tabIndex={selected ? 0 : -1}
                          data-biu="asf-tab-trigger"
                          onClick={() => setActiveTabId(tab.id)}
                          onKeyDown={(event) => {
                            const { key, currentTarget } = event;
                            const reverse = getComputedStyle(currentTarget).direction === 'rtl';
                            const nextIndex = key === 'Home' ? 0
                              : key === 'End' ? tabs.length - 1
                                : key === 'ArrowRight' || key === 'ArrowLeft'
                                  ? (index + ((key === 'ArrowRight') !== reverse ? 1 : -1) + tabs.length) % tabs.length
                                  : null;
                            if (nextIndex === null) return;
                            event.preventDefault();
                            const next = tabs[nextIndex].id;
                            setActiveTabId(next);
                            currentTarget.ownerDocument.getElementById(`${workspaceTabsId}-${next}`)?.focus();
                          }}
                        >
                          <span data-biu="asf-tab-icon" aria-hidden="true">
                            {tabIcon}
                          </span>
                          <span data-biu="asf-tab-label">{tab.title}</span>
                        </button>
                        <button
                          type="button"
                          data-biu="asf-tab-close"
                          aria-label={labels.closeTab(tab.title)}
                          onClick={() => closeTab(tab.id)}
                        >
                          {Icons.close10}
                        </button>
                      </div>
                    );
                  })}
                  <button
                    type="button"
                    data-biu="asf-tab-add"
                    aria-label={labels.newTab}
                    title={labels.newTab}
                    onClick={addBlankTab}
                  >
                    {Icons.plus}
                  </button>
                </div>
              )}

              <Tooltip
                side="bottom"
                trigger={
                  <IconButton
                    size="sm"
                    variant="ghost"
                    label={labels.closeWorkspace}
                    icon={Icons.sidebarRight}
                    onClick={() => {
                      if (visibleDrawer === 'work') setDrawerOpen(null);
                      else setWorkOpen(false);
                    }}
                  />
                }
              >
                {labels.closeWorkspace}
              </Tooltip>
            </div>

            <div
              data-biu="asf-work-sheet"
              role={panel === undefined ? 'tabpanel' : undefined}
              id={panel === undefined ? `${workspaceTabsId}-panel` : undefined}
              aria-labelledby={panel === undefined && activeTab ? `${workspaceTabsId}-${activeTab.id}` : undefined}
            >
              <ScrollArea style={{ flex: 1, minHeight: 0 }}>
                <div data-biu="asf-work-body">
                  {panel !== undefined ? panel : activeTab?.kind === 'new' && (
                    <>
                      <form
                        data-biu="asf-url-form"
                        onSubmit={(event) => {
                          event.preventDefault();
                          const trimmed = urlQuery.trim();
                          if (!trimmed) return;
                          openOrCreateTab({
                            kind: 'browser',
                            title: trimmed.replace(/^https?:\/\//, '').slice(0, 24),
                            url: trimmed,
                          });
                          setUrlQuery('');
                        }}
                      >
                        <span data-biu="asf-search-icon" aria-hidden="true">
                          {Icons.search}
                        </span>
                        <input
                          type="text"
                          value={urlQuery}
                          onChange={(e) => setUrlQuery(e.target.value)}
                          placeholder={labels.urlPlaceholder}
                          aria-label={labels.urlPlaceholder}
                          data-biu="asf-url-input"
                        />
                      </form>

                      {tools.length > 0 && (
                        <section data-biu="asf-work-section">
                          <div data-biu="asf-work-heading">{labels.toolsHeading}</div>
                          <div data-biu="asf-work-card">
                            {tools.map((tool, index) => {
                              const toolKind =
                                tool.id === 'terminal' ||
                                tool.id === 'browser' ||
                                tool.id === 'notes'
                                  ? tool.id
                                  : 'browser';
                              const menuOpen = openToolMenuId === tool.id;
                              return (
                                <React.Fragment key={tool.id}>
                                  {index > 0 && <div data-biu="asf-inset-divider" aria-hidden="true" />}
                                  <div
                                    data-biu="asf-tool-wrap"
                                    data-menu-open={menuOpen || undefined}
                                  >
                                    <button
                                      type="button"
                                      data-biu="asf-work-row"
                                      data-kind="tool"
                                      onClick={() =>
                                        openOrCreateTab({ kind: toolKind, title: tool.label })
                                      }
                                    >
                                      <span data-biu="asf-tool-tile" aria-hidden="true">
                                        {tool.icon ?? Icons.terminal}
                                      </span>
                                      <span data-biu="asf-work-row-label">{tool.label}</span>
                                      {tool.shortcut && (
                                        <kbd data-biu="asf-tool-kbd">{tool.shortcut}</kbd>
                                      )}
                                    </button>
                                    <DropdownMenu
                                      align="end"
                                      open={menuOpen}
                                      onOpenChange={(v) =>
                                        setOpenToolMenuId(v ? tool.id : null)
                                      }
                                      items={[
                                        {
                                          label: 'Open in new tab',
                                          icon: Icons.plus,
                                          onSelect: () =>
                                            openOrCreateTab(
                                              { kind: toolKind, title: tool.label },
                                              true,
                                            ),
                                        },
                                        {
                                          label: 'Pin to sidebar',
                                          icon: Icons.sidebarLeft,
                                          onSelect: () =>
                                            fireAction(
                                              `pin:${tool.id}`,
                                              `Pinned ${tool.label}`,
                                            ),
                                        },
                                      ]}
                                      trigger={
                                        <button
                                          type="button"
                                          data-biu="asf-tool-more"
                                          aria-label={labels.moreForTool(tool.label)}
                                          onClick={(e) => e.stopPropagation()}
                                        >
                                          {Icons.more}
                                        </button>
                                      }
                                    />
                                  </div>
                                </React.Fragment>
                              );
                            })}
                          </div>
                        </section>
                      )}

                      {suggested.length > 0 && (
                        <section data-biu="asf-work-section">
                          <div data-biu="asf-work-heading">{labels.suggestedHeading}</div>
                          <div data-biu="asf-work-card">
                            {suggested.map((item, index) => (
                              <React.Fragment key={item.id}>
                                {index > 0 && <div data-biu="asf-inset-divider" aria-hidden="true" />}
                                <button
                                  type="button"
                                  data-biu="asf-work-row"
                                  data-kind="suggested"
                                  onClick={() =>
                                    openOrCreateTab({
                                      kind: 'doc',
                                      title: item.title,
                                      url: item.domain,
                                      summary: item.summary,
                                    })
                                  }
                                >
                                  <span data-biu="asf-source-tile" aria-hidden="true">
                                    {item.monogram}
                                  </span>
                                  <span data-biu="asf-source-copy">
                                    <span data-biu="asf-source-title">{item.title}</span>
                                    <span data-biu="asf-source-domain">{item.domain}</span>
                                  </span>
                                  <span data-biu="asf-source-go" aria-hidden="true">
                                    {Icons.arrowUpRight}
                                  </span>
                                </button>
                              </React.Fragment>
                            ))}
                          </div>
                        </section>
                      )}
                    </>
                  )}

                  {panel === undefined && activeTab?.kind === 'terminal' && (
                    <div data-biu="asf-tool-surface" data-kind="terminal">
                      <div data-biu="asf-terminal-line">
                        <span style={{ opacity: 0.5 }}>$</span> pnpm --filter biu-ui build
                      </div>
                      <div data-biu="asf-terminal-line" style={{ opacity: 0.72 }}>
                        ESM Build success in 284ms
                      </div>
                      <div data-biu="asf-terminal-line" style={{ opacity: 0.72 }}>
                        DTS Build success in 1490ms
                      </div>
                      <div data-biu="asf-terminal-line" style={{ color: '#16a34a' }}>
                        ✓ All workspace checks passed
                      </div>
                    </div>
                  )}

                  {panel === undefined && activeTab?.kind === 'notes' && (
                    <div data-biu="asf-tool-surface" data-kind="notes">
                      <textarea
                        value={notesDraft}
                        onChange={(e) => setNotesDraft(e.target.value)}
                        aria-label="Workspace notes"
                        data-biu="asf-notes-area"
                      />
                    </div>
                  )}

                  {panel === undefined && (activeTab?.kind === 'browser' || activeTab?.kind === 'doc') && (
                    <div data-biu="asf-tool-surface" data-kind="doc">
                      <div data-biu="asf-doc-domain">{activeTab.url ?? 'biu.app'}</div>
                      <h4 data-biu="asf-doc-title">{activeTab.title}</h4>
                      <p data-biu="asf-doc-summary">
                        {activeTab.summary ??
                          'Previewing live source context side-by-side without leaving the current thread.'}
                      </p>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => fireAction('open-source', `Cited ${activeTab.title}`)}
                      >
                        Insert into thread
                      </Button>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </div>
              </div>
            </div>
          </aside>

          {/* Optional full-width bottom status bar */}
          {hasBottomBar && <div data-biu="asf-bottombar">{bottomBar}</div>}

          {/* Global Search / Command Palette Dialog */}
          <Dialog
            open={searchOpen}
            onOpenChange={setSearchOpen}
            title={labels.commandDialogTitle}
            size="medium"
            contained
          >
            <div style={{ padding: 8 }}>
              <CommandMenu
                groups={commandGroups}
                onRun={runCommand}
                onClose={() => setSearchOpen(false)}
                autoFocus
              />
            </div>
          </Dialog>
        </div>
      </div>
    </>
  );
}

const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;

@layer components.biu-tokens {
  [data-biu="app-shell-flat"] {
    --asf-page: #f8f8f8;
    --asf-panel: #ffffff;
    --asf-work-tray: #fbfbfb;
    --asf-card: #ffffff;
    --asf-surface: #ffffff;
    --asf-line: rgba(15, 23, 42, .06);
    --asf-inset-line: rgba(15, 23, 42, .045);
    --asf-line-strong: rgba(15, 23, 42, .11);
    --asf-ink: rgba(15, 23, 42, .88);
    --asf-muted: var(--biu-color-supporting, rgba(15, 23, 42, .62));
    --asf-faint: var(--biu-color-supporting, rgba(15, 23, 42, .60));
    --asf-hover: rgba(15, 23, 42, .035);
    --asf-select: rgba(15, 23, 42, .055);
    --asf-tile-bg: rgba(15, 23, 42, .042);
    --asf-accent: #0070d6;
    --asf-card-shadow: 0 0 0 .5px rgba(15, 23, 42, .09), 0 1px 2px rgba(15, 23, 42, .035);
    --asf-card-shadow-hover: 0 0 0 1px rgba(15, 23, 42, .1), 0 2px 6px rgba(15, 23, 42, .05);
    --asf-sheet-shadow: 0 -.5px 0 rgba(15, 23, 42, .06), 0 -1px 2px rgba(15, 23, 42, .025);
    --asf-head-h: 48px;
    --asf-ease: cubic-bezier(.22, 1, .36, 1);
  }
}

@layer components.biu-base {
  [data-biu="app-shell-flat-frame"] {
    box-sizing: border-box;
    container-type: inline-size;
    container-name: asf;
    width: 100%;
    height: 100%;
    min-height: min(620px, 100dvh);
  }
  [data-biu="app-shell-flat"] {
    position: relative;
    box-sizing: border-box;
    display: grid;
    --asf-side-col: var(--asf-side-w, 264px);
    --asf-drawer-mode: 0;
    --asf-work-col: 0px;
    grid-template-columns: var(--asf-side-col) minmax(0, 1fr) var(--asf-work-col);
    width: 100%;
    height: 100%;
    min-height: inherit;
    background: var(--asf-panel);
    color: var(--asf-ink);
    font-family: var(--biu-font-sans, Inter, system-ui, sans-serif);
    font-size: 13px;
    line-height: 18px;
    overflow: hidden;
    transition: grid-template-columns 420ms var(--asf-ease);
  }
  [data-biu="app-shell-flat"][data-has-rail] {
    grid-template-columns: var(--asf-rail-w, 52px) var(--asf-side-col) minmax(0, 1fr) var(--asf-work-col);
  }
  [data-biu="asf-skip-link"] {
    position: absolute;
    z-index: 30;
    inset-block-start: 8px;
    inset-inline-start: 8px;
    padding: 6px 12px;
    border-radius: var(--biu-radius-control, 8px);
    background: var(--asf-panel);
    color: var(--asf-ink);
    outline: 2px solid var(--biu-color-focus, #0077ff);
  }
  [data-biu="asf-skip-link"]:not(:focus) {
    width: 1px;
    height: 1px;
    padding: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  [data-biu="app-shell-flat"][data-has-topbar]:not([data-has-bottombar]) {
    grid-template-rows: auto minmax(0, 1fr);
  }
  [data-biu="app-shell-flat"][data-has-bottombar]:not([data-has-topbar]) {
    grid-template-rows: minmax(0, 1fr) auto;
  }
  [data-biu="app-shell-flat"][data-has-topbar][data-has-bottombar] {
    grid-template-rows: auto minmax(0, 1fr) auto;
  }
  [data-biu="app-shell-flat"][data-rail] {
    --asf-side-col: 48px;
  }
  [data-biu="app-shell-flat"][data-collapse-mode="hide"][data-collapsed] {
    --asf-side-col: 0px;
  }
  [data-biu="app-shell-flat"][data-work-open="true"] {
    --asf-work-col: var(--asf-work-w, 356px);
  }
  [data-biu="app-shell-flat"][data-resizing] {
    transition: none;
    user-select: none;
  }

  /* Optional Full-Width Top Bar / Window Tab Strip */
  [data-biu="asf-topbar"] {
    grid-column: 1 / -1;
    grid-row: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    background: var(--asf-page);
    border-bottom: 1px solid var(--asf-line);
    z-index: 4;
  }
  [data-biu="app-shell-flat"][data-layout="inset"] [data-biu="asf-topbar"] {
    border-bottom: 0;
  }

  /* Optional Persistent Far-Left Primary Icon Rail (Dual-Rail Shell) */
  [data-biu="asf-rail"] {
    position: relative;
    min-width: 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    background: var(--asf-page);
    border-inline-end: 1px solid var(--asf-line);
    overflow-y: auto;
    overflow-x: hidden;
    overscroll-behavior: contain;
    scrollbar-width: none;
    z-index: 3;
  }
  [data-biu="asf-rail"]::-webkit-scrollbar {
    display: none;
  }

  /* Optional Full-Width Bottom Status Bar */
  [data-biu="asf-bottombar"] {
    grid-column: 1 / -1;
    min-width: 0;
    display: flex;
    align-items: center;
    background: var(--asf-page);
    border-top: 1px solid var(--asf-line);
    z-index: 4;
  }
  [data-biu="app-shell-flat"][data-layout="inset"] [data-biu="asf-bottombar"] {
    border-top: 0;
  }

  /* Shared steady chevron */
  [data-biu="asf-chevron"] {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 13px;
    height: 13px;
    flex: none;
    line-height: 0;
    color: var(--asf-faint);
  }

  /* Account dropdown rich header */
  [data-biu="asf-account-head"] {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }
  [data-biu="asf-account-copy"] {
    display: grid;
    gap: 1px;
    min-width: 0;
  }
  [data-biu="asf-account-copy"] b {
    font-size: 13px;
    line-height: 18px;
    font-weight: 560;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  [data-biu="asf-account-copy"] small {
    font-size: 12px;
    line-height: 16px;
    opacity: .56;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* Left Sidebar */
  [data-biu="asf-sidebar"] {
    position: relative;
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    background: var(--asf-page);
    border-inline-end: 1px solid var(--asf-line);
    transition: border-color 260ms ease;
    z-index: 2;
  }
  [data-biu="app-shell-flat"][data-collapse-mode="hide"][data-collapsed] [data-biu="asf-sidebar"] {
    border-inline-end-color: transparent;
    pointer-events: none;
  }
  [data-biu="asf-sidebar-clip"] {
    flex: 1;
    min-width: 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  [data-biu="app-shell-flat"][data-collapse-mode="hide"] [data-biu="asf-sidebar-clip"] {
    opacity: 1;
    visibility: visible;
    transition: opacity 260ms ease 60ms, visibility 0s;
  }
  [data-biu="app-shell-flat"][data-collapse-mode="hide"][data-collapsed] [data-biu="asf-sidebar-clip"] {
    opacity: 0;
    visibility: hidden;
    transition: opacity 200ms ease, visibility 0s linear 240ms;
  }

  [data-biu="asf-bar"] {
    position: relative;
    flex: none;
    height: var(--asf-head-h);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 0 9px;
    box-sizing: border-box;
  }
  [data-biu="asf-bar"][data-side="main"] {
    padding: 0 12px 0 16px;
    background: var(--asf-panel);
    transition: padding-inline-end 420ms var(--asf-ease);
  }
  [data-biu="app-shell-flat"][data-work-open="false"] [data-biu="asf-bar"][data-side="main"] {
    padding-inline-end: 46px;
  }
  [data-biu="asf-bar"][data-side="work"] {
    padding: 0 10px;
    background: var(--asf-work-tray);
  }
  [data-biu="asf-bar"][data-side="left"] {
    width: var(--asf-side-w, 264px);
    flex-shrink: 0;
  }

  [data-biu="asf-workspace-btn"] {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 30px;
    padding: 0 8px 0 6px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--asf-ink);
    font: inherit;
    font-weight: 560;
    cursor: pointer;
    min-width: 0;
    transition: background-color 140ms ease;
  }
  [data-biu="asf-workspace-btn"]:hover {
    background: var(--asf-hover);
  }
  [data-biu="asf-workspace-name"] {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  [data-biu="asf-logo"] {
    width: 18px;
    height: 18px;
    border-radius: 5px;
    background: var(--asf-card);
    box-shadow: var(--asf-card-shadow);
    color: var(--asf-ink);
    font-size: 11px;
    font-weight: 620;
    display: grid;
    place-items: center;
    flex: none;
    transition: opacity 140ms ease;
  }
  [data-biu="app-shell-flat"][data-rail] :is([data-biu="asf-workspace-name"], [data-biu="asf-workspace-btn"] [data-biu="asf-chevron"]) {
    display: none;
  }
  [data-biu="app-shell-flat"][data-rail] [data-biu="asf-workspace-btn"] {
    width: 30px;
    padding: 0 6px;
    pointer-events: none;
  }

  /* Collapsed rail expand button overlays A logo smoothly on sidebar hover */
  [data-biu="asf-rail-expand"] {
    position: absolute;
    top: 10px;
    inset-inline-start: 9px;
    width: 30px;
    height: 28px;
    padding: 0;
    margin: 0;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--asf-ink);
    display: inline-grid;
    place-items: center;
    line-height: 0;
    cursor: pointer;
    opacity: 0;
    transition: opacity 140ms ease, background-color 140ms ease;
  }
  [data-biu="asf-rail-expand"]:hover {
    background: var(--asf-hover);
  }
  [data-biu="app-shell-flat"][data-rail]:not([data-collapsing]) [data-biu="asf-sidebar"]:hover [data-biu="asf-rail-expand"],
  [data-biu="app-shell-flat"][data-rail] [data-biu="asf-rail-expand"]:focus-visible {
    opacity: 1;
  }
  [data-biu="app-shell-flat"][data-rail]:not([data-collapsing]) [data-biu="asf-sidebar"]:hover [data-biu="asf-logo"],
  [data-biu="app-shell-flat"][data-rail] [data-biu="asf-bar"][data-side="left"]:has([data-biu="asf-rail-expand"]:focus-visible) [data-biu="asf-logo"] {
    opacity: 0;
  }

  /* Sidebar Body — fixed inner width prevents mid-transition wrap/squish */
  [data-biu="asf-sidebar-body"] {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    padding: 2px 9px 10px;
    gap: 10px;
  }
  [data-biu="asf-sidebar-body"] > * {
    flex-shrink: 0;
    width: calc(var(--asf-side-w, 264px) - 18px);
  }

  [data-biu="asf-search-wrap"] {
    flex: none;
  }
  [data-biu="asf-search-btn"] {
    width: 100%;
    height: 30px;
    padding: 0 6px 0 8px;
    margin: 0;
    border: 0;
    border-radius: 8px;
    background: var(--asf-card);
    box-shadow: var(--asf-card-shadow);
    color: var(--asf-muted);
    font: inherit;
    font-size: 13px;
    display: flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
    transition: box-shadow 140ms ease, color 140ms ease, background-color 140ms ease;
  }
  [data-biu="asf-search-btn"]:hover {
    color: var(--asf-ink);
    box-shadow: var(--asf-card-shadow-hover);
  }
  [data-biu="app-shell-flat"][data-rail] [data-biu="asf-search-btn"] {
    width: 30px;
    padding: 0 8px;
    background: transparent;
    box-shadow: none;
  }
  [data-biu="app-shell-flat"][data-rail] [data-biu="asf-search-btn"]:hover {
    background: var(--asf-hover);
  }
  [data-biu="asf-search-icon"] {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    color: var(--asf-faint);
  }
  [data-biu="asf-search-text"] {
    flex: 1;
    text-align: start;
    color: var(--asf-muted);
    opacity: .76;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  [data-biu="asf-search-kbd"] {
    flex: none;
    margin-inline-start: auto;
    padding: 0 5px;
    border-radius: 4px;
    box-shadow: inset 0 0 0 .5px var(--asf-line-strong);
    color: var(--asf-faint);
    font-family: inherit;
    font-size: 11px;
    line-height: 18px;
    font-weight: 500;
  }

  /* Sidebar scrollable nav rail — scrollbar hidden to avoid colliding with badges & 48px rail icons */
  [data-biu="asf-sidebar-scroll"] {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overflow-x: hidden;
    overscroll-behavior: contain;
    scrollbar-width: none;
  }
  [data-biu="asf-sidebar-scroll"]::-webkit-scrollbar {
    display: none;
  }
  [data-biu="asf-sidebar-scroll"] :is(button, a, [tabindex]):focus-visible {
    outline-offset: -2px;
  }

  /* Nav & Projects */
  [data-biu="asf-nav"] {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  [data-biu="asf-nav-item"] {
    width: 100%;
    height: 30px;
    padding: 0 6px 0 7px;
    margin: 0;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--asf-muted);
    font: inherit;
    font-weight: 460;
    display: flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
    text-align: start;
    transition: background-color 140ms ease, color 140ms ease;
  }
  [data-biu="asf-nav-item"]:hover {
    background: var(--asf-hover);
    color: var(--asf-ink);
  }
  [data-biu="asf-nav-item"][data-active] {
    background: var(--asf-select);
    color: var(--asf-ink);
    font-weight: 540;
  }
  [data-biu="asf-nav-icon"] {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 16px;
    height: 16px;
    flex: none;
    opacity: .72;
    transition: opacity 140ms ease;
  }
  [data-biu="asf-nav-item"]:is(:hover, [data-active]) [data-biu="asf-nav-icon"] {
    opacity: 1;
  }
  [data-biu="asf-nav-label"] {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  [data-biu="asf-nav-badge"] {
    flex: none;
    min-width: 18px;
    height: 18px;
    padding: 0 4px;
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 11px;
    line-height: 1;
    font-weight: 500;
    color: var(--asf-faint);
    font-variant-numeric: tabular-nums;
  }
  [data-biu="asf-nav-kbd"] {
    flex: none;
    min-width: 18px;
    height: 18px;
    padding: 0 4px;
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 4px;
    box-shadow: inset 0 0 0 .5px var(--asf-line-strong);
    color: var(--asf-faint);
    font-family: inherit;
    font-size: 10.5px;
    line-height: 1;
    font-weight: 500;
  }
  [data-biu="app-shell-flat"][data-rail] [data-biu="asf-nav-item"] {
    width: 30px;
    padding: 0 7px;
    flex: none;
  }
  [data-biu="app-shell-flat"][data-rail] :is([data-biu="asf-nav-label"], [data-biu="asf-nav-badge"], [data-biu="asf-nav-kbd"]) {
    display: none;
  }

  [data-biu="asf-projects"] {
    margin-top: 14px;
    display: flex;
    flex-direction: column;
    gap: 3px;
  }
  [data-biu="asf-projects"]:first-child {
    margin-top: 2px;
  }
  [data-biu="asf-section-row"] {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 4px;
    min-width: 0;
  }
  [data-biu="asf-section-badge"] {
    font-size: 11px;
    font-variant-numeric: tabular-nums;
    opacity: .72;
  }
  [data-biu="asf-section-action"] {
    flex: none;
    display: inline-flex;
    align-items: center;
    gap: 2px;
    padding-inline-end: 2px;
    color: var(--asf-faint);
  }
  [data-biu="app-shell-flat"][data-rail] [data-biu="asf-section-action"],
  [data-biu="app-shell-flat"][data-rail] [data-biu="asf-section-badge"] {
    display: none;
  }
  [data-biu="asf-section-label"],
  [data-biu="asf-section-btn"] {
    height: 20px;
    padding: 0 7px;
    margin: 0;
    border: 0;
    border-radius: 6px;
    background: transparent;
    font: inherit;
    font-size: 12px;
    line-height: 16px;
    font-weight: 500;
    color: var(--asf-faint);
    white-space: nowrap;
    overflow: hidden;
    display: flex;
    align-items: center;
    gap: 4px;
    transition: color 140ms ease, background-color 140ms ease;
  }
  [data-biu="asf-section-btn"] {
    width: fit-content;
    cursor: pointer;
  }
  [data-biu="asf-section-btn"]:hover {
    color: var(--asf-muted);
    background: var(--asf-hover);
  }
  [data-biu="asf-section-chev"] {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 12px;
    height: 12px;
    opacity: .72;
    transition: transform 160ms var(--asf-ease);
  }
  [data-biu="asf-section-chev"][data-open] {
    transform: rotate(90deg);
  }
  [data-biu="app-shell-flat"][data-rail] :is([data-biu="asf-section-label"], [data-biu="asf-section-btn"]) {
    width: 30px;
    padding: 0;
    color: transparent;
    pointer-events: none;
    background: linear-gradient(var(--asf-line-strong), var(--asf-line-strong)) 1px 50% / 28px .5px no-repeat;
  }
  [data-biu="app-shell-flat"][data-rail] [data-biu="asf-section-chev"] {
    display: none;
  }
  [data-biu="asf-custom-footer"] {
    display: flex;
    flex-direction: column;
    gap: 2px;
    max-height: 240px;
    opacity: 1;
    transition: max-height 340ms var(--asf-ease), opacity 160ms ease;
  }
  [data-biu="app-shell-flat"][data-rail] [data-biu="asf-custom-footer"]:not([data-adaptive]) {
    max-height: 0;
    opacity: 0;
    overflow: hidden;
    pointer-events: none;
    margin-top: -4px;
  }
  [data-biu="app-shell-flat"][data-rail] [data-biu="asf-custom-footer"][data-adaptive] {
    width: 30px;
    align-items: center;
  }

  /* Sidebar Footer Stack */
  [data-biu="asf-sidebar-footer"] {
    position: relative;
    flex: none;
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding-top: 4px;
  }
  [data-biu="asf-footer-cards"] {
    display: flex;
    flex-direction: column;
    gap: 8px;
    max-height: 320px;
    opacity: 1;
    transition: max-height 340ms var(--asf-ease), opacity 160ms ease;
  }
  [data-biu="app-shell-flat"][data-rail] [data-biu="asf-footer-cards"] {
    max-height: 0;
    opacity: 0;
    overflow: hidden;
    pointer-events: none;
    margin-bottom: -8px;
  }

  /* Stacked Promo Deck */
  [data-biu="asf-promo-deck"] {
    position: relative;
  }
  [data-biu="asf-promo-deck"][data-stacked] {
    padding-top: 30px;
  }
  [data-biu="asf-promo-back"] {
    position: absolute;
    inset-inline: 10px;
    top: 0;
    height: 48px;
    padding: 9px 9px 0 10px;
    box-sizing: border-box;
    border-radius: 12px 12px 0 0;
    background: var(--asf-card);
    box-shadow: var(--asf-card-shadow);
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    font-size: 11.5px;
    line-height: 15px;
    font-weight: 500;
    color: var(--asf-accent);
    opacity: .78;
    pointer-events: none;
  }
  [data-biu="asf-promo-back-x"] {
    display: inline-grid;
    place-items: center;
    width: 18px;
    height: 18px;
    margin: -2px -2px 0 0;
    color: var(--asf-faint);
  }
  [data-biu="asf-promo-card"] {
    position: relative;
    z-index: 1;
    border-radius: 12px;
    background: var(--asf-card);
    box-shadow: var(--asf-card-shadow);
    overflow: hidden;
  }
  [data-biu="asf-promo-top"] {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 10px 0;
  }
  [data-biu="asf-promo-eyebrow"] {
    font-size: 11.5px;
    line-height: 15px;
    font-weight: 520;
    color: var(--asf-accent);
  }
  [data-biu="asf-promo-dismiss"] {
    flex: none;
    box-sizing: border-box;
    width: 18px;
    height: 18px;
    padding: 0;
    margin: -2px -2px 0 0;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: var(--asf-faint);
    display: inline-grid;
    place-items: center;
    line-height: 0;
    cursor: pointer;
    transition: background-color 120ms ease, color 120ms ease;
  }
  [data-biu="asf-promo-dismiss"]:hover {
    background: var(--asf-hover);
    color: var(--asf-ink);
  }
  [data-biu="asf-promo-title"] {
    padding: 4px 10px 10px;
    font-size: 13px;
    line-height: 18px;
    font-weight: 520;
    color: var(--asf-ink);
  }
  [data-biu="asf-promo-link"] {
    width: 100%;
    height: 34px;
    padding: 0 10px;
    margin: 0;
    border: 0;
    border-top: 1px solid var(--asf-inset-line);
    background: transparent;
    color: var(--asf-muted);
    font: inherit;
    font-size: 12.5px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    cursor: pointer;
    transition: background-color 140ms ease, color 140ms ease;
  }
  [data-biu="asf-promo-link"]:hover {
    background: var(--asf-hover);
    color: var(--asf-ink);
  }

  /* Setup Guide Card (anchored slot so expanded sheet pops upward smoothly) */
  [data-biu="asf-setup-slot"] {
    position: relative;
    min-height: 70px;
  }
  [data-biu="asf-setup"] {
    border-radius: 12px;
    background: var(--asf-card);
    box-shadow: var(--asf-card-shadow);
    overflow: hidden;
    transition: box-shadow 200ms ease;
  }
  [data-biu="asf-setup"]:not([data-expanded]):hover {
    box-shadow: var(--asf-card-shadow-hover);
  }
  [data-biu="asf-setup"][data-expanded] {
    position: absolute;
    bottom: 0;
    inset-inline: 0;
    z-index: 8;
    box-shadow: 0 0 0 .5px rgba(15, 23, 42, .1), 0 10px 26px -10px rgba(15, 23, 42, .18);
    animation: asf-guide-in 260ms var(--asf-ease);
  }
  @keyframes asf-guide-in {
    from {
      opacity: .6;
      transform: translateY(8px);
    }
  }
  [data-biu="asf-setup-summary"] {
    width: 100%;
    padding: 10px 10px 9px;
    margin: 0;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: start;
    display: grid;
    gap: 3px;
    cursor: pointer;
  }
  [data-biu="asf-setup-panel"] {
    padding: 10px 10px 8px;
    display: grid;
    gap: 8px;
  }
  [data-biu="asf-setup-head"] {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
  }
  [data-biu="asf-setup-title"] {
    font-size: 13px;
    line-height: 18px;
    font-weight: 540;
    color: var(--asf-ink);
  }
  [data-biu="asf-setup-bar-row"] {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  [data-biu="asf-setup-bar-row"] [data-biu="asf-progress-track"] {
    flex: 1;
    margin-top: 0;
  }
  [data-biu="asf-setup-count"] {
    font-size: 11.5px;
    font-weight: 500;
    color: var(--asf-muted);
    font-variant-numeric: tabular-nums;
  }
  [data-biu="asf-setup-meta"] {
    display: flex;
    align-items: center;
    gap: 5px;
    font-size: 12.5px;
    line-height: 17px;
    color: var(--asf-muted);
    font-variant-numeric: tabular-nums;
  }
  [data-biu="asf-setup-accent"] {
    color: var(--asf-accent);
    font-weight: 500;
  }
  [data-biu="asf-progress-track"] {
    height: 4px;
    margin-top: 5px;
    border-radius: 2px;
    background: rgba(128, 128, 128, .12);
    overflow: hidden;
  }
  [data-biu="asf-progress-fill"] {
    height: 100%;
    min-width: 6px;
    border-radius: inherit;
    background: var(--asf-accent);
    transition: width 500ms var(--asf-ease);
  }
  [data-biu="asf-setup-groups"] {
    display: grid;
    gap: 2px;
  }
  [data-biu="asf-setup-group-btn"] {
    width: 100%;
    height: 28px;
    padding: 0 4px;
    margin: 0;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: var(--asf-muted);
    font: inherit;
    font-size: 12px;
    font-weight: 540;
    display: flex;
    align-items: center;
    justify-content: space-between;
    cursor: pointer;
    transition: background-color 120ms ease, color 120ms ease;
  }
  [data-biu="asf-setup-group-btn"]:hover {
    background: var(--asf-hover);
    color: var(--asf-ink);
  }
  [data-biu="asf-setup-group-chev"] {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 13px;
    height: 13px;
    color: var(--asf-faint);
    transition: transform 160ms var(--asf-ease);
  }
  [data-biu="asf-setup-group-chev"][data-open] {
    transform: rotate(90deg);
  }
  [data-biu="asf-setup-items"] {
    display: grid;
    gap: 2px;
    padding: 2px 0 4px;
  }
  [data-biu="asf-step-row"] {
    position: relative;
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 26px;
    padding: 0 6px;
    border-radius: 6px;
    font-size: 12px;
    line-height: 16px;
    color: var(--asf-ink);
    cursor: pointer;
    transition: background-color 120ms ease;
  }
  [data-biu="asf-step-row"]:hover:not([data-disabled]) {
    background: var(--asf-hover);
  }
  [data-biu="asf-step-row"][data-done] [data-biu="asf-step-label"] {
    color: var(--asf-muted);
    text-decoration: line-through;
  }
  [data-biu="asf-step-row"][data-disabled] {
    color: var(--asf-faint);
    cursor: default;
  }
  [data-biu="asf-step-input"] {
    position: absolute;
    inset: 0;
    opacity: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    cursor: inherit;
  }
  [data-biu="asf-step-row"]:has([data-biu="asf-step-input"]:focus-visible) {
    outline: 2px solid var(--biu-color-focus, rgba(0, 112, 214, .65));
    outline-offset: -2px;
  }

  /* User Profile Footer */
  [data-biu="asf-user-btn"] {
    width: 100%;
    height: 34px;
    padding: 0 7px 0 5px;
    margin: 0;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--asf-ink);
    font: inherit;
    font-weight: 520;
    display: flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
    transition: background-color 140ms ease;
  }
  [data-biu="asf-user-btn"]:hover {
    background: var(--asf-hover);
  }
  [data-biu="asf-user-name"] {
    flex: 1;
    min-width: 0;
    text-align: start;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  [data-biu="app-shell-flat"][data-rail] [data-biu="asf-user-btn"] {
    width: 30px;
    padding: 0 3px;
  }
  [data-biu="app-shell-flat"][data-rail] :is([data-biu="asf-user-name"], [data-biu="asf-user-btn"] [data-biu="asf-chevron"]) {
    display: none;
  }

  /* Main Pane */
  [data-biu="asf-main-col"] {
    position: relative;
    min-width: 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
    background: var(--asf-panel);
  }
  [data-biu="asf-main-surface"] {
    flex: 1;
    min-width: 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
    background: var(--asf-panel);
  }
  [data-biu="asf-mobile-bar"] {
    display: none;
    flex: none;
    height: var(--asf-head-h);
    align-items: center;
    justify-content: space-between;
    padding: 0 10px;
    box-sizing: border-box;
  }
  [data-biu="asf-main-left"],
  [data-biu="asf-main-right"] {
    display: flex;
    align-items: center;
    gap: 2px;
    min-width: 0;
  }
  [data-biu="asf-title-btn"] {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 30px;
    padding: 0 8px;
    margin: 0 0 0 -8px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--asf-ink);
    font: inherit;
    font-weight: 540;
    cursor: pointer;
    transition: background-color 140ms ease;
  }
  [data-biu="asf-title-btn"]:hover {
    background: var(--asf-hover);
  }
  [data-biu="asf-notice"] {
    font-size: 11.5px;
    padding: 2px 8px;
    margin-inline-end: 4px;
    border-radius: 99px;
    background: var(--asf-hover);
    color: var(--asf-muted);
    white-space: nowrap;
  }
  [data-biu="asf-main-col"] [data-biu="scroll-content"] {
    min-height: 100%;
    display: flex;
    flex-direction: column;
  }
  [data-biu="asf-main"] {
    box-sizing: border-box;
    flex: 1 1 auto;
    min-height: 100%;
    padding: 24px;
    display: flex;
    flex-direction: column;
  }
  [data-biu="asf-main"][data-flush] {
    height: 100%;
    min-height: 0;
    padding: 0;
    overflow: hidden;
  }

  [data-biu="asf-side-open-wrap"] {
    position: absolute;
    top: 10px;
    inset-inline-start: 12px;
    z-index: 10;
    display: inline-flex;
    visibility: hidden;
    opacity: 0;
    pointer-events: none;
    transition: opacity 200ms ease, visibility 0s 200ms;
  }
  [data-biu="app-shell-flat"][data-collapse-mode="hide"][data-collapsed] [data-biu="asf-side-open-wrap"] {
    visibility: visible;
    opacity: 1;
    pointer-events: auto;
    transition: opacity 260ms ease 160ms, visibility 0s;
  }
  [data-biu="app-shell-flat"][data-collapse-mode="hide"][data-collapsed]:not([data-has-topbar]) [data-biu="asf-bar"][data-side="main"] {
    padding-inline-start: 46px;
  }

  [data-biu="asf-work-open-wrap"] {
    position: absolute;
    top: 10px;
    inset-inline-end: 12px;
    z-index: 10;
    display: inline-flex;
    visibility: hidden;
    opacity: 0;
    pointer-events: none;
    transition: opacity 200ms ease, visibility 0s 200ms;
  }
  [data-biu="app-shell-flat"][data-work-open="false"] [data-biu="asf-work-open-wrap"] {
    visibility: visible;
    opacity: 1;
    pointer-events: auto;
    transition: opacity 260ms ease 160ms, visibility 0s;
  }

  /* Right Workspace Panel — fixed inner width glides & clips smoothly without text reflow */
  [data-biu="asf-workspace"] {
    position: relative;
    min-width: 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
    background: var(--asf-work-tray);
    border-inline-start: 1px solid var(--asf-line);
    transition: border-color 260ms ease;
  }
  [data-biu="app-shell-flat"][data-work-open="false"] [data-biu="asf-workspace"] {
    border-inline-start-color: transparent;
    pointer-events: none;
  }
  [data-biu="asf-workspace-clip"] {
    flex: 1;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
  }
  [data-biu="asf-workspace-inner"] {
    width: var(--asf-work-w, 356px);
    height: 100%;
    display: flex;
    flex-direction: column;
    visibility: visible;
    opacity: 1;
    translate: 0 0;
    transition: opacity 260ms ease, translate 420ms var(--asf-ease), visibility 0s;
  }
  [data-biu="app-shell-flat"][data-work-open="false"] [data-biu="asf-workspace-inner"] {
    visibility: hidden;
    opacity: 0;
    translate: 16px 0;
    transition: opacity 200ms ease, translate 420ms var(--asf-ease), visibility 0s 420ms;
  }
  [data-biu="app-shell-flat"][data-resizing] [data-biu="asf-workspace-inner"] {
    transition: none;
  }
  [data-biu="asf-panel-title"] {
    padding-inline: 4px;
    font-size: 13px;
    font-weight: 540;
    color: var(--asf-ink);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  [data-biu="asf-tabstrip"] {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 2px;
    overflow-x: auto;
    scrollbar-width: none;
  }
  [data-biu="asf-tabstrip"]::-webkit-scrollbar {
    display: none;
  }
  [data-biu="asf-tab"] {
    position: relative;
    flex: 0 1 148px;
    min-width: 86px;
    height: 28px;
    padding: 0 24px 0 9px;
    box-sizing: border-box;
    border-radius: 7px;
    display: inline-flex;
    align-items: center;
    color: var(--asf-muted);
    transition: background-color 140ms ease, color 140ms ease, box-shadow 140ms ease;
  }
  [data-biu="asf-tab"]:not([data-selected]):hover {
    background: var(--asf-hover);
    color: var(--asf-ink);
  }
  [data-biu="asf-tab"][data-selected] {
    background: var(--asf-card);
    box-shadow: var(--asf-card-shadow);
    color: var(--asf-ink);
  }
  [data-biu="asf-tab-trigger"] {
    flex: 1;
    min-width: 0;
    height: 100%;
    padding: 0;
    margin: 0;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    font-size: 12.5px;
    font-weight: 500;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    cursor: pointer;
  }
  [data-biu="asf-tab-icon"] {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    opacity: .68;
  }
  [data-biu="asf-tab"][data-selected] [data-biu="asf-tab-icon"] {
    opacity: .88;
  }
  [data-biu="asf-tab-label"] {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  [data-biu="asf-tab-close"] {
    position: absolute;
    top: 50%;
    inset-inline-end: 5px;
    transform: translateY(-50%);
    box-sizing: border-box;
    width: 16px;
    height: 16px;
    padding: 0;
    margin: 0;
    border: 0;
    border-radius: 4px;
    background: transparent;
    color: var(--asf-muted);
    display: inline-grid;
    place-items: center;
    line-height: 0;
    cursor: pointer;
    opacity: 0;
    transition: opacity 120ms ease, background-color 120ms ease, color 120ms ease;
  }
  [data-biu="asf-tab"]:is([data-selected], :hover, :focus-within) [data-biu="asf-tab-close"] {
    opacity: 1;
  }
  [data-biu="asf-tab-close"]:hover {
    background: var(--asf-hover);
    color: var(--asf-ink);
  }
  [data-biu="asf-tab-add"] {
    flex: none;
    box-sizing: border-box;
    width: 28px;
    height: 28px;
    padding: 0;
    margin: 0;
    border: 0;
    border-radius: 7px;
    background: transparent;
    color: var(--asf-muted);
    display: inline-grid;
    place-items: center;
    line-height: 0;
    cursor: pointer;
    transition: background-color 120ms ease, color 120ms ease;
  }
  [data-biu="asf-tab-add"]:hover {
    background: var(--asf-hover);
    color: var(--asf-ink);
  }

  /* Workspace Body Sheet */
  [data-biu="asf-work-sheet"] {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    border-radius: 10px 10px 0 0;
    background: var(--asf-panel);
    box-shadow: var(--asf-sheet-shadow);
    overflow: hidden;
  }
  [data-biu="asf-work-body"] {
    padding: 16px 14px 20px;
    display: flex;
    flex-direction: column;
    gap: 20px;
  }
  [data-biu="asf-url-form"] {
    height: 34px;
    padding: 0 12px;
    border-radius: 10px;
    background: var(--asf-card);
    box-shadow: var(--asf-card-shadow);
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--asf-faint);
    transition: box-shadow 140ms ease;
  }
  [data-biu="asf-url-form"]:focus-within {
    box-shadow: inset 0 0 0 1px var(--asf-line-strong), 0 1px 3px rgba(15, 23, 42, .05);
  }
  [data-biu="asf-url-input"] {
    flex: 1;
    min-width: 0;
    height: 100%;
    border: 0;
    outline: 0;
    background: transparent;
    color: var(--asf-ink);
    font: inherit;
    font-size: 13px;
  }
  [data-biu="asf-url-input"]::placeholder {
    color: var(--asf-faint);
  }

  [data-biu="asf-work-section"] {
    display: grid;
    gap: 8px;
  }
  [data-biu="asf-work-heading"] {
    padding: 0 4px;
    font-size: 12px;
    line-height: 16px;
    font-weight: 500;
    color: var(--asf-muted);
    opacity: .76;
  }
  [data-biu="asf-work-card"] {
    padding: 4px;
    border-radius: 12px;
    background: var(--asf-card);
    box-shadow: var(--asf-card-shadow);
  }
  [data-biu="asf-inset-divider"] {
    height: 1px;
    margin-inline: 44px 8px;
    background: var(--asf-inset-line);
  }
  [data-biu="asf-tool-wrap"] {
    position: relative;
  }
  [data-biu="asf-work-row"] {
    width: 100%;
    padding: 7px 8px;
    margin: 0;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--asf-ink);
    font: inherit;
    display: flex;
    align-items: center;
    gap: 10px;
    text-align: start;
    cursor: pointer;
    transition: background-color 140ms ease;
  }
  [data-biu="asf-work-row"][data-kind="tool"] {
    min-height: 40px;
  }
  [data-biu="asf-work-row"][data-kind="suggested"] {
    min-height: 48px;
  }
  [data-biu="asf-work-row"]:hover,
  [data-biu="asf-tool-wrap"]:is(:hover, [data-menu-open]) [data-biu="asf-work-row"] {
    background: var(--asf-hover);
  }
  [data-biu="asf-work-row-label"] {
    flex: 1;
    font-weight: 510;
  }
  [data-biu="asf-tool-tile"],
  [data-biu="asf-source-tile"] {
    flex: none;
    width: 26px;
    height: 26px;
    border-radius: 7px;
    background: var(--asf-tile-bg);
    color: var(--asf-muted);
    display: grid;
    place-items: center;
    font-size: 11.5px;
    font-weight: 560;
  }

  /* Tools shortcut <-> More (⋯) hover crossfade */
  [data-biu="asf-tool-kbd"] {
    flex: none;
    padding: 1px 6px;
    border-radius: 6px;
    background: var(--asf-tile-bg);
    color: var(--asf-faint);
    font-family: inherit;
    font-size: 11px;
    line-height: 18px;
    font-weight: 500;
    transition: opacity 140ms ease;
  }
  [data-biu="asf-tool-wrap"]:is(:hover, :focus-within, [data-menu-open]) [data-biu="asf-tool-kbd"] {
    opacity: 0;
  }
  [data-biu="asf-tool-more"] {
    position: absolute;
    top: 50%;
    inset-inline-end: 6px;
    transform: translateY(-50%);
    box-sizing: border-box;
    width: 28px;
    height: 28px;
    padding: 0;
    margin: 0;
    border: 0;
    border-radius: 7px;
    background: transparent;
    color: var(--asf-muted);
    display: inline-grid;
    place-items: center;
    line-height: 0;
    cursor: pointer;
    opacity: 0;
    pointer-events: none;
    transition: opacity 140ms ease, background-color 120ms ease, color 120ms ease;
  }
  [data-biu="asf-tool-wrap"]:is(:hover, :focus-within, [data-menu-open]) [data-biu="asf-tool-more"] {
    opacity: 1;
    pointer-events: auto;
  }
  [data-biu="asf-tool-more"]:hover {
    background: var(--asf-select);
    color: var(--asf-ink);
  }

  /* Suggested source rows + diagonal ↗ reveal on hover */
  [data-biu="asf-source-copy"] {
    flex: 1;
    min-width: 0;
    display: grid;
    gap: 1px;
  }
  [data-biu="asf-source-title"] {
    font-size: 13px;
    line-height: 18px;
    font-weight: 510;
    color: var(--asf-ink);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  [data-biu="asf-source-domain"] {
    font-size: 12px;
    line-height: 16px;
    color: var(--asf-muted);
    opacity: .72;
  }
  [data-biu="asf-source-go"] {
    flex: none;
    display: inline-grid;
    place-items: center;
    width: 20px;
    height: 20px;
    color: var(--asf-faint);
    opacity: 0;
    transform: translate(-3px, 2px);
    transition: opacity 140ms ease, transform 200ms var(--asf-ease), color 140ms ease;
  }
  [data-biu="asf-work-row"][data-kind="suggested"]:is(:hover, :focus-visible) [data-biu="asf-source-go"] {
    opacity: 1;
    transform: translate(0, 0);
    color: var(--asf-muted);
  }

  /* Interactive Tool Tab Surfaces */
  [data-biu="asf-tool-surface"] {
    border-radius: 12px;
    background: var(--asf-page);
    box-shadow: inset 0 0 0 1px var(--asf-line);
    padding: 14px;
    display: grid;
    gap: 8px;
  }
  [data-biu="asf-tool-surface"][data-kind="terminal"] {
    font-family: var(--biu-font-mono, ui-monospace, monospace);
    font-size: 11.5px;
    line-height: 18px;
  }
  [data-biu="asf-terminal-line"] {
    white-space: pre-wrap;
    word-break: break-word;
  }
  [data-biu="asf-notes-area"] {
    width: 100%;
    min-height: 190px;
    border: 0;
    outline: 0;
    resize: vertical;
    background: transparent;
    color: var(--asf-ink);
    font: inherit;
    font-size: 12.5px;
    line-height: 20px;
  }
  [data-biu="asf-doc-domain"] {
    font-size: 11px;
    color: var(--asf-faint);
  }
  [data-biu="asf-doc-title"] {
    margin: 0;
    font-size: 14px;
    line-height: 20px;
    font-weight: 600;
  }
  [data-biu="asf-doc-summary"] {
    margin: 0;
    font-size: 12.5px;
    line-height: 19px;
    color: var(--asf-muted);
  }

  /* Resize Handles */
  [data-biu="asf-resize-handle"] {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 10px;
    cursor: col-resize;
    z-index: 6;
    outline: none;
  }
  [data-biu="asf-resize-handle"][data-edge="side"] {
    inset-inline-end: -5px;
  }
  [data-biu="asf-resize-handle"][data-edge="work"] {
    inset-inline-start: -5px;
  }
  [data-biu="asf-resize-handle"]::after {
    content: "";
    position: absolute;
    top: 12%;
    bottom: 12%;
    left: 50%;
    width: 2px;
    transform: translateX(-50%);
    border-radius: 99px;
    background: linear-gradient(180deg, transparent, var(--asf-line-strong) 25%, var(--asf-line-strong) 75%, transparent);
    opacity: 0;
    transition: opacity 160ms;
  }
  [data-biu="asf-resize-handle"]:is(:hover, :focus-visible)::after,
  [data-biu="app-shell-flat"][data-resizing] [data-biu="asf-resize-handle"]::after {
    opacity: 1;
  }

  /* Inset Framed Layout (layout="inset" / AppShellInset) */
  [data-biu="app-shell-flat"][data-layout="inset"] {
    --asf-gap: 8px;
    --asf-pane-radius: 12px;
    background: var(--asf-page);
  }
  [data-biu="app-shell-flat"][data-layout="inset"] [data-biu="asf-rail"] {
    border-inline-end: 0;
  }
  [data-biu="app-shell-flat"][data-layout="inset"] [data-biu="asf-sidebar"] {
    border-inline-end: 0;
  }
  [data-biu="app-shell-flat"][data-layout="inset"][data-has-rail] [data-biu="asf-sidebar"] {
    box-sizing: border-box;
    margin: var(--asf-gap) 0 var(--asf-gap) 0;
    background: var(--asf-work-tray);
    border: 1px solid var(--asf-line);
    border-radius: var(--asf-pane-radius) 0 0 var(--asf-pane-radius);
    transition: border-color 260ms ease;
  }
  [data-biu="app-shell-flat"][data-layout="inset"][data-has-rail] [data-biu="asf-sidebar-clip"] {
    border-radius: inherit;
  }
  [data-biu="app-shell-flat"][data-layout="inset"][data-has-rail] [data-biu="asf-sidebar-body"] > * {
    width: calc(var(--asf-side-w, 264px) - 20px);
  }
  [data-biu="app-shell-flat"][data-layout="inset"][data-has-rail][data-has-topbar] [data-biu="asf-sidebar"] {
    margin-top: 0;
  }
  [data-biu="app-shell-flat"][data-layout="inset"][data-has-rail][data-has-bottombar] [data-biu="asf-sidebar"] {
    margin-bottom: 0;
  }
  [data-biu="app-shell-flat"][data-layout="inset"][data-has-rail][data-collapse-mode="hide"][data-collapsed] [data-biu="asf-sidebar"] {
    border-width: 0;
    border-color: transparent;
  }
  [data-biu="app-shell-flat"][data-layout="inset"][data-has-rail] [data-biu="asf-main-surface"] {
    border-inline-start: 0;
    border-radius: 0 var(--asf-pane-radius) var(--asf-pane-radius) 0;
  }
  [data-biu="app-shell-flat"][data-layout="inset"][data-has-rail][data-collapse-mode="hide"][data-collapsed] [data-biu="asf-main-surface"] {
    margin-inline-start: 0;
    border-inline-start: 1px solid var(--asf-line);
    border-radius: var(--asf-pane-radius);
  }
  [data-biu="app-shell-flat"][data-layout="inset"] [data-biu="asf-main-col"] {
    background: var(--asf-page);
  }
  [data-biu="app-shell-flat"][data-layout="inset"] [data-biu="asf-bar"][data-side="main"] {
    background: var(--asf-page);
  }
  [data-biu="app-shell-flat"][data-layout="inset"] [data-biu="asf-main-surface"] {
    margin: var(--asf-gap) var(--asf-gap) var(--asf-gap) 0;
    border: 1px solid var(--asf-line);
    border-radius: var(--asf-pane-radius);
    background: var(--asf-panel);
    overflow: hidden;
    transition: margin-inline-start 420ms var(--asf-ease), margin-inline-end 420ms var(--asf-ease);
  }
  [data-biu="app-shell-flat"][data-layout="inset"][data-header] [data-biu="asf-main-surface"],
  [data-biu="app-shell-flat"][data-layout="inset"][data-has-topbar] [data-biu="asf-main-surface"] {
    margin-top: 0;
  }
  [data-biu="app-shell-flat"][data-layout="inset"][data-has-bottombar] [data-biu="asf-main-surface"] {
    margin-bottom: 0;
  }
  [data-biu="app-shell-flat"][data-layout="inset"][data-collapse-mode="hide"][data-collapsed] [data-biu="asf-main-surface"] {
    margin-inline-start: var(--asf-gap);
  }
  [data-biu="app-shell-flat"][data-layout="inset"][data-work-open="true"] [data-biu="asf-main-surface"] {
    margin-inline-end: 0;
  }
  [data-biu="app-shell-flat"][data-layout="inset"]:not([data-header]) [data-biu="asf-work-open-wrap"] {
    top: calc(var(--asf-gap) + 11px);
    inset-inline-end: calc(var(--asf-gap) + 9px);
  }
  [data-biu="app-shell-flat"][data-layout="inset"][data-has-topbar]:not([data-header]) [data-biu="asf-work-open-wrap"] {
    top: 9px;
  }
  [data-biu="app-shell-flat"][data-layout="inset"]:not([data-header]) [data-biu="asf-side-open-wrap"] {
    top: calc(var(--asf-gap) + 11px);
    inset-inline-start: calc(var(--asf-gap) + 9px);
  }
  [data-biu="app-shell-flat"][data-layout="inset"] [data-biu="asf-workspace"] {
    background: transparent;
    border-inline-start: 0;
  }
  [data-biu="app-shell-flat"][data-layout="inset"] [data-biu="asf-workspace-inner"] {
    box-sizing: border-box;
    width: calc(var(--asf-work-w, 356px) - 12px);
    height: calc(100% - (var(--asf-gap) * 2));
    margin: var(--asf-gap) var(--asf-gap) var(--asf-gap) 4px;
    border: 1px solid var(--asf-line);
    border-radius: var(--asf-pane-radius);
    background: var(--asf-work-tray);
    overflow: hidden;
  }
  [data-biu="app-shell-flat"][data-layout="inset"][data-has-topbar] [data-biu="asf-workspace-inner"] {
    height: calc(100% - var(--asf-gap));
    margin-top: 0;
  }
  [data-biu="app-shell-flat"][data-layout="inset"][data-has-bottombar] [data-biu="asf-workspace-inner"] {
    height: calc(100% - var(--asf-gap));
    margin-bottom: 0;
  }
  [data-biu="app-shell-flat"][data-layout="inset"][data-has-topbar][data-has-bottombar] [data-biu="asf-workspace-inner"] {
    height: 100%;
  }
  [data-biu="app-shell-flat"][data-layout="inset"] [data-biu="asf-resize-handle"] {
    top: var(--asf-gap);
    bottom: var(--asf-gap);
  }
  [data-biu="app-shell-flat"][data-layout="inset"][data-has-topbar] [data-biu="asf-resize-handle"] {
    top: 0;
  }
  [data-biu="app-shell-flat"][data-layout="inset"][data-has-bottombar] [data-biu="asf-resize-handle"] {
    bottom: 0;
  }
  [data-biu="app-shell-flat"][data-layout="inset"][data-header] [data-biu="asf-resize-handle"] {
    top: var(--asf-head-h);
  }
  [data-biu="app-shell-flat"][data-layout="inset"] [data-biu="asf-resize-handle"][data-edge="work"] {
    inset-inline-start: -3px;
  }

  /* Responsive Drawer Mode <= 900px */
  [data-biu="asf-mobile-only"] {
    display: none;
  }
  [data-biu="asf-scrim"] {
    display: none;
  }

  @container asf (max-width: 900px) {
    [data-biu="app-shell-flat"] {
      --asf-drawer-mode: 1;
      grid-template-columns: minmax(0, 1fr);
    }
    [data-biu="app-shell-flat"][data-has-rail] {
      grid-template-columns: var(--asf-rail-w, 52px) minmax(0, 1fr);
    }
    [data-biu="asf-mobile-bar"] {
      display: flex;
    }
    [data-biu="app-shell-flat"][data-layout="inset"] [data-biu="asf-main-surface"] {
      margin: 0 var(--asf-gap) var(--asf-gap) var(--asf-gap);
    }
    [data-biu="app-shell-flat"][data-layout="inset"] [data-biu="asf-workspace-inner"] {
      width: 100%;
      height: 100%;
      margin: 0;
      border: 0;
      border-radius: 0;
    }
    [data-biu="asf-bar"][data-side="main"] {
      padding-inline-end: 12px !important;
    }
    [data-biu="asf-work-open-wrap"],
    [data-biu="asf-side-open-wrap"] {
      display: none;
    }
    [data-biu="asf-mobile-only"] {
      display: inline-flex;
    }
    [data-biu="asf-resize-handle"] {
      display: none;
    }
    [data-biu="asf-scrim"] {
      display: block;
      position: absolute;
      inset: 0;
      background: rgba(0, 0, 0, .28);
      z-index: 20;
    }
    [data-biu="asf-sidebar"] {
      position: absolute;
      inset-block: 0;
      inset-inline-start: 0;
      width: min(272px, calc(100% - 52px));
      z-index: 30;
      transform: translateX(-102%);
      transition: transform 240ms var(--asf-ease);
      box-shadow: 0 18px 40px rgba(0, 0, 0, .18);
    }
    [data-biu="app-shell-flat"][data-drawer="side"] [data-biu="asf-sidebar"] {
      transform: translateX(0);
      pointer-events: auto;
    }
    [data-biu="app-shell-flat"][data-drawer="side"] [data-biu="asf-sidebar-clip"] {
      opacity: 1 !important;
      visibility: visible !important;
    }
    [data-biu="asf-workspace"] {
      position: absolute;
      inset-block: 0;
      inset-inline-end: 0;
      width: min(356px, calc(100% - 52px));
      z-index: 30;
      transform: translateX(102%);
      transition: transform 240ms var(--asf-ease);
      pointer-events: auto;
      border-inline-start: 1px solid var(--asf-line);
      box-shadow: 0 18px 40px rgba(0, 0, 0, .18);
    }
    [data-biu="asf-workspace-inner"] {
      width: 100%;
      visibility: visible !important;
      opacity: 1 !important;
      translate: none !important;
    }
    [data-biu="app-shell-flat"][data-drawer="work"] [data-biu="asf-workspace"] {
      transform: translateX(0);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    [data-biu="app-shell-flat"],
    [data-biu="asf-sidebar"],
    [data-biu="asf-sidebar-clip"],
    [data-biu="asf-side-open-wrap"],
    [data-biu="asf-main-surface"],
    [data-biu="asf-workspace"],
    [data-biu="asf-workspace-inner"],
    [data-biu="asf-work-open-wrap"],
    [data-biu="asf-footer-cards"],
    [data-biu="asf-bar"][data-side="main"],
    [data-biu="asf-progress-fill"],
    [data-biu="asf-source-go"],
    [data-biu="asf-tool-kbd"],
    [data-biu="asf-tool-more"] {
      transition: none !important;
      animation: none !important;
    }
  }
}
`;
