'use client';
import React, {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';

export type ThinkingStateVariant = 'inline' | 'card';

export type ThinkingStateSource = {
  label: string;
  domain?: string;
  href?: string;
  monogram?: string;
  color?: string;
  icon?: ReactNode;
};

export type ThinkingStateStep =
  | string
  | {
      kind?: 'thinking' | 'search';
      text: string;
      /** Label shown while this step is actively running (e.g. `'Searching'` -> `'Searched'`). */
      activeText?: string;
      status?: 'pending' | 'running' | 'done';
      detail?: string;
      badge?: string;
      /** Source pills displayed under a search step. */
      sources?: readonly ThinkingStateSource[];
      /** Extra sources revealed when clicking the `+N more` pill. */
      moreSources?: readonly ThinkingStateSource[];
    };

export type ThinkingStateLabels = {
  thinking: string;
  thoughtFor: (seconds: string) => string;
  workedFor: (seconds: string) => string;
  thoughtDone: string;
};

export type ThinkingStateProps = {
  /** Whether the model is actively reasoning/streaming. Defaults to `false`. */
  streaming?: boolean;
  /** Elapsed duration in seconds (displayed once complete, or live while streaming if omitted). */
  duration?: number;
  /** Controlled expanded state. */
  open?: boolean;
  /** Uncontrolled initial expanded state. Defaults to `streaming` (or `true` when `stepMs` is set). */
  defaultOpen?: boolean;
  /** Automatically collapses when `streaming` transitions from `true` to `false`. Defaults to `true` (disabled automatically when `doneLabel` is set). */
  autoCollapse?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Visual framing: `'inline'` (minimal subtle bar) or `'card'` (soft bordered container). Defaults to `'inline'`. */
  variant?: ThinkingStateVariant;
  /** Optional custom heading override (replaces `Thinking…` / `Thought for 4.2s`). */
  title?: ReactNode;
  /** Optional ordered reasoning and search steps displayed as a connected timeline. */
  steps?: readonly ThinkingStateStep[];
  /** Label of the final completion row shown once reasoning finishes (e.g. `'Finished thinking'`). */
  doneLabel?: string;
  /** When set (e.g. `1300`), automatically reveals `steps` one by one at this millisecond interval. */
  stepMs?: number;
  /** Automatically replays the `stepMs` sequence after `holdMs`. Defaults to `false`. */
  loop?: boolean;
  /** Milliseconds to hold the completed state before looping. Defaults to `3400`. */
  holdMs?: number;
  /** Fired whenever an auto-stepping sequence finishes. */
  onComplete?: () => void;
  /** Custom reasoning text or JSX body. */
  children?: ReactNode;
  /** Localized labels. */
  labels?: Partial<ThinkingStateLabels>;
  className?: string;
  style?: CSSProperties;
};

const DEFAULT_LABELS: ThinkingStateLabels = {
  thinking: 'Thinking',
  thoughtFor: (sec) => `Thought for ${sec}s`,
  workedFor: (sec) => `Worked for ${sec}s`,
  thoughtDone: 'Thought process',
};

function formatDuration(sec: number, integer?: boolean) {
  if (integer) return String(Math.max(1, Math.round(sec)));
  if (sec < 10) return sec.toFixed(1).replace(/\.0$/, '');
  return String(Math.round(sec));
}

function PixelMatrixIcon({ active }: { active: boolean }) {
  const cells = [
    [1.5, 1.5, 0],
    [5.75, 1.5, 1],
    [10, 1.5, 2],
    [1.5, 5.75, 1],
    [5.75, 5.75, 2],
    [10, 5.75, 3],
    [1.5, 10, 2],
    [5.75, 10, 3],
    [10, 10, 4],
  ] as const;

  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 14 14"
      fill="currentColor"
      data-biu="ts-matrix"
      data-active={active || undefined}
      aria-hidden="true"
    >
      {cells.map(([x, y, wave], i) => (
        <rect
          key={i}
          x={x}
          y={y}
          width="2.5"
          height="2.5"
          rx="0.6"
          data-biu="ts-pixel"
          style={active ? { animationDelay: `${wave * 150}ms` } : undefined}
        />
      ))}
    </svg>
  );
}

