'use client';
import React, { useEffect, useId, useState, type ComponentPropsWithRef, type CSSProperties } from 'react';

export type SpinnerVariant =
  | 'spinner'
  | 'dots'
  | 'bars'
  | 'dot-matrix'
  | 'dither'
  | 'morph'
  | 'comet'
  | 'metaballs'
  | 'newton'
  | 'helix'
  | 'scramble'
  | 'percent'
  | 'ascii'
  | 'ascii-line'
  | 'ascii-braille'
  | 'ascii-blocks'
  | 'ascii-bounce';

export type SpinnerProps = Omit<ComponentPropsWithRef<'span'>, 'children'> & {
  /** Visual animation variant (AffectUI Clean arc + all 16 BeUI Motion Loader variants). Defaults to `'spinner'`. */
  variant?: SpinnerVariant;
  /** Base square size in pixels. Defaults to `16`. */
  size?: number;
  /** Cycle duration multiplier in seconds (lower = faster, higher = slower). Defaults to `1`. */
  speed?: number;
  /** Accessible status label (`role="status"` + `aria-label`). Omit when adjacent text already describes the state (`aria-hidden="true"`). */
  label?: string;
  /** Target string for `variant="scramble"`. Defaults to `'LOADING'`. */
  scrambleText?: string;
};

