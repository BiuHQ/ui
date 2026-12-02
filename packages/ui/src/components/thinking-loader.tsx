'use client';
import React, {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react';

export type ThinkingLoaderVariant = 'pill' | 'inline';
export type ThinkingLoaderSize = 'sm' | 'md';

export type ThinkingLoaderProps = {
  /** Progressive status labels rolled through while working. */
  phases?: readonly string[];
  /** Milliseconds per phase. Defaults to `2000`. */
  interval?: number;
  /** Set `true` once work finishes to morph the 8-ray spinner into a check mark. */
  done?: boolean;
  /** Label shown when `done` is `true`. Defaults to `'Done'`. */
  doneLabel?: string;
  /** Automatically loops `phases -> done -> reset` for previews. Defaults to `false`. */
  loop?: boolean;
  /** Hold duration in ms on the completed check state when `loop` is `true`. Defaults to `2600`. */
  holdMs?: number;
  /** Surface framing: `'pill'` (framed rounded badge) or `'inline'` (borderless). Defaults to `'pill'`. */
  variant?: ThinkingLoaderVariant;
  /** Compact `'sm'` or default `'md'` sizing. Defaults to `'md'`. */
  size?: ThinkingLoaderSize;
  /** Show a subtle elapsed seconds counter beside the phase label. Defaults to `false`. */
  showTimer?: boolean;
  /** Fired whenever the active phase index advances. */
  onPhaseChange?: (index: number, phase: string) => void;
  /** Fired when a looping sequence reaches the `done` state. */
  onComplete?: () => void;
  className?: string;
  style?: CSSProperties;
};

export const DEFAULT_THINKING_LOADER_PHASES = [
  'Thinking',
  'Searching the web',
  'Reading 12 sources',
  'Comparing pricing',
  'Writing response',
] as const;

export function ThinkingLoader({
  phases = DEFAULT_THINKING_LOADER_PHASES,
  interval = 2000,
  done: controlledDone,
  doneLabel = 'Done',
  loop = false,
  holdMs = 2600,
  variant = 'pill',
  size = 'md',
  showTimer = false,
  onPhaseChange,
  onComplete,
  className,
  style,
}: ThinkingLoaderProps) {
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [internalDone, setInternalDone] = useState(false);
  const [cycle, setCycle] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);

  const isDone = controlledDone ?? internalDone;
  const currentLabel = isDone
    ? doneLabel
    : (phases[Math.min(phaseIdx, Math.max(0, phases.length - 1))] ?? 'Thinking');

  const prevLabelRef = useRef<string | null>(null);
  const [exitingLabel, setExitingLabel] = useState<{ text: string; key: number } | null>(null);
  const transitionSeqRef = useRef(0);

  // Track outgoing label so it glides upward cleanly while the next label enters from below
  useEffect(() => {
    const prev = prevLabelRef.current;
    prevLabelRef.current = currentLabel;
    if (prev !== null && prev !== currentLabel) {
      const seq = ++transitionSeqRef.current;
      setExitingLabel({ text: prev, key: seq });
      const clearId = setTimeout(() => {
        setExitingLabel((cur) => (cur && cur.key === seq ? null : cur));
      }, 320);
      return () => clearTimeout(clearId);
    }
  }, [currentLabel]);

  // Phase stepping & optional loop
  useEffect(() => {
    if (controlledDone) return;
    setPhaseIdx(0);
    setInternalDone(false);
    if (phases[0]) onPhaseChange?.(0, phases[0]);

    const timers: Array<ReturnType<typeof setTimeout>> = [];
    for (let i = 1; i < phases.length; i += 1) {
      timers.push(
        setTimeout(() => {
          setPhaseIdx(i);
          if (phases[i]) onPhaseChange?.(i, phases[i]);
        }, i * interval),
      );
    }

    if (loop) {
      const finishAt = phases.length * interval;
      timers.push(
        setTimeout(() => {
          setInternalDone(true);
          onComplete?.();
        }, finishAt),
      );
      timers.push(
        setTimeout(() => {
          setInternalDone(false);
          setCycle((c) => c + 1);
        }, finishAt + holdMs),
      );
    }

    return () => {
      for (const t of timers) clearTimeout(t);
    };
  }, [phases.length, interval, controlledDone, loop, holdMs, cycle, onPhaseChange, onComplete]);

  // Optional live elapsed seconds counter
  useEffect(() => {
    if (!showTimer || isDone) return;
    const start = Date.now();
    setElapsedSec(0);
    const id = setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - start) / 1000));
    }, 250);
    return () => clearInterval(id);
  }, [showTimer, isDone, cycle]);

  return (
    <>
      <style href="biu-thinking-loader-v1" precedence="default">
        {css}
      </style>
      <div
        data-biu="thinking-loader"
        data-slot="thinking-loader"
        data-variant={variant}
        data-size={size}
        data-done={isDone || undefined}
        role="status"
        aria-live="polite"
        className={className}
        style={style}
      >
        <span data-biu="tl-icon" aria-hidden="true">
          {isDone ? (
            <svg
              width="13"
              height="13"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              data-biu="tl-check"
            >
              <path data-biu="tl-check-path" d="m3.5 8.5 3 3 6.2-6.6" />
            </svg>
          ) : (
            <span data-biu="tl-rays">
              {Array.from({ length: 8 }).map((_, idx) => (
                <i
                  key={idx}
                  data-biu="tl-ray"
                  style={{
                    transform: `rotate(${idx * 45}deg) translateY(-4.4px)`,
                    animationDelay: `${-800 + idx * 100}ms`,
                  }}
                />
              ))}
            </span>
          )}
        </span>

        <span data-biu="tl-label-wrap">
          {exitingLabel && (
            <span key={`out-${exitingLabel.key}`} data-biu="tl-label-out" aria-hidden="true">
              {exitingLabel.text}
            </span>
          )}
          <span
            key={`in-${cycle}-${isDone ? 'done' : phaseIdx}`}
            data-biu="tl-label"
            data-shimmer={!isDone || undefined}
          >
            {currentLabel}
          </span>
        </span>

        {showTimer && elapsedSec > 0 && (
          <span data-biu="tl-timer">{elapsedSec}s</span>
        )}
      </div>
    </>
  );
}

