'use client';
import React, {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ComponentPropsWithRef,
  type ReactNode,
} from 'react';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export const REGEXP_ONLY_DIGITS = /^[0-9]+$/;
export const REGEXP_ONLY_CHARS = /^[a-zA-Z]+$/;
export const REGEXP_ONLY_DIGITS_AND_CHARS = /^[a-zA-Z0-9]+$/;

export type OtpStatus = 'idle' | 'verifying' | 'error' | 'success';
export type OtpVariant = 'box' | 'underline' | 'pill';
export type OtpSize = 'sm' | 'md' | 'lg';
export type OtpPattern = 'numeric' | 'alphanumeric' | 'alpha' | RegExp;

export type OtpInputLabels = {
  verifying: string;
  resendPrompt: string;
  resendAction: string;
  resendIn: (seconds: number) => string;
  digitsHint: (length: number) => string;
};

const DEFAULT_LABELS: OtpInputLabels = {
  verifying: 'Verifying code…',
  resendPrompt: "Didn't get a code?",
  resendAction: 'Resend',
  resendIn: (seconds) => `Resend in 0:${String(seconds).padStart(2, '0')}`,
  digitsHint: (length) => `${length} characters`,
};

export type OtpInputProps = Omit<ComponentPropsWithRef<'div'>, 'onChange' | 'defaultValue'> & {
  /** Number of OTP slots (1–12). Defaults to `6`. */
  length?: number;
  /** Controlled value. */
  value?: string;
  /** Initial uncontrolled value. */
  defaultValue?: string;
  /** Called whenever the sanitized OTP value changes. */
  onChange?: (code: string) => void;
  /** Called once when all `length` slots are filled. */
  onComplete?: (code: string) => void;
  /** Visual slot style inspired by AffectUI (`box`) and ExpoKit (`underline`, `pill`). Defaults to `'box'`. */
  variant?: OtpVariant;
  /** Slot scale. Shrinks responsively inside narrow containers. Defaults to `'md'`. */
  size?: OtpSize;
  /** Insert a dash separator (`true` splits in half, or pass a specific slot index such as `3`). */
  separator?: boolean | number;
  /** Allowed character filter. Defaults to `'numeric'`. */
  pattern?: OtpPattern;
  /** Mask entered characters with dots for PIN/passcode entry. Defaults to `false`. */
  masked?: boolean;
  /** Verification lifecycle state driving shimmer, error shake, and Verified pill morph. */
  status?: OtpStatus;
  /** Error message shown when `status="error"`. */
  errorMessage?: ReactNode;
  /** Automatically animate out and clear the code shortly after `status="error"`. Defaults to `false`. */
  clearOnError?: boolean;
  /** Label shown inside the morphed green pill when `status="success"`. Defaults to `'Verified'`. */
  successLabel?: string;
  /** Optional callback to render a built-in resend footer with countdown timer. */
  onResend?: () => void;
  /** Countdown seconds before resend is enabled. Defaults to `30`. */
  resendIn?: number;
  /** Horizontal alignment of slots and helper messages. Defaults to `'start'`. */
  align?: 'start' | 'center';
  /** Disable interaction. */
  disabled?: boolean;
  /** Focus the hidden input on mount. */
  autoFocus?: boolean;
  /** Accessible label for the underlying `one-time-code` input. Defaults to `'Verification code'`. */
  label?: string;
  /** Form field name forwarded to the native input. */
  name?: string;
  /** Override status / resend copy for any language or i18n library. */
  labels?: Partial<OtpInputLabels>;
};

const MAX_LENGTH = 12;