const BAYER_4X4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<>/*#@';

const ASCII_FRAMES: Record<'ascii' | 'ascii-line' | 'ascii-braille' | 'ascii-blocks' | 'ascii-bounce', string[]> = {
  ascii: ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'],
  'ascii-line': ['|', '/', '-', '\\'],
  'ascii-braille': ['⣾', '⣽', '⣻', '⢿', '⡿', '⣟', '⣯', '⣷'],
  'ascii-blocks': ['▁', '▂', '▃', '▄', '▅', '▆', '▇', '█', '▇', '▆', '▅', '▄', '▃', '▂'],
  'ascii-bounce': ['⠁', '⠂', '⠄', '⡀', '⢀', '⠠', '⠐', '⠈'],
};

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);
  return reduced;
}

function ScrambleContent({ text, speed, size }: { text: string; speed: number; size: number }) {
  const reduced = usePrefersReducedMotion();
  const target = text || 'LOADING';
  const [display, setDisplay] = useState(target);

  useEffect(() => {
    if (reduced) {
      setDisplay(target);
      return;
    }
    let step = 0;
    const totalSteps = target.length + 6;
    const tickMs = Math.max(40, Math.round((speed / Math.max(1, target.length)) * 550));
    const timer = window.setInterval(() => {
      step = (step + 1) % totalSteps;
      const locked = Math.min(target.length, step);
      let next = '';
      for (let i = 0; i < target.length; i++) {
        if (i < locked) {
          next += target[i];
        } else {
          next += SCRAMBLE_CHARS[(step * 7 + i * 13) % SCRAMBLE_CHARS.length];
        }
      }
      setDisplay(next);
    }, tickMs);
    return () => window.clearInterval(timer);
  }, [target, speed, reduced]);

  return (
    <span
      data-biu="spinner-scramble"
      style={{ fontSize: Math.max(10, Math.round(size * 0.42)) }}
    >
      {display}
    </span>
  );
}

function PercentContent({ speed, size }: { speed: number; size: number }) {
  const reduced = usePrefersReducedMotion();
  const [pct, setPct] = useState(0);

  useEffect(() => {
    const cycleMs = Math.max(400, speed * 1400 * (reduced ? 2 : 1));
    const stepMs = 40;
    const increment = 100 / (cycleMs / stepMs);
    let current = 0;
    const timer = window.setInterval(() => {
      current = current + increment;
      if (current >= 104) current = 0;
      setPct(Math.min(100, Math.round(current)));
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [speed, reduced]);

  const barWidth = Math.max(24, Math.round(size * 1.45));
  const barHeight = Math.max(3, Math.round(size * 0.1));

  return (
    <span data-biu="spinner-percent">
      <span style={{ fontSize: Math.max(10, Math.round(size * 0.4)) }}>{pct}%</span>
      <span data-biu="spinner-percent-track" style={{ width: barWidth, height: barHeight }}>
        <span data-biu="spinner-percent-fill" style={{ width: `${pct}%` }} />
      </span>
    </span>
  );
}

function AsciiContent({
  variant,
  speed,
  size,
}: {
  variant: keyof typeof ASCII_FRAMES;
  speed: number;
  size: number;
}) {
  const reduced = usePrefersReducedMotion();
  const frames = ASCII_FRAMES[variant];
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const intervalMs = Math.max(
      60,
      Math.round((speed * 1000 * (reduced ? 2.5 : 1)) / frames.length),
    );
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % frames.length);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [frames, speed, reduced]);

  return (
    <span
      data-biu="spinner-ascii"
      style={{ fontSize: Math.max(12, Math.round(size * 0.85)), width: size, height: size }}
    >
      {frames[index % frames.length]}
    </span>
  );
}

export function Spinner({
  variant = 'spinner',
  size = 16,
  speed = 1,
  label,
  scrambleText = 'LOADING',
  className,
  style,
  ref,
  ...props
}: SpinnerProps) {
  const gooId = useId();
  const safeSize = Number.isFinite(size) && size > 0 ? size : 16;
  const safeSpeed = Number.isFinite(speed) && speed > 0 ? speed : 1;
  const announced = Boolean(label && label.trim().length > 0);

  const rootVars = {
    '--spn-size': `${safeSize}px`,
    '--spn-speed': `${safeSpeed}s`,
    ...style,
  } as CSSProperties;

  let body: React.ReactNode = null;

  if (variant === 'spinner') {
    body = (
      <svg
        data-biu="spinner-arc"
        viewBox="0 0 16 16"
        width={safeSize}
        height={safeSize}
        aria-hidden="true"
      >
        <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1.8" />
        <path d="M8 2a6 6 0 0 1 6 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  } else if (variant === 'dots') {
    const d = Math.max(3, safeSize * 0.24);
    const gap = Math.max(2, safeSize * 0.14);
    const bounce = Math.max(3, safeSize * 0.28);
    body = (
      <span
        data-biu="spinner-dots"
        style={{ gap, height: safeSize, '--spn-bounce': `${-bounce}px` } as CSSProperties}
        aria-hidden="true"
      >
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            style={{
              width: d,
              height: d,
              animationDelay: `${round3(i * safeSpeed * 0.16)}s`,
            }}
          />
        ))}
      </span>
    );
  } else if (variant === 'bars') {
    const w = Math.max(2, safeSize * 0.16);
    const gap = Math.max(1.5, safeSize * 0.1);
    body = (
      <span data-biu="spinner-bars" style={{ gap, height: safeSize }} aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            style={{
              width: w,
              height: safeSize,
              animationDelay: `${round3(i * safeSpeed * 0.12)}s`,
            }}
          />
        ))}
      </span>
    );
  } else if (variant === 'dot-matrix') {
    const gap = Math.max(1.5, safeSize * 0.14);
    const d = Math.max(2.5, (safeSize - gap * 2) / 3);
    body = (
      <span
        data-biu="spinner-matrix"
        style={{ width: safeSize, height: safeSize, gap }}
        aria-hidden="true"
      >
        {Array.from({ length: 9 }, (_, i) => {
          const x = i % 3;
          const y = Math.floor(i / 3);
          return (
            <span
              key={i}
              style={{
                width: d,
                height: d,
                animationDelay: `${round3(((x + y) / 4) * safeSpeed * 0.7)}s`,
              }}
            />
          );
        })}
      </span>
    );
  } else if (variant === 'dither') {
    const gap = Math.max(1, safeSize * 0.06);
    const cell = Math.max(2, (safeSize - gap * 3) / 4);
    body = (
      <span
        data-biu="spinner-dither"
        style={{ width: safeSize, height: safeSize, gap }}
        aria-hidden="true"
      >
        {BAYER_4X4.map((threshold, i) => (
          <span
            key={i}
            style={{
              width: cell,
              height: cell,
              animationDelay: `${round3((threshold / 16) * safeSpeed)}s`,
            }}
          />
        ))}
      </span>
    );
  } else if (variant === 'morph') {
    body = (
      <span
        data-biu="spinner-morph-wrap"
        style={{ width: safeSize, height: safeSize }}
        aria-hidden="true"
      >
        <span data-biu="spinner-morph-shape" />
      </span>
    );
  } else if (variant === 'comet') {
    const head = Math.max(2.5, safeSize * 0.2);
    const radius = safeSize / 2 - head / 2;
    body = (
      <span
        data-biu="spinner-comet"
        style={{ width: safeSize, height: safeSize }}
        aria-hidden="true"
      >
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const angle = (-i * 22 * Math.PI) / 180 - Math.PI / 2;
          const x = safeSize / 2 + Math.cos(angle) * radius - head / 2;
          const y = safeSize / 2 + Math.sin(angle) * radius - head / 2;
          const scale = Math.max(0.25, 1 - i * 0.13);
          const opacity = Math.max(0.14, 1 - i * 0.16);
          return (
            <span
              key={i}
              style={{
                width: head,
                height: head,
                left: x,
                top: y,
                opacity,
                transform: `scale(${scale})`,
              }}
            />
          );
        })}
      </span>
    );
  } else if (variant === 'metaballs') {
    const filterId = `biu-spn-goo-${gooId.replace(/:/g, '')}`;
    body = (
      <svg
        data-biu="spinner-metaballs"
        viewBox="0 0 100 100"
        width={safeSize}
        height={safeSize}
        aria-hidden="true"
      >
        <defs>
          <filter id={filterId}>
            <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8"
            />
          </filter>
        </defs>
        <g filter={`url(#${filterId})`} fill="currentColor">
          <circle data-ball="a" cx="50" cy="50" r="15" />
          <circle data-ball="b" cx="50" cy="50" r="15" />
        </g>
      </svg>
    );
  } else if (variant === 'newton') {
    const d = Math.max(3, safeSize * 0.2);
    const swing = Math.max(4, d * 1.15);
    body = (
      <span
        data-biu="spinner-newton"
        style={{ height: safeSize, '--spn-swing': `${swing}px` } as CSSProperties}
        aria-hidden="true"
      >
        {[0, 1, 2, 3, 4].map((i) => (
          <span
            key={i}
            data-end={i === 0 ? 'left' : i === 4 ? 'right' : undefined}
            style={{ width: d, height: d }}
          />
        ))}
      </span>
    );
  } else if (variant === 'helix') {
    const dot = Math.max(2.5, safeSize * 0.14);
    const amp = Math.max(4, safeSize * 0.32);
    body = (
      <span
        data-biu="spinner-helix"
        style={{ width: safeSize, height: safeSize, '--spn-amp': `${amp}px` } as CSSProperties}
        aria-hidden="true"
      >
        {[0, 1, 2, 3, 4, 5, 6].map((row) => {
          const delay = `${round3((row / 7) * safeSpeed)}s`;
          return (
            <span key={row} data-biu="spinner-helix-row">
              <span data-strand="a" style={{ width: dot, height: dot, animationDelay: delay }} />
              <span data-strand="b" style={{ width: dot, height: dot, animationDelay: delay }} />
            </span>
          );
        })}
      </span>
    );
  } else if (variant === 'scramble') {
    body = <ScrambleContent text={scrambleText} speed={safeSpeed} size={safeSize} />;
  } else if (variant === 'percent') {
    body = <PercentContent speed={safeSpeed} size={safeSize} />;
  } else {
    body = <AsciiContent variant={variant} speed={safeSpeed} size={safeSize} />;
  }

  return (
    <>
      <style href="biu-spinner-v1" precedence="default">
        {css}
      </style>
      <span
        ref={ref}
        data-biu="spinner"
        data-variant={variant}
        role={announced ? 'status' : undefined}
        aria-label={announced ? label : undefined}
        aria-hidden={announced ? undefined : true}
        className={className}
        style={rootVars}
        {...props}
      >
        {body}
      </span>
    </>
  );
}

/** Alias for `Spinner` matching BeUI Motion Loader naming. */
export const Loader = Spinner;

