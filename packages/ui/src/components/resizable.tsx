'use client';
import React, {
  Children,
  Fragment,
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';

export type ResizableDirection = 'horizontal' | 'vertical';

export type ResizablePanelHandle = {
  collapse: () => void;
  expand: (minSize?: number) => void;
  resize: (size: number) => void;
  getSize: () => number;
  isCollapsed: () => boolean;
};

export type ResizablePanelGroupProps = Omit<ComponentPropsWithRef<'div'>, 'children'> & {
  children: ReactNode;
  /** Layout axis. Supports both `direction` (AffectUI / v3) and `orientation` (shadcn Base / v4). */
  direction?: ResizableDirection;
  /** Alias for `direction` matching shadcn/ui Base Resizable v4 API. */
  orientation?: ResizableDirection;
  /** Called with percentage sizes (rounded to 1 decimal, summing to 100) whenever layout changes. */
  onLayout?: (sizes: number[]) => void;
  /** Alias for `onLayout` matching react-resizable-panels v4 API. */
  onLayoutChange?: (sizes: number[]) => void;
  /** Percentage step moved per Arrow key press (Shift doubles it). Defaults to 5. */
  keyboardStep?: number;
  /** Optional localStorage key to persist and restore pane sizes across sessions. */
  autoSaveId?: string;
};

export type ResizablePanelProps = ComponentPropsWithRef<'div'> & {
  /** Initial percentage size (0–100). Unspecified panes share remaining space evenly. */
  defaultSize?: number;
  /** Minimum expanded percentage size (0–100). Defaults to 0. */
  minSize?: number;
  /** Maximum percentage size (0–100). Defaults to 100. */
  maxSize?: number;
  /** Allow snapping the pane closed when dragged past half its minSize or toggled via Enter. */
  collapsible?: boolean;
  /** Percentage size when collapsed (0 hides & sets `inert`; > 0 keeps e.g. an icon rail). Defaults to 0. */
  collapsedSize?: number;
  /** Called when a collapsible panel transitions into its collapsed state. */
  onCollapse?: () => void;
  /** Called when a collapsible panel expands from its collapsed state. */
  onExpand?: () => void;
  /** Called whenever this panel's percentage size changes. */
  onResize?: (size: number) => void;
  /** Imperative handle for programmatic collapse, expand, and resize. */
  panelRef?: Ref<ResizablePanelHandle>;
};

export type ResizableHandleProps = ComponentPropsWithRef<'div'> & {
  /** Render a centered visual drag grip pill over the hairline divider. */
  withHandle?: boolean;
  /** Visual grip style when `withHandle` is enabled. Defaults to `'pill'`. */
  handleVariant?: 'pill' | 'dots';
  /** Disable dragging and keyboard resizing on this divider. */
  disabled?: boolean;
};

type PanelSpec = {
  index: number;
  id: string;
  defaultSize?: number;
  minSize: number;
  maxSize: number;
  collapsible: boolean;
  collapsedSize: number;
  onCollapse?: () => void;
  onExpand?: () => void;
  onResize?: (size: number) => void;
};

type GroupContextValue = {
  direction: ResizableDirection;
  sizes: number[];
  specs: PanelSpec[];
  draggingHandle: number | null;
  getPanelId: (index: number) => string;
  startDrag: (handleIndex: number, event: PointerEvent<HTMLDivElement>) => void;
  onHandleKeyDown: (handleIndex: number, event: KeyboardEvent<HTMLDivElement>) => void;
  resetHandle: (handleIndex: number) => void;
  collapsePanel: (panelIndex: number) => void;
  expandPanel: (panelIndex: number, minSizeOverride?: number) => void;
  resizePanel: (panelIndex: number, targetSize: number) => void;
};

const GroupContext = createContext<GroupContextValue | null>(null);
const PanelIndexContext = createContext<number>(-1);
const HandleIndexContext = createContext<number>(-1);

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function roundSize(value: number): number {
  return Math.round(value * 10) / 10;
}

function flattenChildren(children: ReactNode): ReactNode[] {
  const result: ReactNode[] = [];
  Children.forEach(children, (child) => {
    if (isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment) {
      result.push(...flattenChildren(child.props.children));
    } else if (child !== null && child !== undefined && typeof child !== 'boolean') {
      result.push(child);
    }
  });
  return result;
}

function isPanelElement(node: ReactNode): node is ReactElement<ResizablePanelProps> {
  return isValidElement(node) && node.type === ResizablePanel;
}

function isHandleElement(node: ReactNode): node is ReactElement<ResizableHandleProps> {
  return isValidElement(node) && node.type === ResizableHandle;
}

function fitSizes(
  preferred: number[],
  bounds: { min: number; max: number }[],
  round: boolean,
): number[] | undefined {
  const scale = round ? 10 : 1;
  const limits = bounds.map(({ min, max }) => ({
    min: round ? Math.ceil(min * scale - 1e-8) : min,
    max: round ? Math.floor(max * scale + 1e-8) : max,
  }));
  if (limits.some(({ min, max }) => min > max)) return;
  const sizes = preferred.map((size, i) => clamp(round ? Math.round(size * scale) : size, limits[i].min, limits[i].max));
  const delta = 100 * scale - sizes.reduce((sum, size) => sum + size, 0);
  const room = sizes.map((size, i) => delta > 0 ? limits[i].max - size : size - limits[i].min);
  let available = room.reduce((sum, size) => sum + size, 0);
  let remaining = Math.abs(delta);
  if (remaining > available + 1e-8) return;

  // Move the residual in proportion to remaining room, keeping each panel inside its bounds.
  return sizes.map((size, i) => {
    const share = available > 0 ? clamp((remaining * room[i]) / available, 0, room[i]) : 0;
    const adjustment = round ? Math.round(share) : share;
    available -= room[i];
    remaining -= adjustment;
    return (size + Math.sign(delta) * adjustment) / scale;
  });
}

function allocateSizes(preferred: number[], specs: PanelSpec[], collapsed: boolean[]): number[] {
  const expandedBounds = specs.map((spec) => ({ min: spec.minSize, max: spec.maxSize }));
  const bounds = expandedBounds.map((bound, i) => collapsed[i]
    ? { min: specs[i].collapsedSize, max: specs[i].collapsedSize }
    : bound);
  // Prefer tenths, but honor exact bounds when no one-decimal layout fits.
  return fitSizes(preferred, bounds, true) ?? fitSizes(preferred, bounds, false)
    ?? fitSizes(preferred, expandedBounds, true) ?? fitSizes(preferred, expandedBounds, false)
    ?? fitSizes(preferred, specs.map(() => ({ min: 0, max: 100 })), true)!;
}

function computeDefaultSizes(specs: PanelSpec[]): number[] {
  if (!specs.length) return [];
  const specified = specs.filter((s) => typeof s.defaultSize === 'number' && Number.isFinite(s.defaultSize));
  const unspecifiedCount = specs.length - specified.length;
  const specifiedSum = specified.reduce((acc, s) => acc + Math.max(0, s.defaultSize!), 0);
  const remaining = Math.max(0, 100 - specifiedSum);
  const fallback = unspecifiedCount > 0 ? remaining / unspecifiedCount : 0;

  const base = specs.map((s) =>
    typeof s.defaultSize === 'number' && Number.isFinite(s.defaultSize) ? Math.max(0, s.defaultSize) : fallback,
  );
  const collapsed = specs.map((s, i) => s.collapsible && base[i] <= s.collapsedSize + 0.05);
  const raw = specs.map((s, i) => collapsed[i] ? s.collapsedSize : clamp(base[i], s.minSize, s.maxSize));
  const sum = raw.reduce((acc, n) => acc + n, 0);
  const preferred = raw.map((size) => sum > 0 ? (size / sum) * 100 : 100 / specs.length);
  return allocateSizes(preferred, specs, collapsed);
}

function isSpecCollapsed(spec: PanelSpec, size: number): boolean {
  if (!spec.collapsible) return false;
  return size <= spec.collapsedSize + 0.15;
}

function computePairResize(
  startSizes: number[],
  specs: PanelSpec[],
  indexA: number,
  indexB: number,
  desiredA: number,
  allowCollapseSnap: boolean,
): number[] {
  const specA = specs[indexA];
  const specB = specs[indexB];
  if (!specA || !specB) return startSizes;

  const pairTotal = startSizes[indexA] + startSizes[indexB];
  const minA = specA.minSize;
  const maxA = Math.min(specA.maxSize, pairTotal);
  const minB = specB.minSize;
  const maxB = Math.min(specB.maxSize, pairTotal);

  let nextA = desiredA;
  let nextB = pairTotal - nextA;

  // Check collapse snap on panel A
  if (allowCollapseSnap && specA.collapsible && specA.minSize > specA.collapsedSize) {
    const thresholdA = specA.collapsedSize + (specA.minSize - specA.collapsedSize) / 2;
    if (desiredA < thresholdA && pairTotal - specA.collapsedSize <= maxB + 0.05) {
      nextA = specA.collapsedSize;
      nextB = pairTotal - nextA;
      const out = [...startSizes];
      out[indexA] = roundSize(nextA);
      out[indexB] = roundSize(nextB);
      return out;
    }
  }

  // Check collapse snap on panel B
  if (allowCollapseSnap && specB.collapsible && specB.minSize > specB.collapsedSize) {
    const desiredB = pairTotal - desiredA;
    const thresholdB = specB.collapsedSize + (specB.minSize - specB.collapsedSize) / 2;
    if (desiredB < thresholdB && pairTotal - specB.collapsedSize <= maxA + 0.05) {
      nextB = specB.collapsedSize;
      nextA = pairTotal - nextB;
      const out = [...startSizes];
      out[indexA] = roundSize(nextA);
      out[indexB] = roundSize(nextB);
      return out;
    }
  }

  // Clamp both panels within their expanded min/max bounds
  const lowA = Math.max(minA, pairTotal - maxB);
  const highA = Math.min(maxA, pairTotal - minB);
  if (lowA <= highA) {
    nextA = clamp(desiredA, lowA, highA);
  } else {
    nextA = clamp(desiredA, 0, pairTotal);
  }
  nextB = pairTotal - nextA;

  const roundedA = roundSize(nextA);
  const roundedB = roundSize(nextB);
  const roundFits = lowA > highA || (
    roundedA >= minA && roundedA <= maxA && roundedB >= minB && roundedB <= maxB
    && Math.abs(roundedA + roundedB - pairTotal) < 1e-8
  );
  const out = [...startSizes];
  out[indexA] = roundFits ? roundedA : nextA;
  out[indexB] = roundFits ? roundedB : nextB;
  return out;
}

export function ResizablePanelGroup({
  children,
  direction: directionProp,
  orientation: orientationProp,
  onLayout,
  onLayoutChange,
  keyboardStep = 5,
  autoSaveId,
  className,
  style,
  ref,
  ...props
}: ResizablePanelGroupProps) {
  const direction: ResizableDirection = orientationProp ?? directionProp ?? 'horizontal';
  const baseId = useId();
  const groupElRef = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => groupElRef.current!, []);

  const flat = useMemo(() => flattenChildren(children), [children]);

  const { specs, renderedChildren } = useMemo(() => {
    const collected: PanelSpec[] = [];
    let pIdx = 0;
    let hIdx = 0;
    const nodes = flat.map((child, rawIdx) => {
      if (isPanelElement(child)) {
        const idx = pIdx++;
        const p = child.props;
        const collapsedSize = Math.max(0, Math.min(100, p.collapsedSize ?? 0));
        const minSize = Math.max(collapsedSize, Math.min(100, p.minSize ?? 0));
        const maxSize = Math.max(minSize, Math.min(100, p.maxSize ?? 100));
        collected.push({
          index: idx,
          id: p.id ?? `${baseId}-panel-${idx}`,
          defaultSize: p.defaultSize,
          minSize,
          maxSize,
          collapsible: Boolean(p.collapsible),
          collapsedSize,
          onCollapse: p.onCollapse,
          onExpand: p.onExpand,
          onResize: p.onResize,
        });
        return (
          <PanelIndexContext.Provider key={child.key ?? `p-${rawIdx}`} value={idx}>
            {child}
          </PanelIndexContext.Provider>
        );
      }
      if (isHandleElement(child)) {
        const idx = hIdx++;
        return (
          <HandleIndexContext.Provider key={child.key ?? `h-${rawIdx}`} value={idx}>
            {child}
          </HandleIndexContext.Provider>
        );
      }
      return <Fragment key={`x-${rawIdx}`}>{child}</Fragment>;
    });
    return { specs: collected, renderedChildren: nodes };
  }, [flat, baseId]);

  const defaultSizes = useMemo(() => computeDefaultSizes(specs), [specs]);
  const [sizes, setSizes] = useState<number[]>(() => defaultSizes);
  const [draggingHandle, setDraggingHandle] = useState<number | null>(null);
  const [snapping, setSnapping] = useState(false);

  const sizesRef = useRef(sizes);
  sizesRef.current = sizes;
  const specsRef = useRef(specs);
  specsRef.current = specs;
  const defaultSizesRef = useRef(defaultSizes);
  defaultSizesRef.current = defaultSizes;
  const lastExpandedRef = useRef<Record<number, number>>({});
  const prevCollapsedRef = useRef<boolean[]>(specs.map((s, i) => isSpecCollapsed(s, defaultSizes[i] ?? 0)));
  const snapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Keep the current layout when it still fits the panel props.
  useEffect(() => {
    const current = sizesRef.current;
    let next = defaultSizes;
    if (current.length === specs.length) {
      const collapsed = specs.map((spec, index) => isSpecCollapsed(spec, current[index]));
      const outsideBounds = specs.some((spec, index) =>
        !collapsed[index] && (current[index] < spec.minSize || current[index] > spec.maxSize),
      );
      if (!outsideBounds) return;
      next = allocateSizes(current, specs, collapsed);
      if (next.every((size, index) => size === current[index])) return;
    }
    sizesRef.current = next;
    prevCollapsedRef.current = specs.map((spec, index) => isSpecCollapsed(spec, next[index]));
    setSizes(next);
  }, [specs, defaultSizes]);

  // Restore persisted layout on mount if autoSaveId is set
  useEffect(() => {
    if (!autoSaveId || typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(`biu-resizable:${autoSaveId}`);
      if (!raw) return;
      const parsed = JSON.parse(raw) as unknown;
      if (
        Array.isArray(parsed) &&
        parsed.length === specsRef.current.length &&
        parsed.every((n) => typeof n === 'number' && Number.isFinite(n) && n >= 0)
      ) {
        const sum = parsed.reduce((a, b) => a + b, 0);
        if (sum > 0 && Number.isFinite(sum)) {
          const normalized = parsed.map((n) => (n / sum) * 100);
          const currentSpecs = specsRef.current;
          const collapsed = currentSpecs.map((spec, i) => isSpecCollapsed(spec, normalized[i]));
          const restored = allocateSizes(normalized, currentSpecs, collapsed);
          sizesRef.current = restored;
          prevCollapsedRef.current = currentSpecs.map((spec, i) => isSpecCollapsed(spec, restored[i]));
          setSizes(restored);
        }
      }
    } catch {
      // Ignore storage failures
    }
  }, [autoSaveId]);

  useEffect(() => {
    return () => {
      if (snapTimerRef.current) clearTimeout(snapTimerRef.current);
    };
  }, []);

  const triggerSnap = useCallback(() => {
    setSnapping(true);
    if (snapTimerRef.current) clearTimeout(snapTimerRef.current);
    snapTimerRef.current = setTimeout(() => setSnapping(false), 240);
  }, []);

  const dragStateRef = useRef<{
    handleIndex: number;
    startPos: number;
    startSizes: number[];
    groupSpan: number;
    rtl: boolean;
    pointerId: number;
    target: HTMLDivElement;
  } | null>(null);

  const saveSizes = useCallback((next: number[]) => {
    if (!autoSaveId || typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(`biu-resizable:${autoSaveId}`, JSON.stringify(next));
    } catch {
      // Ignore quota/privacy errors
    }
  }, [autoSaveId]);

  const applySizes = useCallback(
    (next: number[], opts?: { snap?: boolean }) => {
      const prev = sizesRef.current;
      const changed = next.length !== prev.length || next.some((n, i) => Math.abs(n - prev[i]) > 0.01);
      if (!changed) return;

      if (opts?.snap) triggerSnap();

      const currSpecs = specsRef.current;
      next.forEach((size, idx) => {
        const spec = currSpecs[idx];
        if (!spec) return;
        const wasCollapsed = prevCollapsedRef.current[idx] ?? false;
        const nowCollapsed = isSpecCollapsed(spec, size);
        if (!nowCollapsed && size > spec.collapsedSize) {
          lastExpandedRef.current[idx] = size;
        }
        if (Math.abs(size - (prev[idx] ?? 0)) > 0.01) {
          spec.onResize?.(size);
        }
        if (!wasCollapsed && nowCollapsed) {
          spec.onCollapse?.();
        } else if (wasCollapsed && !nowCollapsed) {
          spec.onExpand?.();
        }
        prevCollapsedRef.current[idx] = nowCollapsed;
      });

      sizesRef.current = next;
      setSizes(next);
      onLayout?.(next);
      onLayoutChange?.(next);

      if (!dragStateRef.current) saveSizes(next);
    },
    [saveSizes, onLayout, onLayoutChange, triggerSnap],
  );

  const stopDrag = useCallback(() => {
    const state = dragStateRef.current;
    if (!state) return;
    dragStateRef.current = null;
    try {
      if (state.target.hasPointerCapture?.(state.pointerId)) {
        state.target.releasePointerCapture(state.pointerId);
      }
    } catch {
      // Ignore release errors
    }
    const finalSizes = sizesRef.current;
    if (finalSizes.some((size, i) => size !== state.startSizes[i])) saveSizes(finalSizes);
    setDraggingHandle(null);
  }, [saveSizes]);

  useEffect(() => {
    if (draggingHandle === null) return;
    const onMove = (event: globalThis.PointerEvent) => {
      const state = dragStateRef.current;
      if (!state || event.pointerId !== state.pointerId) return;
      const pos = direction === 'horizontal' ? event.clientX : event.clientY;
      const deltaPx = (pos - state.startPos) * (state.rtl ? -1 : 1);
      const deltaPct = state.groupSpan > 0 ? (deltaPx / state.groupSpan) * 100 : 0;
      const indexA = state.handleIndex;
      const indexB = state.handleIndex + 1;
      const desiredA = state.startSizes[indexA] + deltaPct;
      const next = computePairResize(state.startSizes, specsRef.current, indexA, indexB, desiredA, true);
      applySizes(next);
    };
    const onUp = (event: globalThis.PointerEvent) => {
      const state = dragStateRef.current;
      if (!state || event.pointerId !== state.pointerId) return;
      stopDrag();
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    window.addEventListener('lostpointercapture', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('lostpointercapture', onUp);
    };
  }, [draggingHandle, direction, applySizes, stopDrag]);

  const startDrag = useCallback(
    (handleIndex: number, event: PointerEvent<HTMLDivElement>) => {
      if (event.button !== 0 || dragStateRef.current) return;
      const groupEl = groupElRef.current;
      if (!groupEl) return;
      const rect = groupEl.getBoundingClientRect();
      const groupSpan = direction === 'horizontal' ? rect.width : rect.height;
      if (groupSpan <= 0) return;
      const rtl = direction === 'horizontal' && getComputedStyle(groupEl).direction === 'rtl';
      event.preventDefault();
      event.currentTarget.focus({ preventScroll: true });
      try {
        event.currentTarget.setPointerCapture?.(event.pointerId);
      } catch {
        // Ignore capture errors in synthetic environments
      }
      dragStateRef.current = {
        handleIndex,
        startPos: direction === 'horizontal' ? event.clientX : event.clientY,
        startSizes: [...sizesRef.current],
        groupSpan,
        rtl,
        pointerId: event.pointerId,
        target: event.currentTarget,
      };
      setDraggingHandle(handleIndex);
    },
    [direction],
  );

  const toggleCollapsibleAdjacent = useCallback(
    (handleIndex: number) => {
      const currSpecs = specsRef.current;
      const currSizes = sizesRef.current;
      const indexA = handleIndex;
      const indexB = handleIndex + 1;
      const specA = currSpecs[indexA];
      const specB = currSpecs[indexB];
      if (!specA || !specB) return;

      const pairTotal = currSizes[indexA] + currSizes[indexB];

      if (specA.collapsible) {
        const collapsed = isSpecCollapsed(specA, currSizes[indexA]);
        if (collapsed) {
          const restored = Math.max(
            specA.minSize,
            lastExpandedRef.current[indexA] ?? defaultSizesRef.current[indexA] ?? specA.minSize,
          );
          const next = computePairResize(currSizes, currSpecs, indexA, indexB, restored, false);
          applySizes(next, { snap: true });
        } else {
          lastExpandedRef.current[indexA] = currSizes[indexA];
          const next = [...currSizes];
          next[indexA] = roundSize(specA.collapsedSize);
          next[indexB] = roundSize(pairTotal - specA.collapsedSize);
          applySizes(next, { snap: true });
        }
        return;
      }

      if (specB.collapsible) {
        const collapsed = isSpecCollapsed(specB, currSizes[indexB]);
        if (collapsed) {
          const restored = Math.max(
            specB.minSize,
            lastExpandedRef.current[indexB] ?? defaultSizesRef.current[indexB] ?? specB.minSize,
          );
          const next = computePairResize(currSizes, currSpecs, indexA, indexB, pairTotal - restored, false);
          applySizes(next, { snap: true });
        } else {
          lastExpandedRef.current[indexB] = currSizes[indexB];
          const next = [...currSizes];
          next[indexB] = roundSize(specB.collapsedSize);
          next[indexA] = roundSize(pairTotal - specB.collapsedSize);
          applySizes(next, { snap: true });
        }
      }
    },
    [applySizes],
  );

  const resetHandle = useCallback(
    (handleIndex: number) => {
      const currSpecs = specsRef.current;
      const currSizes = sizesRef.current;
      const defaults = defaultSizesRef.current;
      const indexA = handleIndex;
      const indexB = handleIndex + 1;
      if (!currSpecs[indexA] || !currSpecs[indexB]) return;
      const targetA = defaults[indexA] ?? currSizes[indexA];
      const next = computePairResize(currSizes, currSpecs, indexA, indexB, targetA, false);
      applySizes(next, { snap: true });
    },
    [applySizes],
  );

  const onHandleKeyDown = useCallback(
    (handleIndex: number, event: KeyboardEvent<HTMLDivElement>) => {
      const currSpecs = specsRef.current;
      const currSizes = sizesRef.current;
      const indexA = handleIndex;
      const indexB = handleIndex + 1;
      const specA = currSpecs[indexA];
      const specB = currSpecs[indexB];
      if (!specA || !specB) return;

      if (event.key === 'Enter') {
        if (specA.collapsible || specB.collapsible) {
          event.preventDefault();
          toggleCollapsibleAdjacent(handleIndex);
        }
        return;
      }

      const rtl =
        direction === 'horizontal' &&
        groupElRef.current != null &&
        getComputedStyle(groupElRef.current).direction === 'rtl';

      const step = Math.max(0.5, keyboardStep) * (event.shiftKey ? 2 : 1);
      const pairTotal = currSizes[indexA] + currSizes[indexB];

      let delta: number | null = null;
      if (direction === 'horizontal') {
        if (event.key === 'ArrowRight') delta = rtl ? -step : step;
        else if (event.key === 'ArrowLeft') delta = rtl ? step : -step;
      } else {
        if (event.key === 'ArrowDown') delta = step;
        else if (event.key === 'ArrowUp') delta = -step;
      }

      if (delta !== null) {
        event.preventDefault();
        const currA = currSizes[indexA];
        // If panel A is collapsed and user moves right/down, expand cleanly to minSize
        let desiredA = currA + delta;
        if (specA.collapsible && isSpecCollapsed(specA, currA) && delta > 0) {
          desiredA = Math.max(specA.minSize, currA + delta);
        } else if (specB.collapsible && isSpecCollapsed(specB, currSizes[indexB]) && delta < 0) {
          desiredA = Math.min(pairTotal - specB.minSize, currA + delta);
        }
        const allowSnap = delta < 0 ? specA.collapsible : specB.collapsible;
        const next = computePairResize(currSizes, currSpecs, indexA, indexB, desiredA, allowSnap);
        applySizes(next, { snap: true });
        return;
      }

      if (event.key === 'Home') {
        event.preventDefault();
        const targetA = specA.collapsible ? specA.collapsedSize : specA.minSize;
        const next = computePairResize(currSizes, currSpecs, indexA, indexB, targetA, specA.collapsible);
        applySizes(next, { snap: true });
        return;
      }

      if (event.key === 'End') {
        event.preventDefault();
        const targetA = Math.min(specA.maxSize, pairTotal - (specB.collapsible ? specB.collapsedSize : specB.minSize));
        const next = computePairResize(currSizes, currSpecs, indexA, indexB, targetA, specB.collapsible);
        applySizes(next, { snap: true });
      }
    },
    [direction, keyboardStep, applySizes, toggleCollapsibleAdjacent],
  );

  const resizePanel = useCallback(
    (panelIndex: number, targetSize: number) => {
      const currSpecs = specsRef.current;
      const currSizes = sizesRef.current;
      if (!currSpecs[panelIndex] || currSpecs.length < 2) return;
      const neighborIndex = panelIndex < currSpecs.length - 1 ? panelIndex + 1 : panelIndex - 1;
      const isLeft = panelIndex < neighborIndex;
      const indexA = isLeft ? panelIndex : neighborIndex;
      const indexB = isLeft ? neighborIndex : panelIndex;
      const pairTotal = currSizes[indexA] + currSizes[indexB];
      const desiredA = isLeft ? targetSize : pairTotal - targetSize;
      const next = computePairResize(currSizes, currSpecs, indexA, indexB, desiredA, false);
      applySizes(next, { snap: true });
    },
    [applySizes],
  );

  const collapsePanel = useCallback(
    (panelIndex: number) => {
      const currSpecs = specsRef.current;
      const currSizes = sizesRef.current;
      const spec = currSpecs[panelIndex];
      if (!spec || !spec.collapsible || currSpecs.length < 2) return;
      if (isSpecCollapsed(spec, currSizes[panelIndex])) return;
      lastExpandedRef.current[panelIndex] = currSizes[panelIndex];
      const neighborIndex = panelIndex < currSpecs.length - 1 ? panelIndex + 1 : panelIndex - 1;
      const pairTotal = currSizes[panelIndex] + currSizes[neighborIndex];
      const next = [...currSizes];
      next[panelIndex] = roundSize(spec.collapsedSize);
      next[neighborIndex] = roundSize(pairTotal - spec.collapsedSize);
      applySizes(next, { snap: true });
    },
    [applySizes],
  );

  const expandPanel = useCallback(
    (panelIndex: number, minSizeOverride?: number) => {
      const currSpecs = specsRef.current;
      const currSizes = sizesRef.current;
      const spec = currSpecs[panelIndex];
      if (!spec || currSpecs.length < 2) return;
      const target = Math.max(
        minSizeOverride ?? spec.minSize,
        lastExpandedRef.current[panelIndex] ?? defaultSizesRef.current[panelIndex] ?? spec.minSize,
      );
      resizePanel(panelIndex, target);
    },
    [resizePanel],
  );

  const getPanelId = useCallback((index: number) => specsRef.current[index]?.id ?? `${baseId}-panel-${index}`, [baseId]);

  const ctxValue = useMemo<GroupContextValue>(
    () => ({
      direction,
      sizes,
      specs,
      draggingHandle,
      getPanelId,
      startDrag,
      onHandleKeyDown,
      resetHandle,
      collapsePanel,
      expandPanel,
      resizePanel,
    }),
    [
      direction,
      sizes,
      specs,
      draggingHandle,
      getPanelId,
      startDrag,
      onHandleKeyDown,
      resetHandle,
      collapsePanel,
      expandPanel,
      resizePanel,
    ],
  );

  return (
    <>
      <style href="biu-resizable-v1" precedence="default">
        {css}
      </style>
      <GroupContext.Provider value={ctxValue}>
        <div
          ref={groupElRef}
          data-biu="resizable-group"
          data-direction={direction}
          data-resizing={draggingHandle !== null || undefined}
          data-snap={snapping || undefined}
          className={className}
          style={style}
          {...props}
        >
          {renderedChildren}
        </div>
      </GroupContext.Provider>
    </>
  );
}

export function ResizablePanel({
  children,
  defaultSize: _defaultSize,
  minSize: _minSize,
  maxSize: _maxSize,
  collapsible: _collapsible,
  collapsedSize: _collapsedSize,
  onCollapse: _onCollapse,
  onExpand: _onExpand,
  onResize: _onResize,
  panelRef,
  className,
  style,
  id,
  ref,
  ...props
}: ResizablePanelProps) {
  const ctx = useContext(GroupContext);
  const index = useContext(PanelIndexContext);
  const spec = ctx?.specs[index];
  const size = ctx && index >= 0 ? (ctx.sizes[index] ?? 0) : 50;
  const collapsed = spec ? isSpecCollapsed(spec, size) : false;
  const hiddenByCollapse = Boolean(collapsed && spec && spec.collapsedSize === 0);

  useImperativeHandle(
    panelRef,
    () => ({
      collapse: () => ctx?.collapsePanel(index),
      expand: (minSizeOverride?: number) => ctx?.expandPanel(index, minSizeOverride),
      resize: (target: number) => ctx?.resizePanel(index, target),
      getSize: () => (ctx && index >= 0 ? (ctx.sizes[index] ?? 0) : 0),
      isCollapsed: () => {
        if (!ctx || index < 0) return false;
        const s = ctx.specs[index];
        return s ? isSpecCollapsed(s, ctx.sizes[index] ?? 0) : false;
      },
    }),
    [ctx, index],
  );

  return (
    <div
      ref={ref}
      id={id ?? spec?.id}
      data-biu="resizable-panel"
      data-collapsed={collapsed || undefined}
      inert={hiddenByCollapse || undefined}
      className={className}
      style={{
        flexGrow: size,
        flexShrink: 1,
        flexBasis: 0,
        ...style,
      }}
      {...props}
    >
      {children}
    </div>
  );
}

export function ResizableHandle({
  withHandle = false,
  handleVariant = 'pill',
  disabled = false,
  'aria-label': ariaLabel = 'Resize',
  className,
  onPointerDown,
  onBlur,
  onKeyDown,
  onDoubleClick,
  ref,
  ...props
}: ResizableHandleProps) {
  const ctx = useContext(GroupContext);
  const handleIndex = useContext(HandleIndexContext);
  const direction = ctx?.direction ?? 'horizontal';
  const dragging = ctx?.draggingHandle === handleIndex;
  const specA = ctx?.specs[handleIndex];
  const sizeA = ctx && handleIndex >= 0 ? ctx.sizes[handleIndex] ?? 0 : undefined;
  const ariaOrientation = direction === 'horizontal' ? 'vertical' : 'horizontal';
  const controlsId = ctx && handleIndex >= 0 ? ctx.getPanelId(handleIndex) : undefined;

  const [pointerFocused, setPointerFocused] = useState(false);

  return (
    <div
      ref={ref}
      role="separator"
      tabIndex={disabled ? undefined : 0}
      aria-label={ariaLabel}
      aria-orientation={ariaOrientation}
      aria-valuenow={sizeA}
      aria-valuemin={specA ? (specA.collapsible ? specA.collapsedSize : specA.minSize) : 0}
      aria-valuemax={specA?.maxSize ?? 100}
      aria-controls={controlsId}
      aria-disabled={disabled || undefined}
      data-biu="resizable-handle"
      data-direction={direction}
      data-dragging={dragging || undefined}
      data-disabled={disabled || undefined}
      data-with-handle={withHandle || undefined}
      data-pointer-focus={pointerFocused || undefined}
      className={className}
      onPointerDown={(e) => {
        onPointerDown?.(e);
        if (disabled || e.defaultPrevented || !ctx || handleIndex < 0) return;
        setPointerFocused(true);
        ctx.startDrag(handleIndex, e);
      }}
      onBlur={(e) => {
        onBlur?.(e);
        setPointerFocused(false);
      }}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (disabled || e.defaultPrevented || !ctx || handleIndex < 0) return;
        setPointerFocused(false);
        ctx.onHandleKeyDown(handleIndex, e);
      }}
      onDoubleClick={(e) => {
        onDoubleClick?.(e);
        if (disabled || e.defaultPrevented || !ctx || handleIndex < 0) return;
        ctx.resetHandle(handleIndex);
      }}
      {...props}
    >
      {withHandle && (
        <span data-biu="resizable-grip" data-variant={handleVariant} aria-hidden="true">
          {handleVariant === 'dots' && (
            <svg viewBox="0 0 8 16" aria-hidden="true">
              <circle cx="2" cy="4" r="1" />
              <circle cx="6" cy="4" r="1" />
              <circle cx="2" cy="8" r="1" />
              <circle cx="6" cy="8" r="1" />
              <circle cx="2" cy="12" r="1" />
              <circle cx="6" cy="12" r="1" />
            </svg>
          )}
        </span>
      )}
    </div>
  );
}

