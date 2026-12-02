'use client';
import React, { useEffect, useState } from 'react';
import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type AvatarShape = 'circle' | 'rounded' | 'square';
export type AvatarStatus = 'online' | 'busy' | 'away' | 'offline';
export type AvatarKind = 'user' | 'workspace' | 'agent';
export type AvatarVariant = 'soft' | 'solid' | 'outline';

export type AvatarProps = Omit<React.ComponentProps<'span'>, 'children'> & {
  src?: string;
  alt?: string;
  name?: string;
  roleLabel?: string;
  fallback?: React.ReactNode;
  size?: AvatarSize;
  shape?: AvatarShape;
  kind?: AvatarKind;
  variant?: AvatarVariant;
  /** Accent color for AI agent pixel mark or solid/ring emphasis. */
  color?: string;
  /** Animate the AI agent pixel mark while working. */
  working?: boolean;
  status?: AvatarStatus;
  /** Softly pulse the status dot (useful for live/online presence). */
  statusPulse?: boolean;
  /** Show a floating tooltip with name/role on hover. */
  tooltip?: boolean;
  ring?: boolean;
};

export type AvatarGroupItem = {
  id?: string;
  src?: string;
  alt?: string;
  name?: string;
  roleLabel?: string;
  kind?: AvatarKind;
  color?: string;
  working?: boolean;
  status?: AvatarStatus;
};

export type AvatarGroupProps = Omit<React.ComponentProps<'div'>, 'children'> & {
  items?: AvatarGroupItem[];
  children?: React.ReactNode;
  max?: number;
  size?: AvatarSize;
  shape?: AvatarShape;
  /** Show floating name/role tooltips on avatar hover (defaults to true). */
  tooltips?: boolean;
};

const PALETTES: [string, string][] = [
  ['#eef2ff', '#3730a3'],
  ['#ecfdf5', '#065f46'],
  ['#fef3c7', '#92400e'],
  ['#fce7f3', '#9d174d'],
  ['#e0f2fe', '#075985'],
  ['#f3e8ff', '#6b21a8'],
];

const AGENT_COLORS = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];

