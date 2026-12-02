'use client';
import React, { type ComponentPropsWithRef, type CSSProperties, type ReactNode } from 'react';

export type SkeletonAnimation = 'shimmer' | 'pulse' | 'none';
export type SkeletonSurface = 'clean' | 'classic';

export type SkeletonProps = Omit<ComponentPropsWithRef<'span'>, 'children'> & {
  /** Width of the placeholder shape (`number` converts to `px`). Defaults to `100%` via CSS. */
  width?: number | string;
  /** Height of the placeholder shape (`number` converts to `px`). Defaults to `12px` via CSS. */
  height?: number | string;
  /** Corner radius (`number` converts to `px`, or CSS value like `"50%"`). Defaults to `--biu-radius-xs` (`8px` in the default theme). */
  radius?: number | string;
  /** Shorthand for circular placeholders such as avatars; mirrors `width` or `height` if only one is supplied. */
  circle?: boolean;
  /**
   * Reserves the exact line box of text (`1lh` when `true`, or a custom CSS length / pixel number)
   * and centers the bar inside it so swapping to real copy never shifts layout.
   */
  line?: boolean | number | string;
  /** Motion style. Defaults to `'shimmer'` (or inherits from a parent `<Loading />`). */
  animation?: SkeletonAnimation;
  /** Surface fill style: translucent `'clean'` (default) or opaque `'classic'`. Inherits from `<Loading />`. */
  surface?: SkeletonSurface;
};

export type LoadingProps = Omit<ComponentPropsWithRef<'div'>, 'role'> & {
  /** Single accessible status label announced for the entire loading area. Defaults to `'Loading'`. */
  label?: string;
  /**
   * Fade-in delay in milliseconds so fast loads never flash gray placeholders.
   * Pass `0` to reveal immediately. Defaults to `150`.
   */
  delay?: number;
  /** Default animation inherited by descendant `<Skeleton />` bars that do not set their own. */
  animation?: SkeletonAnimation;
  /** Default surface inherited by descendant `<Skeleton />` bars that do not set their own. */
  surface?: SkeletonSurface;
  children?: ReactNode;
};

export type SkeletonTextProps = Omit<ComponentPropsWithRef<'div'>, 'children'> & {
  /** Number of text lines to render. Defaults to `3`. */
  lines?: number;
  /** Optional per-line widths; defaults to full lines with a shorter final line (`68%`). */
  widths?: ReadonlyArray<number | string>;
  /** Height of each placeholder bar inside its line box. Defaults to `10`. */
  barHeight?: number | string;
  /** Line box height passed to each bar's `line` prop. Defaults to `true` (`1lh`). */
  lineHeight?: boolean | number | string;
  /** Vertical gap between lines (`number` converts to `px`). Defaults to `6`. */
  gap?: number | string;
  /** Motion style applied to all lines. */
  animation?: SkeletonAnimation;
  /** Surface style applied to all lines. */
  surface?: SkeletonSurface;
};

const toLen = (value?: number | string): string | undefined =>
  value == null ? undefined : typeof value === 'number' ? `${value}px` : value;

export function Skeleton({
  width,
  height,
  radius,
  circle = false,
  line,
  animation,
  surface,
  className,
  style,
  'aria-hidden': ariaHidden = true,
  ref,
  ...props
}: SkeletonProps) {
  const resolvedWidth = circle && width == null && height != null ? height : width;
  const resolvedHeight = circle && height == null && width != null ? width : height;

  const barStyle: CSSProperties = {
    ...(resolvedWidth != null ? { width: toLen(resolvedWidth) } : undefined),
    ...(resolvedHeight != null ? { height: toLen(resolvedHeight) } : undefined),
    ...(radius != null ? { borderRadius: toLen(radius) } : undefined),
  };

  if (line !== undefined && line !== false) {
    const lineHeight = line === true ? undefined : toLen(line);
    const wrapStyle: CSSProperties | undefined =
      lineHeight != null || style
        ? { ...(lineHeight != null ? { height: lineHeight } : undefined), ...style }
        : undefined;

    return (
      <>
        <style href="biu-skeleton-v1" precedence="default">
          {css}
        </style>
        <span
          ref={ref}
          data-biu="skeleton-line"
          data-slot="skeleton-line"
          aria-hidden={ariaHidden}
          className={className}
          style={wrapStyle}
          {...props}
        >
          <span
            data-biu="skeleton"
            data-slot="skeleton"
            data-circle={circle ? '' : undefined}
            data-animation={animation}
            data-surface={surface}
            style={Object.keys(barStyle).length ? barStyle : undefined}
          />
        </span>
      </>
    );
  }

  const mergedStyle: CSSProperties | undefined =
    Object.keys(barStyle).length || style ? { ...barStyle, ...style } : undefined;

  return (
    <>
      <style href="biu-skeleton-v1" precedence="default">
        {css}
      </style>
      <span
        ref={ref}
        data-biu="skeleton"
        data-slot="skeleton"
        data-circle={circle ? '' : undefined}
        data-animation={animation}
        data-surface={surface}
        aria-hidden={ariaHidden}
        className={className}
        style={mergedStyle}
        {...props}
      />
    </>
  );
}