const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
@layer components.biu-base {
[data-biu="resizable-group"]{
  --rsz-line:var(--biu-color-border, rgba(20,20,22,.09));
  --rsz-line-active:rgba(20,20,22,.26);
  --rsz-grip:var(--biu-color-surface, #ffffff);
  --rsz-grip-edge:rgba(20,20,22,.13);
  --rsz-grip-dot:rgba(20,20,22,.42);
  --rsz-focus:var(--biu-color-focus, rgba(0,96,226,.75));
  --rsz-ease:var(--biu-ease-out, cubic-bezier(.22,1,.36,1));
  display:flex;width:100%;height:100%;min-width:0;min-height:0;
}
[data-biu="resizable-group"] *{box-sizing:border-box}
[data-biu="resizable-group"][data-direction="horizontal"]{flex-direction:row}
[data-biu="resizable-group"][data-direction="vertical"]{flex-direction:column}

[data-biu="resizable-group"][data-resizing]{user-select:none;-webkit-user-select:none}
[data-biu="resizable-group"][data-resizing][data-direction="horizontal"]{cursor:col-resize}
[data-biu="resizable-group"][data-resizing][data-direction="vertical"]{cursor:row-resize}
[data-biu="resizable-group"][data-resizing] [data-biu="resizable-panel"]{pointer-events:none}

[data-biu="resizable-panel"]{
  position:relative;min-width:0;min-height:0;overflow:hidden;
}
[data-biu="resizable-group"][data-snap] > [data-biu="resizable-panel"]{
  transition:flex-grow 220ms var(--rsz-ease);
}

[data-biu="resizable-handle"]{
  position:relative;flex:none;z-index:2;outline:none;touch-action:none;
  border:0 solid var(--rsz-line);
  transition:border-color 150ms ease 120ms;
}
[data-biu="resizable-handle"][data-direction="horizontal"]{
  width:0;border-inline-start-width:1px;cursor:col-resize;
}
[data-biu="resizable-handle"][data-direction="vertical"]{
  height:0;border-top-width:1px;cursor:row-resize;
}
[data-biu="resizable-handle"]::after{
  content:"";position:absolute;z-index:1;
}
[data-biu="resizable-handle"][data-direction="horizontal"]::after{
  top:0;bottom:0;inset-inline:-6px;
}
[data-biu="resizable-handle"][data-direction="vertical"]::after{
  left:0;right:0;top:-6px;bottom:-6px;
}
@media(pointer:coarse){
  [data-biu="resizable-handle"][data-direction="horizontal"]::after{inset-inline:-12px}
  [data-biu="resizable-handle"][data-direction="vertical"]::after{top:-12px;bottom:-12px}
}

[data-biu="resizable-handle"]:hover{
  border-color:var(--rsz-line-active);
}
[data-biu="resizable-handle"][data-dragging],
[data-biu="resizable-handle"]:focus-visible:not([data-pointer-focus]){
  border-color:var(--rsz-line-active);
  transition-delay:0ms;
}
[data-biu="resizable-handle"]:focus-visible:not([data-pointer-focus])::before{
  content:"";position:absolute;z-index:2;pointer-events:none;border-radius:999px;
  background:var(--rsz-focus);
}
[data-biu="resizable-handle"][data-direction="horizontal"]:focus-visible:not([data-pointer-focus])::before{
  top:2px;bottom:2px;left:-1px;width:2px;
}
[data-biu="resizable-handle"][data-direction="vertical"]:focus-visible:not([data-pointer-focus])::before{
  left:2px;right:2px;top:-1px;height:2px;
}
[data-biu="resizable-handle"][data-disabled]{
  cursor:default;pointer-events:none;opacity:.5;
}

[data-biu="resizable-grip"]{
  position:absolute;top:50%;left:50%;z-index:3;
  transform:translate(-50%,-50%);
  display:inline-flex;align-items:center;justify-content:center;
  border-radius:999px;
  background:var(--rsz-grip);
  box-shadow:0 0 0 .5px var(--rsz-grip-edge),0 1px 2.5px rgba(20,20,22,.08);
  pointer-events:none;
  transition:transform 160ms var(--rsz-ease),box-shadow 160ms ease,background-color 160ms ease;
}
[data-biu="resizable-handle"][data-direction="horizontal"] [data-biu="resizable-grip"][data-variant="pill"]{
  width:6px;height:24px;
}
[data-biu="resizable-handle"][data-direction="vertical"] [data-biu="resizable-grip"][data-variant="pill"]{
  width:24px;height:6px;
}
[data-biu="resizable-handle"][data-direction="horizontal"] [data-biu="resizable-grip"][data-variant="dots"]{
  width:12px;height:24px;border-radius:5px;
}
[data-biu="resizable-handle"][data-direction="vertical"] [data-biu="resizable-grip"][data-variant="dots"]{
  width:24px;height:12px;border-radius:5px;
}
[data-biu="resizable-grip"][data-variant="dots"] svg{
  width:8px;height:14px;fill:var(--rsz-grip-dot);display:block;
}
[data-biu="resizable-handle"][data-direction="vertical"] [data-biu="resizable-grip"][data-variant="dots"] svg{
  transform:rotate(90deg);
}
@media(pointer:coarse){
  [data-biu="resizable-handle"][data-direction="horizontal"] [data-biu="resizable-grip"][data-variant="pill"]{width:8px;height:32px}
  [data-biu="resizable-handle"][data-direction="vertical"] [data-biu="resizable-grip"][data-variant="pill"]{width:32px;height:8px}
}
[data-biu="resizable-handle"]:hover [data-biu="resizable-grip"],
[data-biu="resizable-handle"][data-dragging] [data-biu="resizable-grip"]{
  transform:translate(-50%,-50%) scale(1.08);
  box-shadow:0 0 0 1px var(--rsz-line-active),0 2px 6px rgba(20,20,22,.12);
}
[data-biu="resizable-handle"]:focus-visible:not([data-pointer-focus]) [data-biu="resizable-grip"]{
  transform:translate(-50%,-50%) scale(1.08);
  box-shadow:0 0 0 2px var(--rsz-focus),0 2px 6px rgba(20,20,22,.12);
}

@media(prefers-reduced-motion:reduce){
  [data-biu="resizable-group"][data-snap] > [data-biu="resizable-panel"],
  [data-biu="resizable-handle"],
  [data-biu="resizable-grip"]{transition:none!important}
}
@media(forced-colors:active){
  [data-biu="resizable-handle"]{border-color:CanvasText}
  [data-biu="resizable-grip"]{border:1px solid CanvasText;background:Canvas}
}
}
`;