function normalizeLocaleDigits(raw: string): string {
  // Normalize full-width digits (NFKC) and Arabic-Indic / Persian digits to ASCII 0-9
  return raw
    .normalize('NFKC')
    .replace(/[\u0660-\u0669]/g, (ch) => String(ch.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, (ch) => String(ch.charCodeAt(0) - 0x06f0));
}

function sanitizeCode(raw: string, pattern: OtpPattern, maxLength: number): string {
  const normalized = normalizeLocaleDigits(raw).replace(/[\s-]+/g, '');
  const statefulPattern = typeof pattern !== 'string' && (pattern.global || pattern.sticky)
    ? new RegExp(pattern)
    : undefined;
  let filtered = '';
  for (const ch of normalized) {
    if (pattern === 'numeric') {
      if (ch >= '0' && ch <= '9') filtered += ch;
    } else if (pattern === 'alpha') {
      if (/[a-zA-Z]/.test(ch)) filtered += ch.toUpperCase();
    } else if (pattern === 'alphanumeric') {
      if (/[a-zA-Z0-9]/.test(ch)) filtered += ch.toUpperCase();
    } else {
      if (statefulPattern) statefulPattern.lastIndex = 0;
      if ((statefulPattern ?? pattern).test(ch)) filtered += ch;
    }
    if (filtered.length >= maxLength) break;
  }
  return filtered;
}

export function OtpInput({
  length: rawLength = 6,
  value: controlledValue,
  defaultValue = '',
  onChange,
  onComplete,
  variant = 'box',
  size = 'md',
  separator = false,
  pattern = 'numeric',
  masked = false,
  status = 'idle',
  errorMessage = "That code didn't work. Try again.",
  clearOnError = false,
  successLabel = 'Verified',
  onResend,
  resendIn = 30,
  align = 'start',
  disabled = false,
  autoFocus = false,
  label = 'Verification code',
  name,
  labels,
  className,
  style,
  ref,
  ...props
}: OtpInputProps) {
  const t: OtpInputLabels = { ...DEFAULT_LABELS, ...labels };
  const length = Math.max(1, Math.min(MAX_LENGTH, Math.floor(rawLength)));
  const isControlled = controlledValue !== undefined;
  const hasError = status === 'error';

  const [innerValue, setInnerValue] = useState(() => sanitizeCode(defaultValue, pattern, length));
  const code = isControlled ? sanitizeCode(controlledValue, pattern, length) : innerValue.slice(0, length);
  // Persist truncation across future length changes.
  if (!isControlled && innerValue !== code) setInnerValue(code);

  const [focused, setFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(() => Math.min(code.length, length - 1));
  const [clearing, setClearing] = useState(false);
  const [enteredAt, setEnteredAt] = useState<number[]>(() => Array.from({ length }, () => 0));
  const [bulkStart, setBulkStart] = useState<number | null>(null);
  const [cooldown, setCooldown] = useState(() => (onResend ? Math.max(0, Math.floor(resendIn)) : 0));

  const inputRef = useRef<HTMLInputElement>(null);
  const slotsRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLSpanElement>(null);
  const slotElsRef = useRef<(HTMLDivElement | null)[]>([]);
  const ringReadyRef = useRef(false);
  const prevCodeRef = useRef(code);
  const prevStatusRef = useRef<OtpStatus>(status);
  const completedForRef = useRef<string | null>(null);
  const errorId = useId();

  const locked = disabled || status === 'verifying' || status === 'success' || clearing;
  const sepIndex =
    separator === true
      ? Math.floor(length / 2)
      : typeof separator === 'number' && separator > 0 && separator < length
        ? Math.floor(separator)
        : null;

  const updateCode = useCallback(
    (nextRaw: string, nextCursor?: number) => {
      const next = sanitizeCode(nextRaw, pattern, length);
      const prev = prevCodeRef.current;

      // Track newly entered character indices for staggered pop animation
      if (next.length > prev.length) {
        const now = Date.now();
        let firstDiff = -1;
        let diffCount = 0;
        const nextStamps = [...enteredAt];
        for (let i = 0; i < length; i++) {
          if (next[i] && next[i] !== prev[i]) {
            if (firstDiff === -1) firstDiff = i;
            diffCount++;
            nextStamps[i] = now;
          }
        }
        setEnteredAt(nextStamps);
        setBulkStart(diffCount > 1 ? firstDiff : null);
      } else {
        setBulkStart(null);
      }

      prevCodeRef.current = next;
      if (!isControlled) setInnerValue(next);
      onChange?.(next);

      const cursor = nextCursor !== undefined ? Math.min(Math.max(0, nextCursor), length - 1) : Math.min(next.length, length - 1);
      setActiveIndex(cursor);

      if (next.length === length) {
        if (completedForRef.current !== next) {
          completedForRef.current = next;
          onComplete?.(next);
        }
      } else {
        completedForRef.current = null;
      }
    },
    [enteredAt, isControlled, length, onChange, onComplete, pattern],
  );
  const updateCodeRef = useRef(updateCode);
  useIsomorphicLayoutEffect(() => {
    updateCodeRef.current = updateCode;
  }, [updateCode]);

  // Sync activeIndex when controlled value changes externally
  useEffect(() => {
    prevCodeRef.current = code;
    if (code.length < length) {
      completedForRef.current = null;
    }
    setActiveIndex((curr) => Math.min(curr, Math.min(code.length, length - 1)));
  }, [code, length]);

  // Shake & optional animated auto-clear when status transitions to 'error'
  useEffect(() => {
    const prev = prevStatusRef.current;
    prevStatusRef.current = status;
    setClearing(false);
    if (status === 'error' && prev !== 'error') {
      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
      if (!reduced && slotsRef.current?.animate) {
        slotsRef.current.animate(
          [
            { transform: 'none' },
            { transform: 'translateX(-6px)' },
            { transform: 'translateX(5px)' },
            { transform: 'translateX(-3px)' },
            { transform: 'translateX(2px)' },
            { transform: 'none' },
          ],
          { duration: 420, easing: 'ease-out' },
        );
      }
      const failedCode = prevCodeRef.current;
      if (clearOnError && failedCode.length > 0) {
        const lockTimer = window.setTimeout(() => {
          if (prevCodeRef.current === failedCode) setClearing(true);
        }, 680);
        const clearTimer = window.setTimeout(() => {
          setClearing(false);
          if (prevCodeRef.current !== failedCode) return;
          updateCodeRef.current('', 0);
          inputRef.current?.focus({ preventScroll: true });
        }, 960);
        return () => {
          window.clearTimeout(lockTimer);
          window.clearTimeout(clearTimer);
        };
      }
    }
  }, [status, clearOnError]);

  // Resend countdown timer
  useEffect(() => {
    if (!onResend || cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((c) => (c <= 1 ? 0 : c - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [onResend, cooldown]);

  // Sync hidden input selection range with activeIndex
  const syncSelection = useCallback(
    (idx: number) => {
      const el = inputRef.current;
      if (!el || document.activeElement !== el) return;
      try {
        if (idx < code.length) {
          el.setSelectionRange(idx, idx + 1);
        } else {
          el.setSelectionRange(code.length, code.length);
        }
      } catch {
        // Ignore selection errors on unsupported input types
      }
    },
    [code.length],
  );

  useEffect(() => {
    if (focused) syncSelection(activeIndex);
  }, [focused, activeIndex, code, syncSelection]);

  // Gliding focus ring geometry
  const positionRing = useCallback(() => {
    const ring = ringRef.current;
    const target = slotElsRef.current[activeIndex];
    if (!ring || !target || !focused || locked) {
      if (ring) delete ring.dataset.visible;
      ringReadyRef.current = false;
      if (ring) delete ring.dataset.ready;
      return;
    }
    ring.style.width = `${target.offsetWidth}px`;
    ring.style.height = variant === 'underline' ? '2px' : `${target.offsetHeight}px`;
    ring.style.transform =
      variant === 'underline'
        ? `translate(${target.offsetLeft}px, ${target.offsetTop + target.offsetHeight - 2}px)`
        : `translate(${target.offsetLeft}px, ${target.offsetTop}px)`;
    ring.dataset.visible = '';
    if (!ringReadyRef.current) {
      requestAnimationFrame(() => {
        if (ringRef.current && ringRef.current.dataset.visible !== undefined) {
          ringReadyRef.current = true;
          ringRef.current.dataset.ready = '';
        }
      });
    }
  }, [activeIndex, focused, locked, variant]);

  useIsomorphicLayoutEffect(() => {
    positionRing();
    if (typeof ResizeObserver === 'undefined' || !slotsRef.current) return;
    const ro = new ResizeObserver(positionRing);
    ro.observe(slotsRef.current);
    return () => ro.disconnect();
  }, [positionRing]);

  const handlePointerUp = (e: React.PointerEvent<HTMLInputElement>) => {
    if (locked) return;
    const x = e.clientX;
    let chosen = Math.min(code.length, length - 1);
    for (let i = 0; i < length; i++) {
      const el = slotElsRef.current[i];
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (x >= r.left && x <= r.right) {
        chosen = Math.min(i, code.length, length - 1);
        break;
      }
    }
    setActiveIndex(chosen);
    syncSelection(chosen);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (locked) {
      e.preventDefault();
      return;
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(0, i - 1));
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => Math.min(code.length, length - 1, i + 1));
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActiveIndex(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setActiveIndex(Math.min(code.length, length - 1));
    } else if (e.key === 'Backspace') {
      e.preventDefault();
      if (activeIndex < code.length) {
        const next = code.slice(0, activeIndex) + code.slice(activeIndex + 1);
        updateCode(next, Math.max(0, activeIndex));
      } else if (code.length > 0) {
        const next = code.slice(0, -1);
        updateCode(next, next.length);
      }
    } else if (e.key === 'Delete') {
      e.preventDefault();
      if (activeIndex < code.length) {
        const next = code.slice(0, activeIndex) + code.slice(activeIndex + 1);
        updateCode(next, activeIndex);
      }
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (locked) return;
    const raw = e.target.value;
    const next = sanitizeCode(raw, pattern, length);
    const prev = prevCodeRef.current;
    const rawSel = e.target.selectionStart;
    let nextCursor: number | undefined;
    if (rawSel !== null && rawSel < raw.length) {
      nextCursor = sanitizeCode(raw.slice(0, rawSel), pattern, length).length;
    } else if (prev.length === next.length && activeIndex < length - 1 && next[activeIndex] !== prev[activeIndex]) {
      nextCursor = activeIndex + 1;
    }
    updateCode(raw, nextCursor);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    if (locked) return;
    const text = e.clipboardData.getData('text/plain');
    if (!text) return;
    e.preventDefault();
    const cleaned = sanitizeCode(text, pattern, length);
    if (!cleaned) return;
    if (cleaned.length >= length) {
      updateCode(cleaned.slice(0, length), length - 1);
    } else {
      const before = code.slice(0, activeIndex);
      const after = code.slice(activeIndex + cleaned.length);
      const merged = (before + cleaned + after).slice(0, length);
      updateCode(merged, Math.min(activeIndex + cleaned.length, length - 1));
    }
  };

  const statusAnnouncement = status === 'verifying' ? t.verifying : status === 'success' ? successLabel : '';

  const rootVars = {
    '--otp-n': length,
    '--otp-sep-w': sepIndex !== null ? '18px' : '0px',
    ...style,
  } as CSSProperties;

  return (
    <>
      <style href="biu-otp-input-v1" precedence="default">
        {css}
      </style>
      <div
        ref={ref}
        data-biu="otp-root"
        data-variant={variant}
        data-size={size}
        data-status={status}
        data-align={align}
        data-disabled={disabled || undefined}
        data-clearing={clearing || undefined}
        className={className}
        style={rootVars}
        {...props}
      >
        <div data-biu="otp-stage">
          <div ref={slotsRef} data-biu="otp-slots">
            <span ref={ringRef} data-biu="otp-ring" aria-hidden="true" />

            <input
              ref={inputRef}
              type="text"
              name={name}
              value={code}
              maxLength={length}
              autoFocus={autoFocus}
              disabled={disabled}
              readOnly={status === 'verifying' || status === 'success' || clearing}
              autoComplete="one-time-code"
              inputMode={pattern === 'numeric' ? 'numeric' : 'text'}
              spellCheck={false}
              autoCapitalize="characters"
              aria-label={`${label}, ${t.digitsHint(length)}`}
              aria-invalid={hasError || undefined}
              aria-describedby={hasError ? errorId : undefined}
              data-biu="otp-input"
              onFocus={() => {
                setFocused(true);
                setActiveIndex(Math.min(code.length, length - 1));
              }}
              onBlur={() => setFocused(false)}
              onPointerUp={handlePointerUp}
              onKeyDown={handleKeyDown}
              onChange={handleChange}
              onPaste={handlePaste}
            />

            {Array.from({ length }, (_, idx) => {
              const ch = code[idx] ?? '';
              const isActive = focused && !locked && activeIndex === idx;
              const isFilled = ch !== '';
              const staggerDelay =
                clearing
                  ? `${(length - 1 - idx) * 22}ms`
                  : bulkStart !== null && idx >= bulkStart
                    ? `${(idx - bulkStart) * 42}ms`
                    : '0ms';

              return (
                <React.Fragment key={idx}>
                  {sepIndex === idx && <span data-biu="otp-sep" aria-hidden="true" />}
                  <div
                    ref={(el) => {
                      slotElsRef.current[idx] = el;
                    }}
                    data-biu="otp-slot"
                    data-active={isActive || undefined}
                    data-filled={isFilled || undefined}
                    style={{ '--otp-i': idx } as CSSProperties}
                    aria-hidden="true"
                  >
                    {isFilled ? (
                      <span
                        key={`${idx}-${enteredAt[idx]}`}
                        data-biu="otp-char"
                        data-masked={masked || undefined}
                        style={{ animationDelay: staggerDelay }}
                      >
                        {masked ? <span data-biu="otp-dot" /> : ch}
                      </span>
                    ) : isActive ? (
                      <span data-biu="otp-caret" />
                    ) : null}
                  </div>
                </React.Fragment>
              );
            })}
          </div>

          {/* Success Morph Pill */}
          <div data-biu="otp-pill" data-open={status === 'success' || undefined} aria-hidden={status !== 'success'}>
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m3.5 8.5 3 3 6-6.5" pathLength={1} />
            </svg>
            <span>{successLabel}</span>
          </div>
        </div>

        {/* Collapsible Error Message Rail */}
        <div data-biu="otp-error-rail" data-open={hasError || undefined} aria-hidden={!hasError} inert={!hasError}>
          <div data-biu="otp-error-inner">
            <p id={errorId} data-biu="otp-error" role="alert">
              {errorMessage}
            </p>
          </div>
        </div>

        {/* Optional Built-in Resend Row */}
        {onResend && status !== 'success' && (
          <div data-biu="otp-resend">
            <span>{t.resendPrompt}</span>
            <button
              type="button"
              data-biu="otp-resend-btn"
              disabled={cooldown > 0 || status === 'verifying' || disabled}
              onClick={() => {
                setCooldown(Math.max(0, Math.floor(resendIn)));
                onResend();
              }}
            >
              {cooldown > 0 ? t.resendIn(cooldown) : t.resendAction}
            </button>
          </div>
        )}

        <span className="biu-otp-sr" role="status" aria-live="polite">
          {statusAnnouncement}
        </span>
      </div>
    </>
  );
}

/** Alias matching HeroUI / shadcn `InputOTP` naming. */
export const InputOTP = OtpInput;

const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
@layer components.biu-base {
[data-biu="otp-root"]{
  --otp-box:46px;
  --otp-gap:8px;
  --otp-bg:var(--biu-color-surface, #ffffff);
  --otp-bg-filled:var(--biu-color-surface, #ffffff);
  --otp-border:var(--biu-color-border-strong, rgba(20,20,22,.15));
  --otp-ink:var(--biu-color-text, rgba(20,20,22,.92));
  --otp-muted:var(--biu-color-supporting, rgba(20,20,22,.56));
  --otp-halo:var(--biu-shadow-focus-ring, 0 0 0 4px rgba(20,20,22,.08));
  --otp-danger:#dc2626;
  --otp-danger-halo:0 0 0 4px rgba(220,38,38,.14);
  --otp-success-bg:var(--biu-tone-success-bg, rgba(0,168,72,.12));
  --otp-success-fg:var(--biu-tone-success-fg, #0f6b3c);
  --otp-ease:var(--biu-ease-out, cubic-bezier(.22,1,.36,1));
  width:100%;
  max-width:100%;
  display:flex;
  flex-direction:column;
  align-items:flex-start;
  font-family:var(--biu-font-sans, Inter,InterVariable,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif);
}
[data-biu="otp-root"][data-align="center"]{align-items:center}
[data-biu="otp-root"][data-size="sm"]{--otp-box:38px;--otp-gap:6px}
[data-biu="otp-root"][data-size="lg"]{--otp-box:54px;--otp-gap:10px}
[data-biu="otp-root"] *{box-sizing:border-box}
@media (max-width: 420px){
  [data-biu="otp-root"]{--otp-box:40px;--otp-gap:6px}
  [data-biu="otp-root"][data-size="lg"]{--otp-box:46px;--otp-gap:8px}
}

[data-biu="otp-stage"]{
  position:relative;
  display:inline-grid;
  place-items:center;
  max-width:100%;
}

[data-biu="otp-slots"]{
  --slot-size:var(--otp-box);
  position:relative;
  display:inline-flex;
  align-items:center;
  max-width:100%;
  gap:var(--otp-gap);
  transition:opacity 240ms var(--otp-ease),transform 260ms var(--otp-ease);
}
[data-biu="otp-root"][data-status="success"] [data-biu="otp-slots"]{
  opacity:0;
  transform:scale(.76);
  pointer-events:none;
}

[data-biu="otp-input"]{
  position:absolute;
  inset:0;
  z-index:2;
  width:100%;
  height:100%;
  border:0;
  margin:0;
  padding:0;
  background:transparent;
  color:transparent;
  caret-color:transparent;
  font-size:16px;
  letter-spacing:-1em;
  outline:none;
  cursor:text;
}
[data-biu="otp-input"]:disabled{cursor:not-allowed}

[data-biu="otp-slot"]{
  position:relative;
  display:grid;
  place-items:center;
  flex:0 1 var(--slot-size);
  width:var(--slot-size);
  min-width:28px;
  height:calc(var(--slot-size) * 1.16);
  border-radius:calc(var(--slot-size) * .24);
  background:var(--otp-bg);
  color:var(--otp-ink);
  box-shadow:inset 0 0 0 1px var(--otp-border),0 1px 2px rgba(20,20,22,.04);
  font-size:calc(var(--slot-size) * .44);
  font-weight:560;
  font-variant-numeric:tabular-nums;
  overflow:hidden;
  transition:box-shadow 160ms ease,background-color 160ms ease,opacity 160ms ease;
}
[data-biu="otp-root"][data-variant="pill"] [data-biu="otp-slot"]{
  border-radius:999px;
}
[data-biu="otp-root"][data-variant="underline"] [data-biu="otp-slot"]{
  border-radius:0;
  background:transparent;
  box-shadow:inset 0 -1.5px 0 var(--otp-border);
}
[data-biu="otp-root"][data-disabled] [data-biu="otp-slot"]{
  opacity:.48;
}
[data-biu="otp-root"][data-status="error"] [data-biu="otp-slot"]{
  box-shadow:inset 0 0 0 1.5px var(--otp-danger);
}
[data-biu="otp-root"][data-variant="underline"][data-status="error"] [data-biu="otp-slot"]{
  box-shadow:inset 0 -2px 0 var(--otp-danger);
}

/* Verifying light shimmer across slots */
[data-biu="otp-root"][data-status="verifying"] [data-biu="otp-slot"]::after{
  content:"";
  position:absolute;
  inset:0;
  background:linear-gradient(105deg,transparent 25%,rgba(128,128,128,.16) 50%,transparent 75%);
  background-size:220% 100%;
  animation:biu-otp-shimmer 1.25s ease-in-out infinite;
  animation-delay:calc(var(--otp-i, 0) * 70ms);
}
@keyframes biu-otp-shimmer{
  0%{background-position:130% 0}
  100%{background-position:-130% 0}
}

/* Gliding focus ring */
[data-biu="otp-ring"]{
  position:absolute;
  top:0;
  left:0;
  z-index:1;
  pointer-events:none;
  opacity:0;
  border-radius:calc(var(--slot-size) * .24);
  box-shadow:inset 0 0 0 1.5px var(--otp-ink),var(--otp-halo);
}
[data-biu="otp-root"][data-variant="pill"] [data-biu="otp-ring"]{
  border-radius:999px;
}
[data-biu="otp-root"][data-variant="underline"] [data-biu="otp-ring"]{
  border-radius:999px;
  background:var(--otp-ink);
  box-shadow:none;
}
[data-biu="otp-root"][data-status="error"] [data-biu="otp-ring"]{
  box-shadow:inset 0 0 0 1.5px var(--otp-danger),var(--otp-danger-halo);
}
[data-biu="otp-root"][data-variant="underline"][data-status="error"] [data-biu="otp-ring"]{
  background:var(--otp-danger);
  box-shadow:none;
}
[data-biu="otp-ring"][data-visible]{opacity:1}
[data-biu="otp-ring"][data-ready]{
  transition:transform 260ms var(--otp-ease),width 260ms var(--otp-ease),height 260ms var(--otp-ease),opacity 140ms ease,box-shadow 160ms ease;
}

/* Character pop-in & clearing pop-out */
[data-biu="otp-char"]{
  display:grid;
  place-items:center;
  animation:biu-otp-pop 260ms var(--otp-ease) both;
}
[data-biu="otp-root"][data-clearing] [data-biu="otp-char"]{
  animation:biu-otp-out 220ms var(--otp-ease) forwards;
}
@keyframes biu-otp-pop{
  0%{opacity:0;transform:translateY(4px) scale(.72);filter:blur(3px)}
  100%{opacity:1;transform:none;filter:none}
}
@keyframes biu-otp-out{
  0%{opacity:1;transform:none;filter:none}
  100%{opacity:0;transform:translateY(-4px) scale(.78);filter:blur(2px)}
}

[data-biu="otp-dot"]{
  width:calc(var(--slot-size) * .22);
  height:calc(var(--slot-size) * .22);
  border-radius:999px;
  background:currentColor;
}

/* Blinking caret */
[data-biu="otp-caret"]{
  width:1.5px;
  height:42%;
  border-radius:999px;
  background:var(--otp-ink);
  animation:biu-otp-blink 1.1s ease-in-out infinite;
}
@keyframes biu-otp-blink{
  0%,45%,100%{opacity:1}
  55%,90%{opacity:0}
}

/* Center dash separator */
[data-biu="otp-sep"]{
  width:10px;
  height:2px;
  border-radius:999px;
  background:var(--otp-border);
  flex:none;
}

/* Success pill morph */
[data-biu="otp-pill"]{
  position:absolute;
  display:inline-flex;
  align-items:center;
  gap:7px;
  height:36px;
  padding:0 16px;
  border-radius:999px;
  background:var(--otp-success-bg);
  color:var(--otp-success-fg);
  font-size:13px;
  font-weight:580;
  pointer-events:none;
  opacity:0;
  transform:scale(.82);
  transition:opacity 220ms var(--otp-ease) 80ms,transform 280ms var(--otp-ease) 80ms;
}
[data-biu="otp-pill"][data-open]{
  opacity:1;
  transform:scale(1);
}
[data-biu="otp-pill"] svg{width:15px;height:15px;flex:none}
[data-biu="otp-pill"] path{
  stroke-dasharray:1;
  stroke-dashoffset:1;
  transition:stroke-dashoffset 300ms var(--otp-ease) 160ms;
}
[data-biu="otp-pill"][data-open] path{stroke-dashoffset:0}

/* Smooth collapsible error message */
[data-biu="otp-error-rail"]{
  display:grid;
  grid-template-rows:0fr;
  transition:grid-template-rows 200ms var(--otp-ease);
}
[data-biu="otp-error-rail"][data-open]{grid-template-rows:1fr}
[data-biu="otp-error-inner"]{min-height:0;overflow:hidden}
[data-biu="otp-error"]{
  margin:8px 0 0;
  font-size:12.5px;
  line-height:18px;
  color:var(--otp-danger);
}

/* Built-in resend row */
[data-biu="otp-resend"]{
  display:inline-flex;
  align-items:center;
  gap:6px;
  margin-top:12px;
  font-size:12.5px;
  color:var(--otp-muted);
}
[data-biu="otp-resend-btn"]{
  border:0;
  padding:0;
  background:transparent;
  color:var(--otp-ink);
  font:inherit;
  font-weight:540;
  cursor:pointer;
  text-decoration:underline;
  text-underline-offset:3px;
}
[data-biu="otp-resend-btn"]:disabled{
  color:var(--otp-muted);
  text-decoration:none;
  cursor:default;
}

.biu-otp-sr{
  position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;
  clip:rect(0,0,0,0);white-space:nowrap;border:0;
}

@media(prefers-reduced-motion:reduce){
  [data-biu="otp-slots"],[data-biu="otp-ring"],[data-biu="otp-pill"],[data-biu="otp-pill"] path,[data-biu="otp-error-rail"]{transition:none!important}
  [data-biu="otp-char"],[data-biu="otp-caret"],[data-biu="otp-root"][data-status="verifying"] [data-biu="otp-slot"]::after{animation:none!important}
}
}
`;