const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;

@layer components.biu-tokens {
  [data-biu="thinking-loader"] {
    --tl-ink: rgba(15, 23, 42, .9);
    --tl-muted: rgba(15, 23, 42, .66);
    --tl-faint: rgba(15, 23, 42, .6);
    --tl-bg: #ffffff;
    --tl-border: rgba(15, 23, 42, .09);
    --tl-shadow: 0 1px 2px rgba(15, 23, 42, .04);
    --tl-accent: #2563eb;
  }
}

@layer components.biu-base {
  [data-biu="thinking-loader"] {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    height: 30px;
    padding: 0 12px 0 10px;
    border-radius: 9px;
    border: 1px solid var(--tl-border);
    background: var(--tl-bg);
    box-shadow: var(--tl-shadow);
    font-family: var(--biu-font-sans, Inter, InterVariable, system-ui, sans-serif);
    font-size: 12.5px;
    font-weight: 480;
    color: var(--tl-ink);
    box-sizing: border-box;
    transition: border-color 200ms ease, box-shadow 200ms ease;
  }
  [data-biu="thinking-loader"][data-size="sm"] {
    height: 26px;
    padding: 0 10px 0 8px;
    gap: 6px;
    font-size: 12px;
    border-radius: 8px;
  }
  [data-biu="thinking-loader"][data-variant="inline"] {
    height: auto;
    padding: 2px 0;
    border: 0;
    border-radius: 0;
    background: transparent;
    box-shadow: none;
  }

  [data-biu="tl-icon"] {
    width: 14px;
    height: 14px;
    display: inline-grid;
    place-items: center;
    flex: none;
    position: relative;
  }
  [data-biu="tl-rays"] {
    position: relative;
    width: 13px;
    height: 13px;
    display: block;
  }
  [data-biu="tl-ray"] {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 1.5px;
    height: 3.4px;
    margin-left: -0.75px;
    margin-top: -1.7px;
    border-radius: 99px;
    background: var(--tl-muted);
    animation: biu-tl-ray 800ms linear infinite;
  }
  @keyframes biu-tl-ray {
    0% { opacity: .95; }
    100% { opacity: .16; }
  }

  [data-biu="tl-check"] {
    color: var(--tl-accent);
    animation: biu-tl-pop 240ms var(--biu-ease-pop, cubic-bezier(.2, 1.35, .4, 1)) both;
  }
  @keyframes biu-tl-pop {
    from { opacity: 0; transform: scale(.7); }
    to { opacity: 1; transform: scale(1); }
  }
  [data-biu="tl-check-path"] {
    stroke-dasharray: 20;
    stroke-dashoffset: 0;
    animation: biu-tl-draw 320ms cubic-bezier(.22, 1, .36, 1) both;
  }
  @keyframes biu-tl-draw {
    from { stroke-dashoffset: 20; }
    to { stroke-dashoffset: 0; }
  }

  [data-biu="tl-label-wrap"] {
    position: relative;
    display: inline-grid;
    align-items: center;
    overflow: hidden;
    height: 20px;
  }
  [data-biu="tl-label"],
  [data-biu="tl-label-out"] {
    grid-area: 1 / 1;
    display: inline-block;
    line-height: 20px;
    white-space: nowrap;
  }
  [data-biu="tl-label"] {
    animation: biu-tl-text-in 300ms var(--biu-ease-out, cubic-bezier(.22, 1, .36, 1)) both;
  }
  [data-biu="tl-label"][data-shimmer] {
    background: linear-gradient(90deg, var(--tl-muted) 0%, var(--tl-ink) 48%, var(--tl-muted) 100%);
    background-size: 220% 100%;
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    animation:
      biu-tl-text-in 300ms var(--biu-ease-out, cubic-bezier(.22, 1, .36, 1)) both,
      biu-tl-shimmer 2.1s linear infinite;
  }
  [data-biu="tl-label-out"] {
    color: var(--tl-muted);
    pointer-events: none;
    animation: biu-tl-text-out 260ms cubic-bezier(.4, 0, .2, 1) forwards;
  }
  @keyframes biu-tl-text-in {
    from { opacity: 0; transform: translateY(7px); }
    to { opacity: 1; transform: translateY(0); }
  }
  @keyframes biu-tl-text-out {
    from { opacity: .85; transform: translateY(0); }
    to { opacity: 0; transform: translateY(-7px); }
  }
  @keyframes biu-tl-shimmer {
    0% { background-position: 110% 0; }
    100% { background-position: -110% 0; }
  }

  [data-biu="tl-timer"] {
    font-size: 11.5px;
    color: var(--tl-faint);
    font-variant-numeric: tabular-nums;
    margin-inline-start: -2px;
  }
}

