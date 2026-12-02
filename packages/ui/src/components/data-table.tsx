'use client';
import React, { useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Popover as BasePopover } from '@base-ui/react/popover';
import { Pagination, type PaginationLabels } from './pagination';
import { ScrollArea } from './scroll-area';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

const ROW_INTERACTIVE_SELECTOR =
  'button,a[href],input,label,select,textarea,summary,[role="button"],[role="checkbox"],[role="link"],[role="menuitem"],[role="menuitemcheckbox"],[contenteditable="true"]';

export type DataTableSortDirection = 'asc' | 'desc';
export type DataTableSort = { key: string; direction: DataTableSortDirection } | null;

export type DataTableColumn<T> = {
  key: string;
  header: React.ReactNode;
  label?: string;
  /** Extract raw value for default cell rendering, sorting, and search filtering. */
  accessor?: (row: T) => unknown;
  /** Extract searchable text when a custom cell renders extra fields (e.g. email under name). */
  searchValue?: (row: T) => string;
  cell?: (row: T, index: number) => React.ReactNode;
  sortable?: boolean;
  sortFn?: (a: T, b: T) => number;
  hideable?: boolean;
  defaultHidden?: boolean;
  align?: 'left' | 'center' | 'right';
  width?: number | string;
};

export type DataTableFilterOption = {
  value: string;
  label: string;
};

export type DataTableFilter<T> = {
  key: string;
  label: string;
  options: DataTableFilterOption[];
  accessor?: (row: T) => string | string[];
};

export type DataTableLabels = {
  clearSearch: string;
  clearFilter: string;
  resetFilters: string;
  columns: string;
  showAllColumns: string;
  selected: string;
  clearSelection: string;
  selectAllOnPage: string;
  deselectAllOnPage: string;
  selectRow: (id: string) => string;
  toggleColumnsMenu: string;
  filterMenu: (label: string) => string;
  filterOptionsMenu: (label: string) => string;
};

const DEFAULT_LABELS: DataTableLabels = {
  clearSearch: 'Clear search',
  clearFilter: 'Clear filter',
  resetFilters: 'Reset',
  columns: 'Columns',
  showAllColumns: 'Show all',
  selected: 'selected',
  clearSelection: 'Clear',
  selectAllOnPage: 'Select all rows on this page',
  deselectAllOnPage: 'Deselect all rows on this page',
  selectRow: (id) => `Select row ${id}`,
  toggleColumnsMenu: 'Toggle columns',
  filterMenu: (label) => `${label} filter`,
  filterOptionsMenu: (label) => `${label} filter options`,
};

export type DataTableProps<T> = {
  data: T[];
  columns: DataTableColumn<T>[];
  /** Stable unique row ID extractor. Defaults to row.id, or stable object identity when id is omitted. */
  getRowId?: (row: T, index: number) => string;
  searchable?: boolean;
  searchPlaceholder?: string;
  search?: string;
  defaultSearch?: string;
  onSearchChange?: (value: string) => void;
  filters?: DataTableFilter<T>[];
  sort?: DataTableSort;
  defaultSort?: DataTableSort;
  onSortChange?: (sort: DataTableSort) => void;
  selectable?: boolean;
  selectedIds?: string[];
  defaultSelectedIds?: string[];
  onSelectionChange?: (ids: string[]) => void;
  selectionActions?: (selectedRows: T[], clearSelection: () => void) => React.ReactNode;
  columnVisibility?: boolean;
  hiddenColumns?: string[];
  defaultHiddenColumns?: string[];
  onHiddenColumnsChange?: (keys: string[]) => void;
  paginate?: boolean;
  /** Number of rows per page. Updates when the prop changes. */
  pageSize?: number;
  pageSizes?: number[];
  page?: number;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  paginationLabels?: Partial<PaginationLabels>;
  /** Override built-in UI strings for any language or i18n library. */
  labels?: Partial<DataTableLabels>;
  /** BCP 47 locale used for both locale-aware sorting and Pagination number formatting. */
  locale?: string;
  density?: 'compact' | 'default' | 'comfortable';
  /** Pin the table header inside the table scroll container (pair with maxHeight for vertical scrolling). */
  stickyHeader?: boolean;
  maxHeight?: number | string;
  toolbarExtra?: React.ReactNode;
  emptyTitle?: React.ReactNode;
  emptyDescription?: React.ReactNode;
  onRowClick?: (row: T) => void;
  className?: string;
  style?: React.CSSProperties;
  'aria-label'?: string;
};

function sanitizePositiveInt(value: number, fallback: number): number {
  return Number.isFinite(value) && value >= 1 ? Math.floor(value) : fallback;
}

function getColumnRawValue<T>(row: T, col: DataTableColumn<T>): unknown {
  if (col.accessor) return col.accessor(row);
  if (row && typeof row === 'object' && col.key in row) {
    return (row as Record<string, unknown>)[col.key];
  }
  return '';
}

function compareValues(a: unknown, b: unknown, collator: Intl.Collator): number {
  if (a == null && b == null) return 0;
  if (a == null) return -1;
  if (b == null) return 1;
  if (typeof a === 'number' && typeof b === 'number') {
    if (Number.isNaN(a) && Number.isNaN(b)) return 0;
    if (Number.isNaN(a)) return -1;
    if (Number.isNaN(b)) return 1;
    return a - b;
  }
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  return collator.compare(String(a), String(b));
}

function shouldIgnoreRowActivation(target: EventTarget | null, rowEl: HTMLElement): boolean {
  if (!(target instanceof Element)) return false;
  if (!rowEl.contains(target)) return true;
  const control = target.closest(ROW_INTERACTIVE_SELECTOR);
  return control !== rowEl && rowEl.contains(control);
}

function CheckBoxControl({
  checked,
  indeterminate,
  onChange,
  label,
}: {
  checked: boolean;
  indeterminate?: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={indeterminate ? 'mixed' : checked}
      aria-label={label}
      data-biu="dt-checkbox"
      data-checked={checked || undefined}
      data-indeterminate={indeterminate || undefined}
      onClick={(event) => {
        event.stopPropagation();
        onChange();
      }}
    >
      <span data-biu="dt-checkbox-box" aria-hidden="true">
        {indeterminate ? (
          <svg viewBox="0 0 16 16" data-biu="dt-checkbox-indeterminate">
            <path d="M4 8h8" />
          </svg>
        ) : (
          <svg viewBox="0 0 16 16" data-biu="dt-checkbox-check" data-checked={checked || undefined}>
            <path d="m3.5 8 3 3 6-6" />
          </svg>
        )}
      </span>
    </button>
  );
}