function GlobeIcon() {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="8" cy="8" r="5.6" />
      <path d="M2.6 8h10.8M8 2.4c1.6 1.6 2.4 3.5 2.4 5.6S9.6 12 8 13.6C6.4 12 5.6 10.1 5.6 8S6.4 4 8 2.4Z" />
    </svg>
  );
}

function DoneCheckIcon() {
  return (
    <span data-biu="ts-done-badge" aria-hidden="true">
      <svg
        width="10"
        height="10"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path data-biu="ts-done-path" d="m3.5 8.4 3 3 6.2-6.6" />
      </svg>
    </span>
  );
}

export function ThinkingState({
  streaming = false,
  duration,
  open: controlledOpen,
  defaultOpen,
  autoCollapse,
  onOpenChange,
  variant = 'inline',
  title,
  steps,
  doneLabel,
  stepMs,
  loop = false,
  holdMs = 3400,
  onComplete,
  children,
  labels: labelsProp,
  className,
  style,
}: ThinkingStateProps) {
  const labels = useMemo(() => ({ ...DEFAULT_LABELS, ...labelsProp }), [labelsProp]);
  const isAutoMode = typeof stepMs === 'number' && stepMs > 0 && Boolean(steps && steps.length > 0);
  const resolvedAutoCollapse = autoCollapse ?? !doneLabel;

  const [autoCount, setAutoCount] = useState(isAutoMode ? 1 : (steps?.length ?? 0));
  const [autoDone, setAutoDone] = useState(!isAutoMode);
  const [autoCycle, setAutoCycle] = useState(0);
  const [expandedMoreMap, setExpandedMoreMap] = useState<Record<number, boolean>>({});

  const onCompleteRef = useRef(onComplete);
  useLayoutEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  // Self-stepping choreography when `stepMs` is configured
  useEffect(() => {
    if (!isAutoMode || !steps || steps.length === 0) return;
    setAutoCount(1);
    setAutoDone(false);
    setExpandedMoreMap({});

    const timers: Array<ReturnType<typeof setTimeout>> = [];
    for (let i = 2; i <= steps.length; i += 1) {
      timers.push(setTimeout(() => setAutoCount(i), (i - 1) * stepMs));
    }
    const finishAt = steps.length * stepMs;
    timers.push(
      setTimeout(() => {
        setAutoDone(true);
        onCompleteRef.current?.();
      }, finishAt),
    );
    if (loop) {
      timers.push(
        setTimeout(() => {
          setAutoCycle((c) => c + 1);
        }, finishAt + holdMs),
      );
    }

    return () => {
      for (const t of timers) clearTimeout(t);
    };
  }, [isAutoMode, steps?.length, stepMs, loop, holdMs, autoCycle]);

  const effectiveStreaming = isAutoMode ? !autoDone : streaming;
  const visibleSteps = isAutoMode && steps ? steps.slice(0, autoCount) : steps;

  const [internalOpen, setInternalOpen] = useState(defaultOpen ?? (effectiveStreaming || isAutoMode));
  const open = controlledOpen ?? internalOpen;
  const prevStreamingRef = useRef(effectiveStreaming);

  // Live elapsed timer when streaming without an explicit `duration`
  const [elapsed, setElapsed] = useState(duration ?? 0);
  useEffect(() => {
    if (duration !== undefined) {
      setElapsed(duration);
      return;
    }
    if (!effectiveStreaming) return;
    const start = Date.now();
    setElapsed(isAutoMode ? 1 : 0);
    const id = setInterval(() => {
      setElapsed((Date.now() - start) / 1000);
    }, 100);
    return () => clearInterval(id);
  }, [effectiveStreaming, duration, isAutoMode, autoCycle]);

  // Auto-open when streaming starts and auto-collapse when streaming finishes
  useEffect(() => {
    const wasStreaming = prevStreamingRef.current;
    prevStreamingRef.current = effectiveStreaming;
    if (!wasStreaming && effectiveStreaming) {
      if (controlledOpen === undefined) setInternalOpen(true);
      onOpenChange?.(true);
    } else if (wasStreaming && !effectiveStreaming && resolvedAutoCollapse) {
      if (controlledOpen === undefined) setInternalOpen(false);
      onOpenChange?.(false);
    }
  }, [effectiveStreaming, resolvedAutoCollapse, controlledOpen, onOpenChange]);

  const toggle = () => {
    const next = !open;
    if (controlledOpen === undefined) setInternalOpen(next);
    onOpenChange?.(next);
  };

  const shownSeconds = duration ?? elapsed;
  const useIntegerSeconds = isAutoMode || Boolean(doneLabel);
  const heading = title ? (
    title
  ) : effectiveStreaming ? (
    <>
      <span data-biu="ts-title-text" data-shimmer="">
        {doneLabel || isAutoMode ? labels.thinking : `${labels.thinking}…`}
      </span>
      {(shownSeconds >= 0.2 || isAutoMode) && (
        <span data-biu="ts-timer">{formatDuration(shownSeconds, useIntegerSeconds)}s</span>
      )}
    </>
  ) : shownSeconds > 0 ? (
    <span data-biu="ts-title-text" data-done="">
      {doneLabel
        ? labels.workedFor(formatDuration(shownSeconds, useIntegerSeconds))
        : labels.thoughtFor(formatDuration(shownSeconds))}
    </span>
  ) : (
    <span data-biu="ts-title-text">{labels.thoughtDone}</span>
  );

  const showDoneRow = Boolean(doneLabel) && !effectiveStreaming && Boolean(visibleSteps && visibleSteps.length > 0);
  const hasBody = Boolean(children) || Boolean(visibleSteps && visibleSteps.length > 0);

  return (
    <>
      <style href="biu-thinking-state-v2" precedence="default">
        {css}
      </style>
      <div
        data-biu="thinking-state"
        data-slot="thinking-state"
        data-variant={variant}
        data-streaming={effectiveStreaming || undefined}
        data-open={open || undefined}
        className={className}
        style={style}
      >
        <button
          type="button"
          data-biu="ts-trigger"
          aria-expanded={hasBody ? open : undefined}
          disabled={!hasBody}
          onClick={toggle}
        >
          <span data-biu="ts-icon" aria-hidden="true">
            <PixelMatrixIcon active={effectiveStreaming} />
          </span>
          <span data-biu="ts-label">{heading}</span>
          {hasBody && !doneLabel && (
            <span data-biu="ts-chev" data-open={open || undefined} aria-hidden="true">
              <svg width="12.5" height="12.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6.2 4.2 10 8l-3.8 3.8" />
              </svg>
            </span>
          )}
        </button>

        {hasBody && (
          <div data-biu="ts-collapse" data-open={open || undefined} aria-hidden={!open || undefined}>
            <div data-biu="ts-collapse-inner">
              <div data-biu="ts-body" data-timeline={doneLabel || isAutoMode ? '' : undefined}>
                {visibleSteps && visibleSteps.length > 0 && (
                  <ol data-biu="ts-steps">
                    {visibleSteps.map((rawStep, i) => {
                      const stepObj = typeof rawStep === 'string' ? { text: rawStep } : rawStep;
                      const isLast = i === visibleSteps.length - 1;
                      const stepStatus: 'pending' | 'running' | 'done' =
                        stepObj.status ?? (effectiveStreaming ? (isLast ? 'running' : 'done') : 'done');
                      const isSearch = stepObj.kind === 'search' || Boolean(stepObj.sources?.length);
                      const hasNextRow = !isLast || showDoneRow;
                      const showMore = Boolean(expandedMoreMap[i]);
                      const displaySources = [
                        ...(stepObj.sources ?? []),
                        ...(showMore ? (stepObj.moreSources ?? []) : []),
                      ];
                      const displayLabel =
                        stepStatus === 'running' && stepObj.activeText
                          ? stepObj.activeText
                          : stepObj.text;

                      return (
                        <li key={`${autoCycle}-${i}`} data-biu="ts-step" data-status={stepStatus}>
                          <span data-biu="ts-rail" aria-hidden="true">
                            <span data-biu="ts-step-node" data-kind={isSearch ? 'search' : 'dot'} data-status={stepStatus}>
                              {isSearch ? (
                                <GlobeIcon />
                              ) : (
                                <span data-biu="ts-step-dot" data-status={stepStatus} />
                              )}
                            </span>
                            {hasNextRow && <span data-biu="ts-rail-line" />}
                          </span>
                          <span data-biu="ts-step-copy">
                            <span data-biu="ts-step-text" data-status={stepStatus}>
                              {displayLabel}
                              {stepObj.badge && <code data-biu="ts-step-badge">{stepObj.badge}</code>}
                            </span>
                            {stepObj.detail && <span data-biu="ts-step-detail">{stepObj.detail}</span>}
                            {displaySources.length > 0 && (
                              <span data-biu="ts-sources">
                                {displaySources.map((src, sIdx) => {
                                  const chipInner = (
                                    <>
                                      <span
                                        data-biu="ts-source-icon"
                                        style={src.color ? { background: src.color } : undefined}
                                        aria-hidden="true"
                                      >
                                        {src.icon ?? (src.monogram || src.label.charAt(0).toUpperCase())}
                                      </span>
                                      <span>{src.label}</span>
                                    </>
                                  );
                                  const chipStyle = { animationDelay: `${Math.min(sIdx * 65, 260)}ms` };
                                  return src.href ? (
                                    <a
                                      key={`${src.label}-${sIdx}`}
                                      href={src.href}
                                      target="_blank"
                                      rel="noreferrer"
                                      title={src.domain ?? src.href}
                                      data-biu="ts-source-chip"
                                      style={chipStyle}
                                    >
                                      {chipInner}
                                    </a>
                                  ) : (
                                    <span
                                      key={`${src.label}-${sIdx}`}
                                      title={src.domain}
                                      data-biu="ts-source-chip"
                                      style={chipStyle}
                                    >
                                      {chipInner}
                                    </span>
                                  );
                                })}
                                {stepObj.moreSources && stepObj.moreSources.length > 0 && !showMore && (
                                  <button
                                    type="button"
                                    data-biu="ts-source-more"
                                    style={{ animationDelay: `${Math.min(displaySources.length * 65, 280)}ms` }}
                                    onClick={() =>
                                      setExpandedMoreMap((prev) => ({ ...prev, [i]: true }))
                                    }
                                  >
                                    +{stepObj.moreSources.length} more
                                  </button>
                                )}
                              </span>
                            )}
                          </span>
                        </li>
                      );
                    })}

                    {showDoneRow && (
                      <li key={`${autoCycle}-done`} data-biu="ts-step" data-kind="done">
                        <span data-biu="ts-rail" aria-hidden="true">
                          <DoneCheckIcon />
                        </span>
                        <span data-biu="ts-done-label">{doneLabel}</span>
                      </li>
                    )}
                  </ol>
                )}
                {children && (
                  <div data-biu="ts-content">
                    {children}
                    {effectiveStreaming && <span data-biu="ts-caret" aria-hidden="true" />}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;

@layer components.biu-tokens {
  [data-biu="thinking-state"] {
    --ts-ink: rgba(15, 23, 42, .9);
    --ts-muted: rgba(15, 23, 42, .66);
    --ts-faint: rgba(15, 23, 42, .6);
    --ts-bg: rgba(15, 23, 42, .03);
    --ts-chip-bg: #ffffff;
    --ts-hover: rgba(15, 23, 42, .048);
    --ts-border: rgba(15, 23, 42, .09);
    --ts-rail: rgba(15, 23, 42, .11);
    --ts-accent: #2563eb;
  }
}

@layer components.biu-base {
  [data-biu="thinking-state"] {
    width: 100%;
    font-family: var(--biu-font-sans, Inter, InterVariable, system-ui, sans-serif);
    font-size: 13px;
    line-height: 20px;
    color: var(--ts-ink);
  }
  [data-biu="thinking-state"][data-variant="card"] {
    border-radius: 12px;
    border: 1px solid var(--ts-border);
    background: var(--ts-bg);
    padding: 6px 8px;
  }

  [data-biu="ts-trigger"] {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    max-width: 100%;
    height: 28px;
    padding: 0 6px 0 2px;
    margin: 0;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--ts-muted);
    font: inherit;
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    transition: background-color 140ms ease, color 140ms ease;
  }
  [data-biu="thinking-state"][data-variant="card"] [data-biu="ts-trigger"] {
    width: 100%;
    justify-content: flex-start;
  }
  [data-biu="ts-trigger"]:hover:not(:disabled) {
    background: var(--ts-hover);
    color: var(--ts-ink);
  }
  [data-biu="ts-trigger"]:disabled {
    cursor: default;
  }
  [data-biu="ts-trigger"]:focus-visible {
    outline: 2px solid var(--biu-color-focus, rgba(37, 99, 235, .6));
    outline-offset: 2px;
  }

  [data-biu="ts-icon"] {
    width: 16px;
    height: 16px;
    display: inline-grid;
    place-items: center;
    flex: none;
    color: var(--ts-accent);
  }
  [data-biu="ts-matrix"] {
    display: block;
    color: var(--ts-accent);
    opacity: .88;
    transition: opacity 220ms ease;
  }
  [data-biu="ts-matrix"][data-active] [data-biu="ts-pixel"] {
    animation: biu-ts-pixel 1.2s ease-in-out infinite;
  }
  @keyframes biu-ts-pixel {
    0%, 100% { opacity: .22; }
    45% { opacity: 1; }
  }

  [data-biu="ts-label"] {
    display: inline-flex;
    align-items: baseline;
    gap: 6px;
  }
  [data-biu="ts-title-text"][data-done] {
    color: var(--ts-ink);
    font-weight: 540;
  }
  [data-biu="ts-title-text"][data-shimmer] {
    background: linear-gradient(90deg, var(--ts-muted) 0%, var(--ts-ink) 48%, var(--ts-muted) 100%);
    background-size: 220% 100%;
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    animation: biu-ts-shimmer 2.1s linear infinite;
  }
  [data-biu="ts-timer"] {
    font-size: 12.5px;
    font-weight: 460;
    color: var(--ts-faint);
    font-variant-numeric: tabular-nums;
  }
  @keyframes biu-ts-shimmer {
    0% { background-position: 110% 0; }
    100% { background-position: -110% 0; }
  }

  [data-biu="ts-chev"] {
    display: inline-grid;
    place-items: center;
    line-height: 0;
    opacity: .56;
    margin-inline-start: auto;
    transition: transform 200ms cubic-bezier(.22, 1, .36, 1);
  }
  [data-biu="ts-chev"][data-open] {
    transform: rotate(90deg);
  }

  [data-biu="ts-collapse"] {
    display: grid;
    grid-template-rows: 0fr;
    opacity: 0;
    transition: grid-template-rows 280ms cubic-bezier(.22, 1, .36, 1), opacity 200ms ease;
  }
  [data-biu="ts-collapse"][data-open] {
    grid-template-rows: 1fr;
    opacity: 1;
  }
  [data-biu="ts-collapse-inner"] {
    overflow: hidden;
  }
  [data-biu="ts-body"] {
    padding: 4px 0 2px 2px;
    display: grid;
    gap: 8px;
    color: var(--ts-muted);
    font-size: 12.5px;
    line-height: 19px;
  }

  [data-biu="ts-steps"] {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 0;
  }
  [data-biu="ts-step"] {
    display: flex;
    align-items: stretch;
    gap: 8px;
    animation: biu-ts-step-in 360ms var(--biu-ease-out, cubic-bezier(.22, 1, .36, 1)) both;
  }
  @keyframes biu-ts-step-in {
    from {
      opacity: 0;
      transform: translateY(5px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  [data-biu="ts-rail"] {
    width: 16px;
    flex: none;
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  [data-biu="ts-step-node"] {
    width: 16px;
    height: 20px;
    display: inline-grid;
    place-items: center;
    flex: none;
    color: var(--ts-faint);
  }
  [data-biu="ts-step-node"][data-kind="search"][data-status="running"] {
    color: var(--ts-accent);
  }
  [data-biu="ts-step-dot"] {
    width: 4.5px;
    height: 4.5px;
    border-radius: 999px;
    background: var(--ts-faint);
    transition: background-color 260ms ease, transform 240ms ease;
  }
  [data-biu="ts-step-dot"][data-status="running"] {
    background: var(--ts-accent);
    box-shadow: 0 0 0 3px rgba(37, 99, 235, .14);
  }
  [data-biu="ts-rail-line"] {
    width: 1px;
    flex: 1;
    min-height: 10px;
    margin: 2px 0;
    background: var(--ts-rail);
    transform-origin: top center;
    animation: biu-ts-line-grow 320ms var(--biu-ease-out, cubic-bezier(.22, 1, .36, 1)) both;
  }
  @keyframes biu-ts-line-grow {
    from { transform: scaleY(0); opacity: 0; }
    to { transform: scaleY(1); opacity: 1; }
  }

  [data-biu="ts-step-copy"] {
    flex: 1;
    min-width: 0;
    display: grid;
    gap: 6px;
    padding-bottom: 10px;
  }
  [data-biu="ts-step"]:last-child [data-biu="ts-step-copy"] {
    padding-bottom: 2px;
  }
  [data-biu="ts-step-text"] {
    font-size: 12.5px;
    line-height: 20px;
    color: var(--ts-muted);
  }
  [data-biu="ts-step-text"][data-status="running"] {
    background: linear-gradient(90deg, var(--ts-muted) 0%, var(--ts-ink) 48%, var(--ts-muted) 100%);
    background-size: 220% 100%;
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    animation: biu-ts-shimmer 2.1s linear infinite;
  }
  [data-biu="ts-step-badge"] {
    display: inline-block;
    margin-inline-start: 6px;
    padding: 0 5px;
    border-radius: 5px;
    background: var(--ts-hover);
    color: var(--ts-muted);
    font-family: var(--biu-font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
    font-size: 10.5px;
    line-height: 16px;
    vertical-align: 1px;
  }
  [data-biu="ts-step-detail"] {
    font-size: 11.5px;
    line-height: 16px;
    color: var(--ts-faint);
    margin-top: -3px;
  }

  /* Searched source chips */
  [data-biu="ts-sources"] {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    padding-bottom: 2px;
  }
  [data-biu="ts-source-chip"],
  [data-biu="ts-source-more"] {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 26px;
    padding: 0 9px 0 6px;
    border-radius: 7px;
    border: 1px solid var(--ts-border);
    background: var(--ts-chip-bg);
    color: var(--ts-ink);
    font: inherit;
    font-size: 11.5px;
    font-weight: 480;
    line-height: 1;
    text-decoration: none;
    box-shadow: 0 1px 1.5px rgba(15, 23, 42, .03);
    animation: biu-ts-chip-in 280ms var(--biu-ease-out, cubic-bezier(.22, 1, .36, 1)) both;
    transition: border-color 140ms ease, background-color 140ms ease, transform 140ms ease;
  }
  [data-biu="ts-source-chip"]:hover {
    border-color: rgba(15, 23, 42, .18);
    transform: translateY(-0.5px);
  }
  [data-biu="ts-source-more"] {
    padding: 0 9px;
    color: var(--ts-muted);
    cursor: pointer;
  }
  [data-biu="ts-source-more"]:hover {
    background: var(--ts-hover);
    color: var(--ts-ink);
  }
  @keyframes biu-ts-chip-in {
    from {
      opacity: 0;
      transform: translateY(4px) scale(.97);
    }
    to {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
  }
  [data-biu="ts-source-icon"] {
    width: 15px;
    height: 15px;
    box-sizing: border-box;
    border-radius: 4px;
    background: rgba(15, 23, 42, .08);
    color: #ffffff;
    font-size: 9px;
    line-height: 1;
    font-weight: 680;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
  }

  /* Final Finished thinking row */
  [data-biu="ts-done-badge"] {
    width: 15px;
    height: 15px;
    margin-top: 2px;
    border-radius: 999px;
    background: var(--ts-accent);
    color: #ffffff;
    display: inline-grid;
    place-items: center;
    flex: none;
    animation: biu-ts-pop 280ms var(--biu-ease-pop, cubic-bezier(.2, 1.35, .4, 1)) both;
  }
  @keyframes biu-ts-pop {
    from { transform: scale(.65); opacity: 0; }
    to { transform: scale(1); opacity: 1; }
  }
  [data-biu="ts-done-path"] {
    stroke-dasharray: 20;
    stroke-dashoffset: 0;
    animation: biu-ts-draw 340ms cubic-bezier(.22, 1, .36, 1) both;
  }
  @keyframes biu-ts-draw {
    from { stroke-dashoffset: 20; }
    to { stroke-dashoffset: 0; }
  }
  [data-biu="ts-done-label"] {
    font-size: 12.5px;
    line-height: 20px;
    font-weight: 540;
    color: var(--ts-ink);
  }

  [data-biu="ts-content"] {
    white-space: pre-wrap;
    padding-inline-start: 24px;
    color: var(--ts-muted);
    animation: biu-ts-step-in 260ms var(--biu-ease-out, cubic-bezier(.22, 1, .36, 1)) both;
  }
  [data-biu="ts-caret"] {
    display: inline-block;
    width: 2px;
    height: 13px;
    margin-inline-start: 2px;
    vertical-align: -2px;
    border-radius: 99px;
    background: var(--ts-accent);
    animation: biu-ts-caret-blink 820ms ease-in-out infinite;
  }
  @keyframes biu-ts-caret-blink {
    0%, 100% { opacity: .9; }
    50% { opacity: .15; }
  }
}

@layer components.biu-appearance {
  html[data-appearance="dark"] [data-biu="thinking-state"] {
    --ts-ink: rgba(248, 250, 252, .92);
    --ts-muted: rgba(248, 250, 252, .72);
    --ts-faint: rgba(248, 250, 252, .62);
    --ts-bg: rgba(255, 255, 255, .04);
    --ts-chip-bg: #1c1d22;
    --ts-hover: rgba(255, 255, 255, .07);
    --ts-border: rgba(255, 255, 255, .11);
    --ts-rail: rgba(255, 255, 255, .13);
    --ts-accent: #60a5fa;
  }
}

@layer components.biu-theme {
  html[data-biu-theme="comic"] [data-biu="thinking-state"] {
    --ts-ink: #171717;
    --ts-muted: #404040;
    --ts-faint: #4b4b4b;
  }
  html[data-biu-theme="comic"] [data-biu="thinking-state"][data-variant="card"] {
    border: 2px solid #171717;
    box-shadow: 2px 2px 0 #171717;
  }
  html[data-biu-theme="comic"][data-appearance="dark"] [data-biu="thinking-state"] {
    --ts-ink: #f5edc8;
    --ts-muted: #d6cea9;
    --ts-faint: #c6be99;
  }
  html[data-biu-theme="comic"][data-appearance="dark"] [data-biu="thinking-state"][data-variant="card"] {
    border-color: #f5edc8;
    box-shadow: 2px 2px 0 #f5edc8;
  }
}

@media (prefers-reduced-motion: reduce) {
  [data-biu="ts-pixel"],
  [data-biu="ts-title-text"][data-shimmer],
  [data-biu="ts-step"],
  [data-biu="ts-step-text"][data-status="running"],
  [data-biu="ts-rail-line"],
  [data-biu="ts-source-chip"],
  [data-biu="ts-source-more"],
  [data-biu="ts-done-badge"],
  [data-biu="ts-done-path"],
  [data-biu="ts-content"],
  [data-biu="ts-caret"] {
    animation: none !important;
  }
  [data-biu="ts-collapse"],
  [data-biu="ts-chev"] {
    transition: none !important;
  }
}
`;
