'use client';
import React, { type ComponentPropsWithRef, type ReactNode } from 'react';

export type EmptyStateVariant = 'clean' | 'classic';
export type EmptyStateSize = 'sm' | 'md' | 'lg';

export type EmptyStateProps = Omit<ComponentPropsWithRef<'div'>, 'title'> & {
  /** Primary heading text describing the empty or uninitialized state. */
  title: ReactNode;
  /** Supporting copy explaining why the area is empty or what to do next. */
  description?: ReactNode;
  /** Alias for `description` for concise AffectUI-style composition. */
  text?: ReactNode;
  /** Optional action button(s) rendered in a centered wrapping row below the copy. */
  action?: ReactNode;
  /** Custom icon node; defaults to a neutral document glyph. Pass `null` or `false` to omit the icon tile. */
  icon?: ReactNode | false | null;
  /** Frame and icon tile styling: translucent `'clean'` (default) or dashed-card `'classic'`. */
  variant?: EmptyStateVariant;
  /** Density scale controlling padding, icon tile size, and typography. Defaults to `'md'`. */
  size?: EmptyStateSize;
  /** Removes the outer frame padding, fill, and border so the empty state sits flush inside a panel or canvas. */
  bare?: boolean;
  /** Vertically centers the empty state inside a fixed-height parent (`min-height: 100%`). */
  tall?: boolean;
};

function DefaultFileIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
      aria-hidden="true"
    >
      <path d="M14.5 3.5H7.8A2.3 2.3 0 0 0 5.5 5.8v12.4a2.3 2.3 0 0 0 2.3 2.3h8.4a2.3 2.3 0 0 0 2.3-2.3V8.2Z" />
      <path d="M14 3.5V7a1.5 1.5 0 0 0 1.5 1.5h3" />
      <path d="M9 13h6" />
      <path d="M9 16.5h4" />
    </svg>
  );
}

export function EmptyState({
  title,
  description,
  text,
  action,
  icon,
  variant = 'clean',
  size = 'md',
  bare = false,
  tall = false,
  className,
  ref,
  ...props
}: EmptyStateProps) {
  const body = description ?? text;
  const showIcon = icon !== null && icon !== false;
  const resolvedIcon = icon === undefined ? <DefaultFileIcon /> : icon;

  return (
    <>
      <style href="biu-empty-state-v1" precedence="default">
        {css}
      </style>
      <div
        ref={ref}
        data-biu="empty-state"
        data-slot="empty-state"
        data-variant={variant}
        data-size={size}
        data-bare={bare ? 'true' : undefined}
        data-tall={tall ? 'true' : undefined}
        className={className}
        {...props}
      >
        {showIcon && (
          <div data-biu="empty-state-icon" data-slot="empty-state-icon" aria-hidden="true">
            {resolvedIcon}
          </div>
        )}
        <p data-biu="empty-state-title" data-slot="empty-state-title">
          {title}
        </p>
        {body != null && body !== false && (
          <p data-biu="empty-state-description" data-slot="empty-state-description">
            {body}
          </p>
        )}
        {action != null && action !== false && (
          <div data-biu="empty-state-action" data-slot="empty-state-action">
            {action}
          </div>
        )}
      </div>
    </>
  );
}

const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;