export function Loading({
  label = 'Loading',
  delay = 150,
  animation,
  surface,
  className,
  style,
  'aria-label': ariaLabel,
  ref,
  children,
  ...props
}: LoadingProps) {
  const mergedStyle: CSSProperties | undefined =
    delay !== 150 || style
      ? ({ ...(delay !== 150 ? { '--skl-delay': `${Math.max(0, delay)}ms` } : undefined), ...style } as CSSProperties)
      : undefined;

  return (
    <>
      <style href="biu-skeleton-v1" precedence="default">
        {css}
      </style>
      <div
        ref={ref}
        role="status"
        aria-busy="true"
        aria-label={ariaLabel ?? label}
        data-biu="skeleton-loading"
        data-slot="skeleton-loading"
        data-immediate={delay <= 0 ? '' : undefined}
        data-animation={animation}
        data-surface={surface}
        className={className}
        style={mergedStyle}
        {...props}
      >
        {children}
      </div>
    </>
  );
}

export function SkeletonText({
  lines = 3,
  widths,
  barHeight = 10,
  lineHeight = true,
  gap = 6,
  animation,
  surface,
  className,
  style,
  ref,
  ...props
}: SkeletonTextProps) {
  const count = Math.max(1, Math.floor(lines));
  const mergedStyle: CSSProperties = {
    ...(gap !== 6 ? { gap: toLen(gap) } : undefined),
    ...style,
  };

  return (
    <>
      <style href="biu-skeleton-v1" precedence="default">
        {css}
      </style>
      <div
        ref={ref}
        data-biu="skeleton-text"
        data-slot="skeleton-text"
        className={className}
        style={Object.keys(mergedStyle).length ? mergedStyle : undefined}
        {...props}
      >
        {Array.from({ length: count }, (_, idx) => {
          const lineWidth =
            widths?.[idx] ?? (count > 1 && idx === count - 1 ? '68%' : '100%');
          return (
            <Skeleton
              key={idx}
              line={lineHeight}
              width={lineWidth}
              height={barHeight}
              animation={animation}
              surface={surface}
            />
          );
        })}
      </div>
    </>
  );
}

const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;

@layer components.biu-tokens {
  [data-biu="skeleton"] {
    --skl-fill: rgba(15, 23, 42, .065);
    --skl-sheen: rgba(255, 255, 255, .72);
    --skl-fill-classic: #efefef;
    --skl-sheen-classic: rgba(255, 255, 255, .82);
    --skl-radius: var(--biu-radius-xs, 6px);
    --skl-speed: 1.6s;
    --skl-ease: cubic-bezier(.22, 1, .36, 1);
  }
  [data-biu="skeleton-loading"] {
    --skl-delay: 150ms;
  }
}

@layer components.biu-base {
  [data-biu="skeleton"] {
    position: relative;
    display: block;
    flex: none;
    box-sizing: border-box;
    width: 100%;
    max-width: 100%;
    height: 12px;
    overflow: hidden;
    border-radius: var(--skl-radius);
    background: var(--skl-fill);
  }
  [data-biu="skeleton"][data-circle] {
    width: 36px;
    height: 36px;
    border-radius: 50%;
  }
  [data-biu="skeleton-loading"][data-surface="classic"] [data-biu="skeleton"]:not([data-surface]),
  [data-biu="skeleton"][data-surface="classic"] {
    background: var(--skl-fill-classic);
  }
  [data-biu="skeleton"]::after {
    content: "";
    position: absolute;
    inset: 0;
    background: linear-gradient(90deg, transparent, var(--skl-sheen), transparent);
    translate: -100% 0;
    animation: biu-skl-sweep var(--skl-speed) var(--skl-ease) infinite;
    pointer-events: none;
  }
  [data-biu="skeleton-loading"][data-surface="classic"] [data-biu="skeleton"]:not([data-surface])::after,
  [data-biu="skeleton"][data-surface="classic"]::after {
    background: linear-gradient(90deg, transparent, var(--skl-sheen-classic), transparent);
  }

  [data-biu="skeleton-loading"][data-animation="pulse"] [data-biu="skeleton"]:not([data-animation]),
  [data-biu="skeleton"][data-animation="pulse"] {
    animation: biu-skl-pulse 1.8s ease-in-out infinite;
  }
  [data-biu="skeleton-loading"][data-animation="pulse"] [data-biu="skeleton"]:not([data-animation])::after,
  [data-biu="skeleton"][data-animation="pulse"]::after,
  [data-biu="skeleton-loading"][data-animation="none"] [data-biu="skeleton"]:not([data-animation])::after,
  [data-biu="skeleton"][data-animation="none"]::after {
    display: none;
    animation: none;
  }

  [data-biu="skeleton-line"] {
    display: flex;
    align-items: center;
    height: 1lh;
    min-width: 0;
    max-width: 100%;
    box-sizing: border-box;
  }

  [data-biu="skeleton-text"] {
    display: flex;
    flex-direction: column;
    gap: 6px;
    width: 100%;
    min-width: 0;
  }

  [data-biu="skeleton-loading"]:not([data-immediate]) {
    animation: biu-skl-in 280ms ease var(--skl-delay) both;
  }

  @keyframes biu-skl-sweep {
    60%, 100% {
      translate: 100% 0;
    }
  }
  @keyframes biu-skl-pulse {
    0%, 100% {
      opacity: 1;
    }
    50% {
      opacity: .42;
    }
  }
  @keyframes biu-skl-in {
    from {
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    [data-biu="skeleton"]::after {
      display: none;
      animation: none;
    }
    [data-biu="skeleton"],
    [data-biu="skeleton-loading"] {
      animation: none !important;
    }
  }
}
`;