function hashName(name: string): number {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

function getInitials(name?: string): string {
  if (!name?.trim()) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function AgentPixelMark({ seed, color, working }: { seed: number; color: string; working?: boolean }) {
  // Deterministic symmetric 3x3 pixel constellation (AffectUI agent avatar style)
  const cells = [
    (seed >> 0) & 1,
    1,
    (seed >> 0) & 1,
    1,
    (seed >> 1) & 1 ? 1 : 0,
    1,
    (seed >> 2) & 1,
    1,
    (seed >> 2) & 1,
  ];
  return (
    <svg
      data-biu="avatar-agent-mark"
      data-working={working || undefined}
      viewBox="0 0 18 18"
      aria-hidden="true"
    >
      {cells.map((on, i) => {
        if (!on) return null;
        const x = (i % 3) * 5 + 2;
        const y = Math.floor(i / 3) * 5 + 2;
        return (
          <rect
            key={i}
            x={x}
            y={y}
            width="3.6"
            height="3.6"
            rx="1"
            fill={color}
            style={working ? { animationDelay: `${(i % 5) * 140}ms` } : undefined}
          />
        );
      })}
    </svg>
  );
}

export function Avatar({
  src,
  alt,
  name,
  roleLabel,
  fallback,
  size = 'md',
  shape,
  kind = 'user',
  variant = 'soft',
  color,
  working = false,
  status,
  statusPulse = false,
  tooltip = false,
  ring = false,
  className,
  style,
  ...props
}: AvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [src]);

  const resolvedShape: AvatarShape = shape ?? (kind === 'user' ? 'circle' : 'rounded');
  const showImage = Boolean(src && !imgFailed && kind !== 'agent');
  const seed = hashName(name ?? 'biu');
  const [softBg, softFg] = name ? PALETTES[seed % PALETTES.length] : ['#f1f1f3', '#3f3f46'];
  const agentColor = color ?? AGENT_COLORS[seed % AGENT_COLORS.length];
  const label = alt ?? name;

  const paletteStyle: React.CSSProperties | undefined =
    kind === 'agent'
      ? ({ '--av-bg': `${agentColor}18`, '--av-fg': agentColor } as React.CSSProperties)
      : !showImage
        ? variant === 'solid'
          ? ({ '--av-bg': color ?? softFg, '--av-fg': '#fff' } as React.CSSProperties)
          : variant === 'outline'
            ? ({ '--av-bg': 'transparent', '--av-fg': color ?? softFg } as React.CSSProperties)
            : ({ '--av-bg': softBg, '--av-fg': color ?? softFg } as React.CSSProperties)
        : undefined;

  const avatarEl = (
    <span
      data-biu="avatar"
      data-size={size}
      data-shape={resolvedShape}
      data-kind={kind}
      data-variant={variant}
      data-ring={ring || undefined}
      data-has-tooltip={tooltip && label ? '' : undefined}
      role={label && !showImage ? 'img' : undefined}
      aria-label={label && !showImage ? label : undefined}
      className={className}
      style={{ ...paletteStyle, ...style }}
      {...props}
    >
      <span data-biu="avatar-frame">
        {showImage ? (
          <img
            data-biu="avatar-img"
            src={src}
            alt={label ?? ''}
            onError={() => setImgFailed(true)}
          />
        ) : kind === 'agent' ? (
          <AgentPixelMark seed={seed} color={agentColor} working={working} />
        ) : (
          <span data-biu="avatar-fallback" aria-hidden="true">
            {fallback ?? getInitials(name)}
          </span>
        )}
      </span>
      {status && (
        <span
          data-biu="avatar-status"
          data-status={status}
          data-pulse={statusPulse || undefined}
          aria-label={status}
          title={status}
        />
      )}
    </span>
  );

  return (
    <>
      <style href="biu-avatar-v1" precedence="default">
        {css}
      </style>
      {tooltip && label ? (
        <BaseTooltip.Root>
          <BaseTooltip.Trigger render={avatarEl} delay={120} />
          <BaseTooltip.Portal>
            <BaseTooltip.Positioner side="top" align="center" sideOffset={8} data-biu="avatar-tooltip-pos">
              <BaseTooltip.Popup data-biu="avatar-tooltip">
                <strong>{label}</strong>
                {roleLabel && <small>{roleLabel}</small>}
              </BaseTooltip.Popup>
            </BaseTooltip.Positioner>
          </BaseTooltip.Portal>
        </BaseTooltip.Root>
      ) : (
        avatarEl
      )}
    </>
  );
}

export function AvatarGroup({
  items,
  children,
  max = 4,
  size = 'md',
  shape = 'circle',
  tooltips = true,
  className,
  ...props
}: AvatarGroupProps) {
  const list = items ?? [];
  const visible = max > 0 ? list.slice(0, max) : list;
  const overflow = items ? Math.max(0, list.length - visible.length) : 0;

  return (
    <>
      <style href="biu-avatar-v1" precedence="default">
        {css}
      </style>
      <BaseTooltip.Provider delay={120} closeDelay={40}>
        <div
          data-biu="avatar-group"
          data-size={size}
          className={className}
          role="group"
          {...props}
        >
          {items
            ? visible.map((item, idx) => (
                <Avatar
                  key={item.id ?? item.name ?? idx}
                  src={item.src}
                  alt={item.alt}
                  name={item.name}
                  roleLabel={item.roleLabel}
                  kind={item.kind}
                  color={item.color}
                  working={item.working}
                  status={item.status}
                  size={size}
                  shape={shape}
                  tooltip={tooltips}
                />
              ))
            : children}
          {overflow > 0 && (
            <span
              data-biu="avatar"
              data-size={size}
              data-shape={shape}
              data-overflow=""
              aria-label={`${overflow} more`}
            >
              <span data-biu="avatar-frame">
                <span data-biu="avatar-fallback">+{overflow}</span>
              </span>
            </span>
          )}
        </div>
      </BaseTooltip.Provider>
    </>
  );
}

const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
@layer components.biu-base {
[data-biu="avatar"]{
  --av-size:32px;
  --av-font:12px;
  --av-bg:var(--biu-color-active, rgba(20,20,22,.07));
  --av-fg:var(--biu-color-text, #141416);
  --av-ring-bg:var(--biu-color-surface, #fff);
  position:relative;display:inline-flex;flex:none;width:var(--av-size);height:var(--av-size);
  vertical-align:middle;user-select:none;
  font:600 var(--av-font)/1 var(--biu-font-sans, Inter,InterVariable,ui-sans-serif,system-ui,sans-serif);
}
[data-biu="avatar"][data-size="xs"]{--av-size:22px;--av-font:9.5px}
[data-biu="avatar"][data-size="sm"]{--av-size:28px;--av-font:11px}
[data-biu="avatar"][data-size="md"]{--av-size:34px;--av-font:12px}
[data-biu="avatar"][data-size="lg"]{--av-size:42px;--av-font:14px}
[data-biu="avatar"][data-size="xl"]{--av-size:54px;--av-font:17px}

html[data-appearance="dark"] [data-biu="avatar"]{--av-bg:var(--biu-color-active, rgba(255,255,255,.11))}

[data-biu="avatar-frame"]{
  display:grid;place-items:center;width:100%;height:100%;overflow:hidden;
  border-radius:999px;background:var(--av-bg);color:var(--av-fg);
  box-shadow:inset 0 0 0 .5px rgba(20,20,22,.1);
  transition:transform 220ms cubic-bezier(.34,1.56,.64,1),box-shadow 180ms ease;
}
[data-biu="avatar"][data-shape="rounded"] [data-biu="avatar-frame"]{border-radius:var(--biu-radius-control, 9px)}
[data-biu="avatar"][data-shape="square"] [data-biu="avatar-frame"]{border-radius:5px}
[data-biu="avatar"][data-variant="outline"] [data-biu="avatar-frame"]{
  box-shadow:inset 0 0 0 1.25px currentColor;
}
[data-biu="avatar"][data-ring] [data-biu="avatar-frame"]{
  box-shadow:0 0 0 2px var(--av-ring-bg),0 0 0 3.5px var(--av-fg);
}
[data-biu="avatar"][data-overflow] [data-biu="avatar-frame"]{
  color:var(--biu-color-supporting, rgba(20,20,22,.68));
  font-weight:600;
}
[data-biu="avatar-img"]{display:block;width:100%;height:100%;object-fit:cover}
[data-biu="avatar-fallback"]{letter-spacing:-.01em}

[data-biu="avatar-agent-mark"]{width:62%;height:62%;display:block}
[data-biu="avatar-agent-mark"][data-working] rect{
  animation:biu-agent-twinkle 1.3s ease-in-out infinite;
}
@keyframes biu-agent-twinkle{
  0%,100%{opacity:1;transform:scale(1)}
  50%{opacity:.28;transform:scale(.88)}
}

[data-biu="avatar-status"]{
  position:absolute;right:-1px;bottom:-1px;width:9px;height:9px;border-radius:999px;
  border:2px solid var(--av-ring-bg);background:#9ca3af;box-sizing:border-box;
}
[data-biu="avatar"][data-size="xs"] [data-biu="avatar-status"]{width:7px;height:7px;border-width:1.5px}
[data-biu="avatar"][data-size="lg"] [data-biu="avatar-status"],
[data-biu="avatar"][data-size="xl"] [data-biu="avatar-status"]{width:11px;height:11px}
[data-biu="avatar-status"][data-status="online"]{background:#22c55e}
[data-biu="avatar-status"][data-status="busy"]{background:#ef4444}
[data-biu="avatar-status"][data-status="away"]{background:#f59e0b}
[data-biu="avatar-status"][data-status="offline"]{background:#9ca3af}
[data-biu="avatar-status"][data-pulse]::after{
  content:"";position:absolute;inset:-3px;border-radius:999px;background:inherit;opacity:.45;
  animation:biu-av-pulse 1.8s cubic-bezier(.22,1,.36,1) infinite;
}
@keyframes biu-av-pulse{
  0%{transform:scale(.8);opacity:.55}
  70%,100%{transform:scale(2.1);opacity:0}
}

[data-biu="avatar-tooltip-pos"]{z-index:1000;outline:0;pointer-events:none}
[data-biu="avatar-tooltip"]{
  display:grid;gap:1px;padding:5px 9px;border-radius:8px;white-space:nowrap;text-align:center;
  background:rgba(24,24,27,.94);backdrop-filter:blur(8px);color:#fff;pointer-events:none;
  font-family:var(--biu-font-sans, Inter,InterVariable,ui-sans-serif,system-ui,sans-serif);
  box-shadow:0 8px 20px -6px rgba(0,0,0,.32);
  transform-origin:var(--transform-origin);
  transition:opacity 150ms ease,transform 180ms cubic-bezier(.22,1,.36,1);
}
[data-biu="avatar-tooltip"][data-starting-style],
[data-biu="avatar-tooltip"][data-ending-style]{opacity:0;transform:translateY(3px) scale(.94)}
[data-biu="avatar-tooltip"] strong{font-size:11.5px;font-weight:560;line-height:15px}
[data-biu="avatar-tooltip"] small{font-size:10.5px;font-weight:400;line-height:14px;color:rgba(255,255,255,.68)}
html[data-appearance="dark"] [data-biu="avatar-tooltip"]{background:rgba(250,250,250,.95);color:#141416;box-shadow:0 8px 22px -6px rgba(0,0,0,.6)}
html[data-appearance="dark"] [data-biu="avatar-tooltip"] small{color:rgba(20,20,22,.6)}

[data-biu="avatar-group"]{display:inline-flex;align-items:center}
[data-biu="avatar-group"] [data-biu="avatar"]{
  transition:margin 220ms cubic-bezier(.22,1,.36,1),transform 220ms cubic-bezier(.34,1.56,.64,1);
}
[data-biu="avatar-group"] [data-biu="avatar"]+[data-biu="avatar"]{margin-left:-9px}
[data-biu="avatar-group"][data-size="xs"] [data-biu="avatar"]+[data-biu="avatar"]{margin-left:-4px}
[data-biu="avatar-group"][data-size="sm"] [data-biu="avatar"]+[data-biu="avatar"]{margin-left:-8px}
[data-biu="avatar-group"][data-size="lg"] [data-biu="avatar"]+[data-biu="avatar"]{margin-left:-11px}
[data-biu="avatar-group"]:hover [data-biu="avatar"]+[data-biu="avatar"]{margin-left:-3px}
[data-biu="avatar-group"] [data-biu="avatar"]:not([data-overflow]):hover{
  z-index:10;transform:translateY(-4px) scale(1.06);
}
[data-biu="avatar-group"] [data-biu="avatar"] [data-biu="avatar-frame"]{
  box-shadow:0 0 0 2px var(--av-ring-bg),inset 0 0 0 .5px rgba(20,20,22,.1);
}

@media(prefers-reduced-motion:reduce){
  [data-biu="avatar-frame"],[data-biu="avatar-group"] [data-biu="avatar"],[data-biu="avatar-tooltip"]{transition:none!important}
  [data-biu="avatar-agent-mark"][data-working] rect,[data-biu="avatar-status"][data-pulse]::after{animation:none!important}
}
}
`;