function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
@layer components.biu-base {
[data-biu="spinner"]{
  --spn-ease:cubic-bezier(.77,0,.175,1);
  display:inline-flex;
  align-items:center;
  justify-content:center;
  flex:none;
  vertical-align:middle;
  color:currentColor;
  line-height:1;
  user-select:none;
}
[data-biu="spinner"] *{box-sizing:border-box}

/* 1. AffectUI Clean quarter-arc spinner */
[data-biu="spinner-arc"]{
  display:block;
  flex:none;
  animation:biu-spn-turn calc(var(--spn-speed, 1s) * 0.8) linear infinite;
}
@keyframes biu-spn-turn{to{transform:rotate(360deg)}}

/* 2. Bouncing Dots */
[data-biu="spinner-dots"]{display:inline-flex;align-items:center;justify-content:center}
[data-biu="spinner-dots"]>span{
  border-radius:999px;background:currentColor;
  animation:biu-spn-dot var(--spn-speed, 1s) var(--spn-ease) infinite;
}
@keyframes biu-spn-dot{
  0%,100%{transform:translateY(0);opacity:.48}
  50%{transform:translateY(var(--spn-bounce, -6px));opacity:1}
}

/* 3. Equalizer Bars */
[data-biu="spinner-bars"]{display:inline-flex;align-items:flex-end;justify-content:center}
[data-biu="spinner-bars"]>span{
  border-radius:999px;background:currentColor;transform-origin:50% 100%;
  animation:biu-spn-bar var(--spn-speed, 1s) var(--spn-ease) infinite;
}
@keyframes biu-spn-bar{
  0%,100%{transform:scaleY(.28);opacity:.55}
  50%{transform:scaleY(1);opacity:1}
}

/* 4. 3x3 Diagonal Wave Dot Matrix */
[data-biu="spinner-matrix"]{display:grid;grid-template-columns:repeat(3,1fr);place-items:center}
[data-biu="spinner-matrix"]>span{
  border-radius:999px;background:currentColor;
  animation:biu-spn-matrix var(--spn-speed, 1s) var(--spn-ease) infinite;
}
@keyframes biu-spn-matrix{
  0%,100%{opacity:.2;transform:scale(.68)}
  50%{opacity:1;transform:scale(1)}
}

/* 5. 4x4 Ordered Bayer Dither */
[data-biu="spinner-dither"]{display:grid;grid-template-columns:repeat(4,1fr);place-items:center}
[data-biu="spinner-dither"]>span{
  border-radius:1px;background:currentColor;
  animation:biu-spn-dither var(--spn-speed, 1s) var(--spn-ease) infinite;
}
@keyframes biu-spn-dither{
  0%,100%{opacity:.1}
  50%{opacity:1}
}

/* 6. Geometric Morph (circle -> square -> triangle -> hexagon -> diamond -> circle) */
[data-biu="spinner-morph-wrap"]{
  display:grid;place-items:center;
  animation:biu-spn-morph-spin calc(var(--spn-speed, 1s) * 5) var(--spn-ease) infinite;
}
[data-biu="spinner-morph-shape"]{
  width:78%;height:78%;background:currentColor;
  animation:biu-spn-morph-clip calc(var(--spn-speed, 1s) * 5) var(--spn-ease) infinite;
}
@keyframes biu-spn-morph-spin{
  0%,12%{transform:rotate(0deg) scale(1)}
  20%,32%{transform:rotate(90deg) scale(.92)}
  40%,52%{transform:rotate(180deg) scale(1)}
  60%,72%{transform:rotate(270deg) scale(.92)}
  80%,92%{transform:rotate(360deg) scale(1)}
  100%{transform:rotate(360deg) scale(1)}
}
@keyframes biu-spn-morph-clip{
  /* Circle (12-vertex polygon) */
  0%,12%,100%{clip-path:polygon(50% 4%,73% 10%,90% 27%,96% 50%,90% 73%,73% 90%,50% 96%,27% 90%,10% 73%,4% 50%,10% 27%,27% 10%)}
  /* Rounded Square */
  20%,32%{clip-path:polygon(50% 10%,80% 10%,90% 20%,90% 50%,90% 80%,80% 90%,50% 90%,20% 90%,10% 80%,10% 50%,10% 20%,20% 10%)}
  /* Triangle */
  40%,52%{clip-path:polygon(50% 6%,63% 31%,77% 58%,92% 86%,71% 86%,50% 86%,29% 86%,8% 86%,23% 58%,37% 31%,44% 18%,50% 6%)}
  /* Hexagon */
  60%,72%{clip-path:polygon(50% 4%,70% 15%,90% 27%,90% 50%,90% 73%,70% 85%,50% 96%,30% 85%,10% 73%,10% 50%,10% 27%,30% 15%)}
  /* Diamond */
  80%,92%{clip-path:polygon(50% 4%,65% 20%,80% 35%,96% 50%,80% 65%,65% 80%,50% 96%,35% 80%,20% 65%,4% 50%,20% 35%,35% 20%)}
}

/* 7. Orbital Comet */
[data-biu="spinner-comet"]{
  position:relative;display:block;
  animation:biu-spn-turn var(--spn-speed, 1s) linear infinite;
}
[data-biu="spinner-comet"]>span{
  position:absolute;border-radius:999px;background:currentColor;
}

/* 8. Liquid Metaballs */
[data-biu="spinner-metaballs"]{display:block;overflow:visible}
[data-biu="spinner-metaballs"] circle[data-ball="a"]{
  animation:biu-spn-meta-a calc(var(--spn-speed, 1s) * 1.6) var(--spn-ease) infinite;
}
[data-biu="spinner-metaballs"] circle[data-ball="b"]{
  animation:biu-spn-meta-b calc(var(--spn-speed, 1s) * 1.6) var(--spn-ease) infinite;
}
@keyframes biu-spn-meta-a{
  0%,100%{transform:translateX(-20px)}
  50%{transform:translateX(20px)}
}
@keyframes biu-spn-meta-b{
  0%,100%{transform:translateX(20px)}
  50%{transform:translateX(-20px)}
}

/* 9. Newton Cradle */
[data-biu="spinner-newton"]{
  display:inline-flex;align-items:center;justify-content:center;gap:1px;
  padding:0 var(--spn-swing, 6px);
}
[data-biu="spinner-newton"]>span{border-radius:999px;background:currentColor;flex:none}
[data-biu="spinner-newton"]>span[data-end="left"]{
  animation:biu-spn-newton-l calc(var(--spn-speed, 1s) * 1.5) var(--spn-ease) infinite;
}
[data-biu="spinner-newton"]>span[data-end="right"]{
  animation:biu-spn-newton-r calc(var(--spn-speed, 1s) * 1.5) var(--spn-ease) infinite;
}
@keyframes biu-spn-newton-l{
  0%,50%,100%{transform:translateX(0)}
  25%{transform:translateX(calc(var(--spn-swing, 6px) * -1))}
}
@keyframes biu-spn-newton-r{
  0%,50%,100%{transform:translateX(0)}
  75%{transform:translateX(var(--spn-swing, 6px))}
}

/* 10. 3D Double Helix */
[data-biu="spinner-helix"]{
  display:flex;flex-direction:column;justify-content:space-between;align-items:center;
}
[data-biu="spinner-helix-row"]{
  position:relative;display:grid;place-items:center;width:100%;height:1px;
}
[data-biu="spinner-helix-row"]>span{
  position:absolute;border-radius:999px;background:currentColor;
}
[data-biu="spinner-helix-row"]>span[data-strand="a"]{
  animation:biu-spn-helix-a var(--spn-speed, 1s) var(--spn-ease) infinite;
}
[data-biu="spinner-helix-row"]>span[data-strand="b"]{
  animation:biu-spn-helix-b var(--spn-speed, 1s) var(--spn-ease) infinite;
}
@keyframes biu-spn-helix-a{
  0%,100%{transform:translateX(var(--spn-amp, 8px)) scale(1);opacity:1}
  50%{transform:translateX(calc(var(--spn-amp, 8px) * -1)) scale(.48);opacity:.38}
}
@keyframes biu-spn-helix-b{
  0%,100%{transform:translateX(calc(var(--spn-amp, 8px) * -1)) scale(.48);opacity:.38}
  50%{transform:translateX(var(--spn-amp, 8px)) scale(1);opacity:1}
}

/* 11. Scramble & 12. Percent & 13-17. ASCII */
[data-biu="spinner-scramble"]{
  font-family:var(--biu-font-mono, ui-monospace,SFMono-Regular,Menlo,monospace);
  font-weight:550;letter-spacing:.18em;font-variant-numeric:tabular-nums;white-space:nowrap;
}
[data-biu="spinner-percent"]{
  display:inline-flex;flex-direction:column;align-items:center;gap:4px;
  font-family:var(--biu-font-mono, ui-monospace,SFMono-Regular,Menlo,monospace);
  font-weight:560;font-variant-numeric:tabular-nums;
}
[data-biu="spinner-percent-track"]{
  display:block;border-radius:999px;overflow:hidden;
  background:color-mix(in srgb, currentColor 16%, transparent);
}
[data-biu="spinner-percent-fill"]{
  display:block;height:100%;border-radius:999px;background:currentColor;
  transition:width 40ms linear;
}
[data-biu="spinner-ascii"]{
  display:inline-grid;place-items:center;
  font-family:var(--biu-font-mono, ui-monospace,SFMono-Regular,Menlo,monospace);
  font-variant-numeric:tabular-nums;line-height:1;
}

/* Reduced motion: slow rotary indicators calmly (AffectUI), replace spatial motion with calm pulse (BeUI) */
@media(prefers-reduced-motion:reduce){
  [data-biu="spinner-arc"],[data-biu="spinner-comet"]{animation-duration:2.4s}
  [data-biu="spinner-dots"]>span,
  [data-biu="spinner-bars"]>span,
  [data-biu="spinner-matrix"]>span,
  [data-biu="spinner-dither"]>span,
  [data-biu="spinner-morph-wrap"],
  [data-biu="spinner-morph-shape"],
  [data-biu="spinner-metaballs"] circle,
  [data-biu="spinner-newton"]>span,
  [data-biu="spinner-helix-row"]>span{
    animation:biu-spn-calm 1.4s var(--spn-ease) infinite!important;
    transform:none!important;
  }
  @keyframes biu-spn-calm{0%,100%{opacity:1}50%{opacity:.35}}
}
}
`;