@layer components.biu-tokens {
  [data-biu="empty-state"] {
    --est-bg: rgba(15, 23, 42, .022);
    --est-line: rgba(15, 23, 42, .07);
    --est-tile-bg: rgba(15, 23, 42, .048);
    --est-tile-border: transparent;
    --est-tile-shadow: none;
    --est-tile-ink: rgba(15, 23, 42, .56);
    --est-ink: var(--biu-color-text, rgba(20, 20, 22, .92));
    --est-muted: var(--biu-color-muted, rgba(20, 20, 22, .5));
    --est-radius: 12px;
    --est-pad: 44px 24px 48px;
    --est-tile-size: 42px;
    --est-tile-radius: 11px;
    --est-glyph: 18px;
    --est-title-size: 13.5px;
    --est-title-lh: 20px;
    --est-desc-size: 13px;
    --est-desc-lh: 19px;
    --est-action-gap: 18px;
  }

  [data-biu="empty-state"][data-variant="classic"] {
    --est-bg: #fafafa;
    --est-line: #e4e4e7;
    --est-tile-bg: #ffffff;
    --est-tile-border: rgba(15, 23, 42, .08);
    --est-tile-shadow: 0 1px 2px rgba(15, 23, 42, .06);
    --est-tile-ink: rgba(15, 23, 42, .62);
    --est-radius: 16px;
    --est-tile-size: 44px;
    --est-tile-radius: 12px;
    --est-glyph: 20px;
    --est-title-size: 14px;
    --est-title-lh: 21px;
    --est-desc-size: 13.5px;
    --est-desc-lh: 20px;
    --est-action-gap: 20px;
  }
}

@layer components.biu-base {
  [data-biu="empty-state"] {
    box-sizing: border-box;
    width: 100%;
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    padding: var(--est-pad);
    border-radius: var(--est-radius);
    background: var(--est-bg);
    box-shadow: inset 0 0 0 1px var(--est-line);
    font-family: var(--biu-font-sans, Inter, system-ui, sans-serif);
    color: var(--est-ink);
  }

  [data-biu="empty-state"][data-variant="classic"] {
    box-shadow: none;
    border: 1px dashed var(--est-line);
  }

  [data-biu="empty-state"][data-size="sm"] {
    --est-pad: 28px 18px 30px;
    --est-tile-size: 36px;
    --est-tile-radius: 9px;
    --est-glyph: 16px;
    --est-title-size: 13px;
    --est-title-lh: 18px;
    --est-desc-size: 12.5px;
    --est-desc-lh: 18px;
    --est-action-gap: 14px;
  }

  [data-biu="empty-state"][data-size="lg"] {
    --est-pad: 56px 28px 60px;
    --est-tile-size: 48px;
    --est-tile-radius: 13px;
    --est-glyph: 22px;
    --est-title-size: 15px;
    --est-title-lh: 22px;
    --est-desc-size: 13.5px;
    --est-desc-lh: 20px;
    --est-action-gap: 22px;
  }

  [data-biu="empty-state"][data-bare="true"] {
    padding: 0;
    border: 0;
    border-radius: 0;
    background: transparent;
    box-shadow: none;
  }

  [data-biu="empty-state"][data-tall="true"] {
    flex: 1 1 auto;
    min-height: 100%;
    justify-content: center;
  }

  [data-biu="empty-state-icon"] {
    flex: none;
    width: var(--est-tile-size);
    height: var(--est-tile-size);
    border-radius: var(--est-tile-radius);
    background: var(--est-tile-bg);
    box-shadow: inset 0 0 0 1px var(--est-tile-border), var(--est-tile-shadow);
    color: var(--est-tile-ink);
    display: grid;
    place-items: center;
    margin-bottom: 16px;
  }

  [data-biu="empty-state-icon"] > svg {
    width: var(--est-glyph);
    height: var(--est-glyph);
    display: block;
  }

  [data-biu="empty-state-title"] {
    margin: 0;
    max-width: 100%;
    font-size: var(--est-title-size);
    line-height: var(--est-title-lh);
    font-weight: 550;
    letter-spacing: -.01em;
    color: var(--est-ink);
    overflow-wrap: anywhere;
  }

  [data-biu="empty-state-description"] {
    margin: 4px 0 0;
    max-width: 420px;
    font-size: var(--est-desc-size);
    line-height: var(--est-desc-lh);
    color: var(--est-muted);
    text-wrap: balance;
    overflow-wrap: anywhere;
  }

  [data-biu="empty-state-action"] {
    margin-top: var(--est-action-gap);
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 8px;
  }

  @media (max-width: 560px) {
    [data-biu="empty-state"]:not([data-bare="true"]) {
      padding: 34px 18px 38px;
    }
  }
}
`;