function MenuPopover({
  trigger,
  label,
  align = 'end',
  children,
}: {
  trigger: React.ReactElement;
  label: string;
  align?: 'start' | 'end';
  children: React.ReactNode;
}) {
  return (
    <BasePopover.Root>
      <BasePopover.Trigger render={trigger} />
      <BasePopover.Portal>
        <BasePopover.Positioner side="bottom" align={align} sideOffset={6} style={{ zIndex: 50 }}>
          <BasePopover.Popup data-biu="dt-popover" aria-label={label}>
            {children}
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  );
}

function MenuOptionList({
  label,
  items,
  footer,
}: {
  label: string;
  items: { key: string; label: React.ReactNode; checked: boolean; disabled?: boolean; onToggle: () => void }[];
  footer?: React.ReactNode;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const hlRef = useRef<HTMLSpanElement>(null);
  const readyRef = useRef(false);

  const targetRef = useRef<HTMLElement | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
  }, []);

  const moveHighlight = useCallback((el: HTMLElement | null) => {
    const hl = hlRef.current;
    const list = listRef.current;
    if (!hl || !list) return;
    if (!el) {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      targetRef.current = null;
      delete hl.dataset.visible;
      readyRef.current = false;
      delete hl.dataset.ready;
      return;
    }
    if (targetRef.current === el) return;
    targetRef.current = el;
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const currentHl = hlRef.current;
      const currentList = listRef.current;
      if (!currentHl || !currentList || targetRef.current !== el || !el.isConnected) return;
      const listRect = currentList.getBoundingClientRect();
      const itemRect = el.getBoundingClientRect();
      currentHl.style.transform = `translateY(${itemRect.top - listRect.top}px)`;
      currentHl.style.height = `${itemRect.height}px`;
      currentHl.dataset.visible = '';
      if (!readyRef.current) {
        requestAnimationFrame(() => {
          if (hlRef.current && hlRef.current.dataset.visible !== undefined) {
            readyRef.current = true;
            hlRef.current.dataset.ready = '';
          }
        });
      }
    });
  }, []);

  useEffect(() => {
    const first = listRef.current?.querySelector<HTMLButtonElement>('[data-biu="dt-menu-item"]:not(:disabled)');
    if (first) {
      first.focus({ preventScroll: true });
      moveHighlight(first);
    }
  }, [moveHighlight]);

  const onMenuKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    const enabled = [
      ...(listRef.current?.querySelectorAll<HTMLButtonElement>('[data-biu="dt-menu-item"]:not(:disabled)') ?? []),
    ];
    if (!enabled.length) return;
    event.preventDefault();
    const currentIndex = enabled.indexOf(document.activeElement as HTMLButtonElement);
    let nextIndex = 0;
    if (event.key === 'ArrowDown') nextIndex = currentIndex >= 0 ? (currentIndex + 1) % enabled.length : 0;
    else if (event.key === 'ArrowUp') nextIndex = currentIndex >= 0 ? (currentIndex - 1 + enabled.length) % enabled.length : enabled.length - 1;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = enabled.length - 1;
    const target = enabled[nextIndex];
    target.focus();
    moveHighlight(target);
  };

  return (
    <div
      ref={listRef}
      role="menu"
      aria-label={label}
      data-biu="dt-menu-list"
      onKeyDown={onMenuKeyDown}
      onPointerMove={(e) => {
        const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-biu="dt-menu-item"]');
        if (btn && !btn.hasAttribute('disabled')) moveHighlight(btn);
      }}
      onPointerLeave={() => moveHighlight(null)}
    >
      <span ref={hlRef} data-biu="dt-menu-highlight" aria-hidden="true" />
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          role="menuitemcheckbox"
          aria-checked={item.checked}
          disabled={item.disabled}
          data-biu="dt-menu-item"
          data-checked={item.checked || undefined}
          onFocus={(e) => moveHighlight(e.currentTarget)}
          onClick={item.onToggle}
        >
          <span data-biu="dt-menu-box" aria-hidden="true">
            <svg viewBox="0 0 16 16" data-biu="dt-menu-check" data-checked={item.checked || undefined}>
              <path d="m3.5 8 3 3 6-6" />
            </svg>
          </span>
          <span data-biu="dt-menu-label">{item.label}</span>
        </button>
      ))}
      {footer}
    </div>
  );
}