@layer components.biu-appearance {
  html[data-appearance="dark"] [data-biu="thinking-loader"] {
    --tl-ink: rgba(248, 250, 252, .92);
    --tl-muted: rgba(248, 250, 252, .72);
    --tl-faint: rgba(248, 250, 252, .62);
    --tl-bg: #1c1d22;
    --tl-border: rgba(255, 255, 255, .11);
    --tl-shadow: 0 1px 2px rgba(0, 0, 0, .28);
    --tl-accent: #60a5fa;
  }
}

@layer components.biu-theme {
  html[data-biu-theme="comic"] [data-biu="thinking-loader"] {
    --tl-ink: #171717;
    --tl-muted: #404040;
    --tl-faint: #4b4b4b;
  }
  html[data-biu-theme="comic"] [data-biu="thinking-loader"][data-variant="pill"] {
    border: 2px solid #171717;
    box-shadow: 2px 2px 0 #171717;
  }
  html[data-biu-theme="comic"][data-appearance="dark"] [data-biu="thinking-loader"] {
    --tl-ink: #f5edc8;
    --tl-muted: #d6cea9;
    --tl-faint: #c6be99;
  }
  html[data-biu-theme="comic"][data-appearance="dark"] [data-biu="thinking-loader"][data-variant="pill"] {
    border-color: #f5edc8;
    box-shadow: 2px 2px 0 #f5edc8;
  }
}

@media (prefers-reduced-motion: reduce) {
  [data-biu="tl-ray"],
  [data-biu="tl-check"],
  [data-biu="tl-check-path"],
  [data-biu="tl-label"],
  [data-biu="tl-label-out"] {
    animation: none !important;
  }
}
`;