export function DataTable<T>({
  data,
  columns,
  getRowId,
  searchable = false,
  searchPlaceholder = 'Search…',
  search: controlledSearch,
  defaultSearch = '',
  onSearchChange,
  filters,
  sort: controlledSort,
  defaultSort = null,
  onSortChange,
  selectable = false,
  selectedIds: controlledSelected,
  defaultSelectedIds = [],
  onSelectionChange,
  selectionActions,
  columnVisibility = false,
  hiddenColumns: controlledHidden,
  defaultHiddenColumns,
  onHiddenColumnsChange,
  paginate = true,
  pageSize: initialPageSize = 5,
  pageSizes = [5, 10, 25],
  page: controlledPage,
  onPageChange,
  onPageSizeChange,
  paginationLabels,
  labels,
  locale,
  density = 'default',
  stickyHeader = false,
  maxHeight,
  toolbarExtra,
  emptyTitle = 'No results found',
  emptyDescription = 'Try adjusting your search or filter criteria.',
  onRowClick,
  className,
  style,
  'aria-label': ariaLabel = 'Data table',
}: DataTableProps<T>) {
  const t = useMemo<DataTableLabels>(() => ({ ...DEFAULT_LABELS, ...labels }), [labels]);
  const rowIdentityMapRef = useRef<WeakMap<object, string>>(new WeakMap());
  const rowIdentitySeqRef = useRef(0);

  const resolveRawRowId = useCallback(
    (row: T, index: number): string => {
      if (getRowId) return String(getRowId(row, index));
      if (row && typeof row === 'object') {
        if ('id' in row && (row as { id?: unknown }).id != null) {
          return String((row as { id: unknown }).id);
        }
        const existing = rowIdentityMapRef.current.get(row);
        if (existing) return existing;
        const created = `__biu_obj_${++rowIdentitySeqRef.current}`;
        rowIdentityMapRef.current.set(row, created);
        return created;
      }
      return `__biu_idx_${index}`;
    },
    [getRowId],
  );

  const [innerSearch, setInnerSearch] = useState(defaultSearch);
  const searchQuery = controlledSearch !== undefined ? controlledSearch : innerSearch;
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const deferredQuery = useDeferredValue(normalizedQuery);

  const [activeFilters, setActiveFilters] = useState<Record<string, string[]>>({});

  const [innerSort, setInnerSort] = useState<DataTableSort>(defaultSort);
  const sort = controlledSort !== undefined ? controlledSort : innerSort;
  const sortKey = sort?.key;
  const sortDirection = sort?.direction;
  const setSort = (next: DataTableSort) => {
    if (controlledSort === undefined) setInnerSort(next);
    onSortChange?.(next);
  };

  const [innerHidden, setInnerHidden] = useState<string[]>(() =>
    defaultHiddenColumns ?? columns.filter((c) => c.defaultHidden && c.hideable !== false).map((c) => c.key),
  );
  const [seenColumnKeys, setSeenColumnKeys] = useState<Set<string>>(() => new Set(columns.map((c) => c.key)));
  const unseenColumns = columns.filter((c) => !seenColumnKeys.has(c.key));
  if (unseenColumns.length > 0) {
    const nextSeen = new Set(seenColumnKeys);
    const newlyHidden: string[] = [];
    for (const c of unseenColumns) {
      nextSeen.add(c.key);
      if (
        controlledHidden === undefined &&
        c.hideable !== false &&
        (defaultHiddenColumns ? defaultHiddenColumns.includes(c.key) : Boolean(c.defaultHidden))
      ) {
        newlyHidden.push(c.key);
      }
    }
    setSeenColumnKeys(nextSeen);
    if (newlyHidden.length > 0) {
      setInnerHidden((prev) => [...new Set([...prev, ...newlyHidden])]);
    }
  }
  const rawHiddenKeys = controlledHidden !== undefined ? controlledHidden : innerHidden;
  const setHiddenKeys = (next: string[]) => {
    if (controlledHidden === undefined) setInnerHidden(next);
    onHiddenColumnsChange?.(next);
  };

  // Normalize hidden columns: ignore unknown/duplicate keys, respect hideable: false, and never hide all columns.
  const effectiveHiddenKeys = useMemo(() => {
    const hideableKeySet = new Set(columns.filter((c) => c.hideable !== false).map((c) => c.key));
    const uniqueValid = [...new Set(rawHiddenKeys.filter((k) => hideableKeySet.has(k)))];
    if (columns.length > 0 && uniqueValid.length >= columns.length) {
      return uniqueValid.filter((k) => k !== columns[0].key);
    }
    return uniqueValid;
  }, [columns, rawHiddenKeys]);

  const effectiveHiddenSet = useMemo(() => new Set(effectiveHiddenKeys), [effectiveHiddenKeys]);

  const visibleColumns = useMemo(
    () => columns.filter((col) => !effectiveHiddenSet.has(col.key)),
    [columns, effectiveHiddenSet],
  );

  const [innerSelected, setInnerSelected] = useState<string[]>(defaultSelectedIds);
  const rawSelectedIds = controlledSelected !== undefined ? controlledSelected : innerSelected;
  const setSelectedIds = useCallback(
    (next: string[]) => {
      if (controlledSelected === undefined) setInnerSelected(next);
      onSelectionChange?.(next);
    },
    [controlledSelected, onSelectionChange],
  );

  const [innerPage, setInnerPage] = useState(1);
  const [innerPageSize, setInnerPageSize] = useState(() => sanitizePositiveInt(initialPageSize, 5));

  useEffect(() => {
    setInnerPageSize(sanitizePositiveInt(initialPageSize, 5));
  }, [initialPageSize]);

  const currentPageSize = sanitizePositiveInt(innerPageSize, 5);
  const safePageSizes = useMemo(() => {
    const valid = [...new Set(pageSizes.filter((n) => Number.isFinite(n) && n >= 1).map(Math.floor))];
    return valid.length ? valid : [currentPageSize];
  }, [pageSizes, currentPageSize]);

  const setPage = useCallback(
    (next: number) => {
      const clean = sanitizePositiveInt(next, 1);
      if (controlledPage === undefined) setInnerPage(clean);
      onPageChange?.(clean);
    },
    [controlledPage, onPageChange],
  );

  const setSearchQuery = (next: string) => {
    if (controlledSearch === undefined) setInnerSearch(next);
    onSearchChange?.(next);
    setPage(1);
  };

  // Prune active filter selections against currently available options.
  const effectiveFilters = useMemo(() => {
    const selectedCount = Object.keys(activeFilters).length;
    if (!selectedCount) return activeFilters;
    const pruned: Record<string, string[]> = {};
    let removedOption = false;
    for (const f of filters ?? []) {
      const picked = activeFilters[f.key];
      if (!picked?.length) continue;
      const validValues = new Set(f.options.map((o) => o.value));
      const kept = picked.filter((v) => validValues.has(v));
      if (kept.length) pruned[f.key] = kept;
      if (kept.length !== picked.length) removedOption = true;
    }
    return removedOption || Object.keys(pruned).length !== selectedCount ? pruned : activeFilters;
  }, [filters, activeFilters]);
  if (effectiveFilters !== activeFilters) setActiveFilters(effectiveFilters);

  const toggleFilterOption = (filterKey: string, value: string) => {
    setActiveFilters((prev) => {
      const current = prev[filterKey] ?? [];
      const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
      const copy = { ...prev };
      if (next.length) copy[filterKey] = next;
      else delete copy[filterKey];
      return copy;
    });
    setPage(1);
  };

  const indexedRows = useMemo(() => {
    const seen = new Map<string, number>();
    const baseIds = data.map(resolveRawRowId);
    const reservedIds = new Set(baseIds);
    return data.map((row, index) => {
      const baseId = baseIds[index];
      let count = seen.get(baseId) ?? 0;
      let id = baseId;
      if (count > 0) {
        do {
          id = `${baseId}__dup_${count++}`;
        } while (reservedIds.has(id));
      }
      seen.set(baseId, Math.max(1, count));
      return { row, id, index };
    });
  }, [data, resolveRawRowId]);

  const validRowIdSet = useMemo(() => new Set(indexedRows.map((r) => r.id)), [indexedRows]);
  const effectiveSelectedIds = useMemo(
    () => [...new Set(rawSelectedIds.filter((id) => validRowIdSet.has(id)))],
    [rawSelectedIds, validRowIdSet],
  );

  // Keep uncontrolled internal selection pruned when selected rows are removed from data.
  useEffect(() => {
    if (controlledSelected === undefined && innerSelected.length !== effectiveSelectedIds.length) {
      setInnerSelected(effectiveSelectedIds);
    }
  }, [controlledSelected, innerSelected.length, effectiveSelectedIds]);

  // Keep facet selection and ordering independent of the text search.
  const facetedRows = useMemo(() => {
    if (!filters?.length || !Object.keys(effectiveFilters).length) return indexedRows;
    return indexedRows.filter(({ row }) => {
      for (const f of filters) {
        const picked = effectiveFilters[f.key];
        if (!picked?.length) continue;
        const raw = f.accessor
          ? f.accessor(row)
          : row && typeof row === 'object' && f.key in row
            ? (row as Record<string, unknown>)[f.key]
            : '';
        const values = Array.isArray(raw) ? raw.map(String) : [String(raw ?? '')];
        if (!picked.some((p) => values.includes(p))) return false;
      }
      return true;
    });
  }, [indexedRows, filters, effectiveFilters]);

  const collator = useMemo(
    () => new Intl.Collator(locale, { numeric: true, sensitivity: 'base' }),
    [locale],
  );

  const sortedRows = useMemo(() => {
    const col = columns.find((c) => c.key === sortKey);
    if (!col) return facetedRows;
    const factor = sortDirection === 'asc' ? 1 : -1;
    if (col.sortFn) {
      const sortFn = col.sortFn;
      return [...facetedRows].sort((a, b) => {
        const diff = sortFn(a.row, b.row);
        return diff !== 0 ? diff * factor : a.index - b.index;
      });
    }
    const keyed = facetedRows.map((entry) => ({
      entry,
      value: getColumnRawValue(entry.row, col),
    }));
    keyed.sort((a, b) => {
      const diff = compareValues(a.value, b.value, collator);
      return diff !== 0 ? diff * factor : a.entry.index - b.entry.index;
    });
    return keyed.map((k) => k.entry);
  }, [facetedRows, sortKey, sortDirection, columns, collator]);

  const filterRows = useMemo(() => {
    let previousQuery = '';
    let previousRows = sortedRows;
    return (query: string) => {
      if (query === previousQuery) return previousRows;
      // Extending a query can only remove matches from this ordered set.
      const candidates = query.startsWith(previousQuery) ? previousRows : sortedRows;
      const matchingRows = query ? candidates.filter(({ row }) => columns.some((col) => {
        const value = col.searchValue ? col.searchValue(row) : getColumnRawValue(row, col);
        return value != null && String(value).toLowerCase().includes(query);
      })) : sortedRows;
      previousQuery = query;
      previousRows = matchingRows;
      return matchingRows;
    };
  }, [sortedRows, columns]);
  const filteredRows = useMemo(() => filterRows(deferredQuery), [filterRows, deferredQuery]);

  const pageCount = paginate ? Math.max(1, Math.ceil(filteredRows.length / currentPageSize)) : 1;
  const rawPage = controlledPage !== undefined ? controlledPage : innerPage;
  const page = Number.isFinite(rawPage) ? Math.min(Math.max(1, Math.floor(rawPage)), pageCount) : 1;

  // Clamp uncontrolled page state when data shrinks so it doesn't jump back to an old page later.
  useEffect(() => {
    if (controlledPage === undefined && innerPage > pageCount) {
      setInnerPage(pageCount);
    }
  }, [controlledPage, innerPage, pageCount]);

  const displayRows = useMemo(() => {
    if (!paginate) return filteredRows;
    const start = (page - 1) * currentPageSize;
    return filteredRows.slice(start, start + currentPageSize);
  }, [paginate, filteredRows, page, currentPageSize]);

  const selectedSet = useMemo(() => new Set(effectiveSelectedIds), [effectiveSelectedIds]);
  const displayIds = useMemo(() => displayRows.map((r) => r.id), [displayRows]);
  const selectedOnPage = displayIds.filter((id) => selectedSet.has(id)).length;
  const allPageSelected = displayIds.length > 0 && selectedOnPage === displayIds.length;
  const somePageSelected = selectedOnPage > 0 && !allPageSelected;

  const toggleAllOnPage = () => {
    if (allPageSelected) {
      const pageSet = new Set(displayIds);
      setSelectedIds(effectiveSelectedIds.filter((id) => !pageSet.has(id)));
    } else {
      const merged = new Set(effectiveSelectedIds);
      for (const id of displayIds) merged.add(id);
      setSelectedIds([...merged]);
    }
  };

  const toggleRow = (id: string) => {
    if (selectedSet.has(id)) {
      setSelectedIds(effectiveSelectedIds.filter((x) => x !== id));
    } else {
      setSelectedIds([...effectiveSelectedIds, id]);
    }
  };

  const selectedRowObjects = useMemo(
    () => indexedRows.filter((r) => selectedSet.has(r.id)).map((r) => r.row),
    [indexedRows, selectedSet],
  );

  const toggleSort = (col: DataTableColumn<T>) => {
    if (!col.sortable) return;
    if (!sort || sort.key !== col.key) {
      setSort({ key: col.key, direction: 'asc' });
    } else if (sort.direction === 'asc') {
      setSort({ key: col.key, direction: 'desc' });
    } else {
      setSort(null);
    }
  };

  // Sliding row hover highlight
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const rowHlRef = useRef<HTMLSpanElement>(null);
  const rowHlReadyRef = useRef(false);
  const rowHlTargetRef = useRef<HTMLTableRowElement | null>(null);
  const rowHlRafRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (rowHlRafRef.current !== null) cancelAnimationFrame(rowHlRafRef.current);
  }, []);

  const moveRowHighlight = useCallback((tr: HTMLTableRowElement | null) => {
    const hl = rowHlRef.current;
    const wrap = scrollWrapRef.current;
    if (!hl || !wrap) return;
    if (!tr) {
      if (rowHlRafRef.current !== null) {
        cancelAnimationFrame(rowHlRafRef.current);
        rowHlRafRef.current = null;
      }
      rowHlTargetRef.current = null;
      delete hl.dataset.visible;
      rowHlReadyRef.current = false;
      delete hl.dataset.ready;
      hl.style.transform = 'translateY(0)';
      hl.style.height = '0px';
      hl.style.width = '0px';
      return;
    }
    if (rowHlTargetRef.current === tr) return;
    rowHlTargetRef.current = tr;
    if (rowHlRafRef.current !== null) cancelAnimationFrame(rowHlRafRef.current);
    rowHlRafRef.current = requestAnimationFrame(() => {
      rowHlRafRef.current = null;
      const currentHl = rowHlRef.current;
      const currentWrap = scrollWrapRef.current;
      if (!currentHl || !currentWrap || rowHlTargetRef.current !== tr || !tr.isConnected) return;
      const wrapRect = currentWrap.getBoundingClientRect();
      const trRect = tr.getBoundingClientRect();
      const top = trRect.top - wrapRect.top + currentWrap.scrollTop;
      currentHl.style.transform = `translateY(${top}px)`;
      currentHl.style.height = `${trRect.height}px`;
      currentHl.style.width = currentWrap.scrollWidth > currentWrap.clientWidth ? `${currentWrap.scrollWidth}px` : '100%';
      currentHl.dataset.visible = '';
      if (!rowHlReadyRef.current) {
        requestAnimationFrame(() => {
          if (rowHlRef.current && rowHlRef.current.dataset.visible !== undefined) {
            rowHlReadyRef.current = true;
            rowHlRef.current.dataset.ready = '';
          }
        });
      }
    });
  }, []);

  useIsomorphicLayoutEffect(() => {
    moveRowHighlight(null);
  }, [page, sortKey, sortDirection, deferredQuery, effectiveHiddenKeys, moveRowHighlight]);

  const activeFilterCount = Object.values(effectiveFilters).reduce((sum, arr) => sum + arr.length, 0);
  const showToolbar = searchable || (filters && filters.length > 0) || columnVisibility || !!toolbarExtra;
  const hideableColumns = columns.filter((c) => c.hideable !== false);
  const hasExplicitWidths = visibleColumns.some((c) => c.width !== undefined);

  return (
    <>
      <style href="biu-data-table-v1" precedence="default">
        {css}
      </style>
      <div
        data-biu="data-table"
        data-density={density}
        className={className}
        style={style}
      >
        {showToolbar && (
          <div data-biu="dt-toolbar">
            <div data-biu="dt-toolbar-left">
              {searchable && (
                <div data-biu="dt-search">
                  <svg data-biu="dt-search-icon" viewBox="0 0 16 16" aria-hidden="true">
                    <circle cx="7" cy="7" r="4.5" />
                    <path d="m10.5 10.5 3 3" />
                  </svg>
                  <input
                    type="search"
                    data-biu="dt-search-input"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={searchPlaceholder}
                    aria-label={searchPlaceholder}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      data-biu="dt-search-clear"
                      aria-label={t.clearSearch}
                      onClick={() => setSearchQuery('')}
                    >
                      ×
                    </button>
                  )}
                </div>
              )}
              {filters?.map((filter) => {
                const picked = effectiveFilters[filter.key] ?? [];
                return (
                  <MenuPopover
                    key={filter.key}
                    label={t.filterMenu(filter.label)}
                    align="start"
                    trigger={
                      <button
                        type="button"
                        data-biu="dt-tool-btn"
                        data-active={picked.length > 0 || undefined}
                      >
                        <svg viewBox="0 0 16 16" aria-hidden="true">
                          <path d="M2.5 4h11M4.5 8h7M6.5 12h3" />
                        </svg>
                        <span>{filter.label}</span>
                        {picked.length > 0 && <span data-biu="dt-pill-count">{picked.length}</span>}
                      </button>
                    }
                  >
                    <MenuOptionList
                      label={t.filterOptionsMenu(filter.label)}
                      items={filter.options.map((opt) => ({
                        key: opt.value,
                        label: opt.label,
                        checked: picked.includes(opt.value),
                        onToggle: () => toggleFilterOption(filter.key, opt.value),
                      }))}
                      footer={
                        picked.length > 0 ? (
                          <div data-biu="dt-menu-footer">
                            <button
                              type="button"
                              data-biu="dt-menu-reset"
                              onClick={() =>
                                setActiveFilters((prev) => {
                                  const next = { ...prev };
                                  delete next[filter.key];
                                  return next;
                                })
                              }
                            >
                              {t.clearFilter}
                            </button>
                          </div>
                        ) : undefined
                      }
                    />
                  </MenuPopover>
                );
              })}
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  data-biu="dt-reset-btn"
                  onClick={() => {
                    setActiveFilters({});
                    setSearchQuery('');
                  }}
                >
                  {t.resetFilters}
                </button>
              )}
            </div>
            <div data-biu="dt-toolbar-right">
              {toolbarExtra}
              {columnVisibility && hideableColumns.length > 0 && (
                <MenuPopover
                  label={t.columns}
                  align="end"
                  trigger={
                    <button
                      type="button"
                      data-biu="dt-tool-btn"
                      data-active={effectiveHiddenKeys.length > 0 || undefined}
                    >
                      <svg viewBox="0 0 16 16" aria-hidden="true">
                        <rect x="2" y="3" width="12" height="10" rx="2" />
                        <path d="M6 3v10M10 3v10" />
                      </svg>
                      <span>{t.columns}</span>
                      {effectiveHiddenKeys.length > 0 && (
                        <span data-biu="dt-pill-count">
                          {columns.length - effectiveHiddenKeys.length}/{columns.length}
                        </span>
                      )}
                    </button>
                  }
                >
                  <MenuOptionList
                    label={t.toggleColumnsMenu}
                    items={hideableColumns.map((col) => {
                      const isVisible = !effectiveHiddenSet.has(col.key);
                      const isLastVisible = isVisible && visibleColumns.length <= 1;
                      return {
                        key: col.key,
                        label: col.label ?? col.header,
                        checked: isVisible,
                        disabled: isLastVisible,
                        onToggle: () => {
                          if (isVisible) {
                            if (visibleColumns.length <= 1) return;
                            setHiddenKeys([...effectiveHiddenKeys, col.key]);
                          } else {
                            setHiddenKeys(effectiveHiddenKeys.filter((k) => k !== col.key));
                          }
                        },
                      };
                    })}
                    footer={
                      effectiveHiddenKeys.length > 0 ? (
                        <div data-biu="dt-menu-footer">
                          <button
                            type="button"
                            data-biu="dt-menu-reset"
                            onClick={() => setHiddenKeys([])}
                          >
                            {t.showAllColumns}
                          </button>
                        </div>
                      ) : undefined
                    }
                  />
                </MenuPopover>
              )}
            </div>
          </div>
        )}

        {selectable && (
          <div
            data-biu="dt-selection-rail"
            data-open={effectiveSelectedIds.length > 0 || undefined}
            aria-hidden={effectiveSelectedIds.length === 0}
            inert={effectiveSelectedIds.length === 0}
          >
            <div data-biu="dt-selection-inner">
              <div data-biu="dt-selection-bar" role="status" aria-live="polite">
                <span data-biu="dt-selection-count">
                  <strong>{effectiveSelectedIds.length}</strong> {t.selected}
                </span>
                <div data-biu="dt-selection-actions">
                  {selectionActions?.(selectedRowObjects, () => setSelectedIds([]))}
                  <button
                    type="button"
                    data-biu="dt-selection-clear"
                    onClick={() => setSelectedIds([])}
                  >
                    {t.clearSelection}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        <ScrollArea
          orientation={maxHeight !== undefined ? 'both' : 'horizontal'}
          maxHeight={maxHeight}
          type="hover"
        >
          <div
            ref={scrollWrapRef}
            data-biu="dt-scroll"
            data-sticky={stickyHeader || undefined}
            data-scrollable={maxHeight !== undefined || undefined}
            onPointerLeave={() => moveRowHighlight(null)}
          >
          <span ref={rowHlRef} data-biu="dt-row-highlight" aria-hidden="true" />
          <table
            data-biu="dt-table"
            data-fixed-layout={hasExplicitWidths || undefined}
            aria-label={ariaLabel}
            aria-busy={deferredQuery !== normalizedQuery || undefined}
          >
            <thead>
              <tr>
                {selectable && (
                  <th data-biu="dt-th" data-select-col="" scope="col">
                    <CheckBoxControl
                      checked={allPageSelected}
                      indeterminate={somePageSelected}
                      onChange={toggleAllOnPage}
                      label={allPageSelected ? t.deselectAllOnPage : t.selectAllOnPage}
                    />
                  </th>
                )}
                {visibleColumns.map((col) => {
                  const isSorted = sort?.key === col.key;
                  const dir = isSorted ? sort.direction : undefined;
                  return (
                    <th
                      key={col.key}
                      scope="col"
                      data-biu="dt-th"
                      data-align={col.align}
                      aria-sort={isSorted ? (dir === 'asc' ? 'ascending' : 'descending') : undefined}
                      style={col.width !== undefined ? { width: col.width } : undefined}
                    >
                      {col.sortable ? (
                        <button
                          type="button"
                          data-biu="dt-sort-btn"
                          data-sorted={dir}
                          onClick={() => toggleSort(col)}
                        >
                          <span>{col.header}</span>
                          <svg data-biu="dt-sort-icon" viewBox="0 0 16 16" aria-hidden="true">
                            <path data-up="" d="m5.5 6.5 2.5-2.5 2.5 2.5" />
                            <path data-down="" d="m5.5 9.5 2.5 2.5 2.5-2.5" />
                          </svg>
                        </button>
                      ) : (
                        col.header
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {displayRows.length === 0 ? (
                <tr data-biu="dt-empty-row">
                  <td colSpan={visibleColumns.length + (selectable ? 1 : 0)} data-biu="dt-empty">
                    <strong>{emptyTitle}</strong>
                    {emptyDescription && <span>{emptyDescription}</span>}
                  </td>
                </tr>
              ) : (
                displayRows.map(({ row, id, index }) => {
                  const isSelected = selectable && selectedSet.has(id);
                  return (
                    <tr
                      key={id}
                      data-biu="dt-row"
                      data-selected={isSelected || undefined}
                      data-clickable={onRowClick ? '' : undefined}
                      tabIndex={onRowClick ? 0 : undefined}
                      onPointerEnter={(e) => moveRowHighlight(e.currentTarget)}
                      onClick={
                        onRowClick
                          ? (e) => {
                              if (!shouldIgnoreRowActivation(e.target, e.currentTarget)) onRowClick(row);
                            }
                          : undefined
                      }
                      onKeyDown={
                        onRowClick
                          ? (e) => {
                              if (shouldIgnoreRowActivation(e.target, e.currentTarget)) return;
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                onRowClick(row);
                              }
                            }
                          : undefined
                      }
                    >
                      {selectable && (
                        <td data-biu="dt-td" data-select-col="">
                          <CheckBoxControl
                            checked={isSelected}
                            onChange={() => toggleRow(id)}
                            label={t.selectRow(id)}
                          />
                        </td>
                      )}
                      {visibleColumns.map((col) => (
                        <td
                          key={col.key}
                          data-biu="dt-td"
                          data-align={col.align}
                        >
                          {col.cell ? col.cell(row, index) : String(getColumnRawValue(row, col) ?? '')}
                        </td>
                      ))}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
          </div>
        </ScrollArea>

        {paginate && (
          <div data-biu="dt-footer">
            <Pagination
              page={page}
              onPageChange={setPage}
              total={filteredRows.length}
              pageSize={currentPageSize}
              pageSizes={safePageSizes}
              onPageSizeChange={(size) => {
                const clean = sanitizePositiveInt(size, currentPageSize);
                setInnerPageSize(clean);
                onPageSizeChange?.(clean);
              }}
              locale={locale}
              labels={paginationLabels}
            />
          </div>
        )}
      </div>
    </>
  );
}

const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
@layer components.biu-base {
[data-biu="data-table"]{
  --dt-bg:var(--biu-color-surface, #fff);
  --dt-surface-subtle:rgba(20,20,22,.022);
  --dt-border:rgba(20,20,22,.08);
  --dt-ring:0 0 0 .5px rgba(20,20,22,.1),0 1px 2px rgba(20,20,22,.04);
  --dt-fg:var(--biu-color-text, #141416);
  --dt-muted:var(--biu-color-supporting, rgba(20,20,22,.56));
  --dt-hover:var(--biu-color-hover, rgba(20,20,22,.042));
  --dt-selected:rgba(20,20,22,.038);
  --dt-accent:var(--biu-color-primary, #141416);
  --dt-on-accent:var(--biu-color-on-primary, #fcfcfc);
  --dt-focus:var(--biu-color-focus, rgba(0,96,226,.7));
  --dt-pad-y:10px;
  --dt-pad-x:12px;
  width:100%;
  background:var(--dt-bg);
  color:var(--dt-fg);
  border-radius:var(--biu-radius-panel, 12px);
  box-shadow:var(--dt-ring);
  font:400 13px/20px var(--biu-font-sans, Inter,InterVariable,ui-sans-serif,system-ui,sans-serif);
  font-variant-numeric:tabular-nums;
  overflow:hidden;
}
[data-biu="data-table"] *{box-sizing:border-box}
[data-biu="data-table"][data-density="compact"]{--dt-pad-y:7px;--dt-pad-x:10px}
[data-biu="data-table"][data-density="comfortable"]{--dt-pad-y:13px;--dt-pad-x:14px}

[data-biu="dt-toolbar"]{
  display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;
  padding:10px 12px;border-bottom:1px solid var(--dt-border);
}
[data-biu="dt-toolbar-left"],[data-biu="dt-toolbar-right"]{
  display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0;max-width:100%;
}

[data-biu="dt-search"]{
  position:relative;display:inline-flex;align-items:center;
  min-width:0;width:100%;max-width:260px;flex:1 1 160px;
}
[data-biu="dt-search-icon"]{
  position:absolute;left:9px;width:14px;height:14px;pointer-events:none;
  fill:none;stroke:var(--dt-muted);stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round;
}
[data-biu="dt-search-input"]{
  width:100%;min-width:0;height:30px;padding:0 26px 0 28px;border:0;
  border-radius:var(--biu-radius-control, 8px);
  background:var(--dt-surface-subtle);color:var(--dt-fg);
  box-shadow:inset 0 0 0 .5px rgba(20,20,22,.12);
  font:inherit;font-size:12.5px;outline:none;
  transition:box-shadow 160ms ease,background-color 160ms ease;
}
[data-biu="dt-search-input"]::placeholder{color:var(--dt-muted)}
[data-biu="dt-search-input"]:focus{
  background:var(--dt-bg);
  box-shadow:inset 0 0 0 1px rgba(20,20,22,.22),0 0 0 3px rgba(0,96,226,.14);
}
[data-biu="dt-search-input"]::-webkit-search-cancel-button{display:none}
[data-biu="dt-search-clear"]{
  position:absolute;right:5px;width:18px;height:18px;border:0;border-radius:5px;
  display:grid;place-items:center;background:transparent;color:var(--dt-muted);
  cursor:pointer;font-size:14px;line-height:1;padding:0;
}
[data-biu="dt-search-clear"]:hover{background:var(--dt-hover);color:var(--dt-fg)}

[data-biu="dt-tool-btn"]{
  display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 10px;
  border:0;border-radius:var(--biu-radius-control, 8px);
  background:var(--dt-bg);color:var(--dt-fg);
  box-shadow:0 0 0 .5px rgba(20,20,22,.12),0 1px 1.5px rgba(20,20,22,.04);
  font:500 12.5px/1 var(--biu-font-sans, Inter,system-ui,sans-serif);
  cursor:pointer;white-space:nowrap;
  transition:background-color 150ms ease,box-shadow 150ms ease;
}
[data-biu="dt-tool-btn"]:hover{background:var(--dt-hover)}
[data-biu="dt-tool-btn"]:focus-visible{outline:2px solid var(--dt-focus);outline-offset:1px}
[data-biu="dt-tool-btn"] svg{width:14px;height:14px;flex:none;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round;opacity:.72}
[data-biu="dt-tool-btn"][data-active]{box-shadow:0 0 0 1px rgba(20,20,22,.24),0 1px 2px rgba(20,20,22,.05)}

[data-biu="dt-pill-count"]{
  display:inline-flex;align-items:center;justify-content:center;
  min-width:16px;height:16px;padding:0 5px;border-radius:999px;
  background:rgba(20,20,22,.08);color:var(--dt-fg);font-size:10.5px;font-weight:600;line-height:1;
}
[data-biu="dt-reset-btn"]{
  height:30px;padding:0 8px;border:0;border-radius:var(--biu-radius-control, 8px);
  background:transparent;color:var(--dt-muted);font:500 12px/1 var(--biu-font-sans, Inter,system-ui,sans-serif);
  cursor:pointer;
}
[data-biu="dt-reset-btn"]:hover{background:var(--dt-hover);color:var(--dt-fg)}

[data-biu="dt-selection-rail"]{
  display:grid;grid-template-rows:0fr;
  transition:grid-template-rows 200ms cubic-bezier(.22,1,.36,1);
}
[data-biu="dt-selection-rail"][data-open]{grid-template-rows:1fr}
[data-biu="dt-selection-inner"]{min-height:0;overflow:hidden}
[data-biu="dt-selection-bar"]{
  display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;
  padding:7px 12px;border-bottom:1px solid var(--dt-border);
  background:var(--dt-surface-subtle);font-size:12.5px;
}
[data-biu="dt-selection-count"]{color:var(--dt-muted)}
[data-biu="dt-selection-count"] strong{color:var(--dt-fg);font-weight:600}
[data-biu="dt-selection-actions"]{display:flex;align-items:center;gap:6px}
[data-biu="dt-selection-clear"]{
  height:26px;padding:0 8px;border:0;border-radius:6px;background:transparent;
  color:var(--dt-muted);font:500 12px/1 var(--biu-font-sans, Inter,system-ui,sans-serif);cursor:pointer;
}
[data-biu="dt-selection-clear"]:hover{background:var(--dt-hover);color:var(--dt-fg)}

[data-biu="dt-scroll"]{position:relative;min-width:100%}
[data-biu="dt-row-highlight"]{
  position:absolute;top:0;left:0;right:0;z-index:0;
  background:var(--dt-hover);pointer-events:none;opacity:0;
}
[data-biu="dt-row-highlight"][data-visible]{opacity:1}
[data-biu="dt-row-highlight"][data-ready]{
  transition:transform var(--biu-duration-base, 200ms) var(--biu-ease-out, cubic-bezier(.22,1,.36,1)),
             height var(--biu-duration-base, 200ms) var(--biu-ease-out, cubic-bezier(.22,1,.36,1)),
             opacity 120ms ease;
}

[data-biu="dt-table"]{
  position:relative;z-index:1;width:100%;border-collapse:collapse;border-spacing:0;text-align:left;
}
[data-biu="dt-table"][data-fixed-layout]{table-layout:fixed;min-width:560px}
[data-biu="dt-th"]{
  padding:8px var(--dt-pad-x);font-size:11.5px;font-weight:550;line-height:16px;
  letter-spacing:.01em;color:var(--dt-muted);
  border-bottom:1px solid var(--dt-border);background:var(--dt-surface-subtle);
  white-space:nowrap;user-select:none;
}
[data-biu="dt-scroll"][data-sticky] [data-biu="dt-th"]{
  position:sticky;top:0;z-index:2;
  background:var(--dt-bg);
  box-shadow:inset 0 -1px 0 var(--dt-border);
  border-bottom:0;
}
[data-biu="dt-th"][data-align="right"],[data-biu="dt-td"][data-align="right"]{text-align:right}
[data-biu="dt-th"][data-align="center"],[data-biu="dt-td"][data-align="center"]{text-align:center}
[data-biu="dt-th"][data-select-col],[data-biu="dt-td"][data-select-col]{width:40px;padding-right:4px}

[data-biu="dt-sort-btn"]{
  display:inline-flex;align-items:center;gap:4px;padding:2px 4px;margin:-2px -4px;
  border:0;border-radius:5px;background:transparent;color:inherit;font:inherit;
  cursor:pointer;transition:color 150ms ease,background-color 150ms ease;
}
[data-biu="dt-sort-btn"]:hover{color:var(--dt-fg);background:var(--dt-hover)}
[data-biu="dt-sort-btn"]:focus-visible{outline:2px solid var(--dt-focus);outline-offset:1px}
[data-biu="dt-sort-btn"][data-sorted]{color:var(--dt-fg)}
[data-biu="dt-sort-icon"]{
  width:13px;height:13px;flex:none;fill:none;stroke:currentColor;stroke-width:1.5;
  stroke-linecap:round;stroke-linejoin:round;
}
[data-biu="dt-sort-icon"] path{opacity:.3;transition:opacity 200ms cubic-bezier(.4,0,.2,1),transform 260ms cubic-bezier(.4,0,.2,1)}
[data-biu="dt-sort-btn"][data-sorted="asc"] [data-biu="dt-sort-icon"] path[data-up]{opacity:1}
[data-biu="dt-sort-btn"][data-sorted="desc"] [data-biu="dt-sort-icon"] path[data-down]{opacity:1}

[data-biu="dt-row"]{
  position:relative;
  transition:background-color 160ms ease;
}
[data-biu="dt-row"][data-clickable]{cursor:pointer}
[data-biu="dt-row"][data-clickable]:focus-visible{outline:2px solid var(--dt-focus);outline-offset:-2px}
[data-biu="dt-row"][data-selected]{background:var(--dt-selected)}
[data-biu="dt-row"][data-selected] [data-biu="dt-td"]:first-child{
  box-shadow:inset 2px 0 0 var(--dt-accent);
}
[data-biu="dt-td"]{
  padding:var(--dt-pad-y) var(--dt-pad-x);
  border-bottom:1px solid var(--dt-border);
  vertical-align:middle;color:var(--dt-fg);
}
[data-biu="dt-row"]:last-child [data-biu="dt-td"]{border-bottom:0}

[data-biu="dt-empty"]{
  padding:36px 16px;text-align:center;color:var(--dt-muted);
}
[data-biu="dt-empty"] strong{display:block;font-size:13px;font-weight:550;color:var(--dt-fg);margin-bottom:3px}
[data-biu="dt-empty"] span{font-size:12px}

[data-biu="dt-checkbox"]{
  display:inline-grid;place-items:center;width:24px;height:24px;margin:-4px;padding:0;
  border:0;border-radius:6px;background:transparent;cursor:pointer;vertical-align:middle;
}
[data-biu="dt-checkbox"]:focus-visible{outline:2px solid var(--dt-focus);outline-offset:-1px}
[data-biu="dt-checkbox-box"]{
  display:grid;place-items:center;width:15px;height:15px;border-radius:4.5px;
  border:1px solid rgba(20,20,22,.24);background:var(--dt-bg);color:var(--dt-on-accent);
  transition:background-color 160ms ease,border-color 160ms ease,transform 140ms cubic-bezier(.22,1,.36,1);
}
[data-biu="dt-checkbox"]:hover [data-biu="dt-checkbox-box"]{border-color:rgba(20,20,22,.45)}
[data-biu="dt-checkbox"]:active [data-biu="dt-checkbox-box"]{transform:scale(.92)}
[data-biu="dt-checkbox"]:is([data-checked],[data-indeterminate]) [data-biu="dt-checkbox-box"]{
  background:var(--dt-accent);border-color:var(--dt-accent);
}
[data-biu="dt-checkbox-check"],[data-biu="dt-checkbox-indeterminate"]{
  display:block;width:12px;height:12px;fill:none;stroke:currentColor;stroke-width:2;
  stroke-linecap:round;stroke-linejoin:round;
}
[data-biu="dt-checkbox-check"] path{
  stroke-dasharray:15;stroke-dashoffset:15;
  transition:stroke-dashoffset 200ms cubic-bezier(.4,0,.2,1);
}
[data-biu="dt-checkbox-check"][data-checked] path{
  stroke-dashoffset:0;transition-duration:260ms;
}

[data-biu="dt-footer"]{
  padding:10px 12px;border-top:1px solid var(--dt-border);
}

[data-biu="dt-popover"]{
  min-width:176px;padding:4px;border-radius:var(--biu-radius-panel, 10px);
  background:var(--biu-color-surface, #fff);color:var(--biu-color-text, #141416);
  box-shadow:0 0 0 .5px rgba(20,20,22,.1),0 10px 28px -8px rgba(20,20,22,.18);
  font:400 13px/20px var(--biu-font-sans, Inter,system-ui,sans-serif);
  outline:none;transform-origin:var(--transform-origin);
  transition:opacity 160ms ease,transform 180ms cubic-bezier(.22,1,.36,1);
}
[data-biu="dt-popover"][data-starting-style],[data-biu="dt-popover"][data-ending-style]{
  opacity:0;transform:scale(.96) translateY(-2px);
}
[data-biu="dt-menu-list"]{position:relative;display:flex;flex-direction:column}
[data-biu="dt-menu-highlight"]{
  position:absolute;top:0;left:0;right:0;z-index:0;border-radius:7px;
  background:var(--biu-color-hover, rgba(20,20,22,.05));pointer-events:none;opacity:0;
}
[data-biu="dt-menu-highlight"][data-visible]{opacity:1}
[data-biu="dt-menu-highlight"][data-ready]{
  transition:transform var(--biu-duration-base, 200ms) var(--biu-ease-out, cubic-bezier(.22,1,.36,1)),
             height var(--biu-duration-base, 200ms) var(--biu-ease-out, cubic-bezier(.22,1,.36,1)),
             opacity 100ms;
}
[data-biu="dt-menu-item"]{
  position:relative;z-index:1;display:flex;align-items:center;gap:8px;width:100%;
  min-height:30px;padding:5px 8px;border:0;border-radius:7px;background:transparent;
  color:inherit;font:inherit;font-size:12.5px;text-align:left;cursor:pointer;
}
[data-biu="dt-menu-item"]:disabled{opacity:.42;cursor:default}
[data-biu="dt-menu-item"]:focus-visible{outline:2px solid var(--biu-color-focus, rgba(0,96,226,.7));outline-offset:-2px}
[data-biu="dt-menu-box"]{
  display:grid;place-items:center;width:14px;height:14px;flex:none;border-radius:4px;
  border:1px solid rgba(20,20,22,.24);color:var(--biu-color-on-primary, #fcfcfc);
  transition:background-color 160ms ease,border-color 160ms ease;
}
[data-biu="dt-menu-item"][data-checked] [data-biu="dt-menu-box"]{
  background:var(--biu-color-primary, #141416);border-color:var(--biu-color-primary, #141416);
}
[data-biu="dt-menu-check"]{
  display:block;width:11px;height:11px;fill:none;stroke:currentColor;stroke-width:2;
  stroke-linecap:round;stroke-linejoin:round;
}
[data-biu="dt-menu-check"] path{
  stroke-dasharray:15;stroke-dashoffset:15;
  transition:stroke-dashoffset 200ms cubic-bezier(.4,0,.2,1);
}
[data-biu="dt-menu-check"][data-checked] path{
  stroke-dashoffset:0;transition-duration:260ms;
}
[data-biu="dt-menu-label"]{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
[data-biu="dt-menu-footer"]{
  margin-top:4px;padding-top:4px;border-top:1px solid rgba(20,20,22,.08);
}
[data-biu="dt-menu-reset"]{
  width:100%;height:28px;border:0;border-radius:6px;background:transparent;
  color:var(--biu-color-supporting, rgba(20,20,22,.6));font:500 12px/1 var(--biu-font-sans, Inter,system-ui,sans-serif);
  cursor:pointer;
}
[data-biu="dt-menu-reset"]:hover{background:var(--biu-color-hover, rgba(20,20,22,.05));color:var(--biu-color-text, #141416)}

@media(prefers-reduced-motion:reduce){
  [data-biu="dt-row-highlight"],[data-biu="dt-menu-highlight"],[data-biu="dt-selection-rail"],
  [data-biu="dt-checkbox-box"],[data-biu="dt-checkbox-check"] path,[data-biu="dt-menu-check"] path,
  [data-biu="dt-popover"],[data-biu="dt-row"]{transition:none!important}
}
}
`;
