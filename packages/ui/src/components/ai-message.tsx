'use client';
import React, {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { Avatar } from './avatar';
import { HoverCard } from './hover-card';
import { Tooltip } from './tooltip';

export type AiMessageRole = 'user' | 'assistant' | 'system';

export type AiFeedbackValue = 'up' | 'down' | null;

export type AiCitation = {
  /** 1-based index or stable key referenced as `[id]` inside `content` (e.g. `1`, `2`, or `"doc-1"`). */
  id: string | number;
  title: string;
  url: string;
  domain?: string;
  excerpt?: string;
  monogram?: string;
};

export type AiMessageBranch = {
  current: number;
  total: number;
  onChange: (nextIndex: number) => void;
};

export type AiMessageLabels = {
  copy: string;
  copied: string;
  copyFailed?: string;
  retry: string;
  helpful: string;
  unhelpful: string;
  previousBranch: string;
  nextBranch: string;
  usedSources: (count: number) => string;
  feedbackPrompt: string;
  feedbackThanks: string;
  feedbackReasons: readonly string[];
  openSource: string;
};

export type InlineCitationProps = {
  citation: AiCitation;
  /** Display style: `'number'` shows `[1]` badge; `'domain'` shows compact hostname chip. Defaults to `'number'`. */
  variant?: 'number' | 'domain';
  /** Highlighted state synced when hovering a source card. */
  highlighted?: boolean;
  onHoverChange?: (hovering: boolean) => void;
  onSelect?: (citation: AiCitation) => void;
  openSourceLabel?: string;
};

export type MessageSourcesProps = {
  citations: readonly AiCitation[];
  /** Controlled expanded state. */
  open?: boolean;
  /** Uncontrolled initial expanded state. Defaults to `false`. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Currently highlighted citation id (e.g. hovered inline chip). */
  highlightedId?: string | number | null;
  onHoverCitation?: (id: string | number | null) => void;
  onSelectCitation?: (citation: AiCitation) => void;
  label?: (count: number) => string;
};

export type AiMessageProps = {
  /** Speaker role controlling bubble vs editorial layout. Defaults to `'assistant'`. */
  role?: AiMessageRole;
  /** Optional display author name (e.g. `'Claude Sonnet 4'` or `'You'`). */
  author?: string;
  /** Optional model or role metadata shown beside the author. */
  meta?: string;
  /** Optional formatted timestamp (e.g. `'10:42 AM'`). */
  timestamp?: string;
  /** Show an avatar beside assistant turns (or custom `ReactNode` / `false` to hide). Defaults to `true` for assistant turns. */
  avatar?: ReactNode | boolean;
  /** Plain text body supporting automatic `[1]`, `[2]` inline citation tokens when `citations` are provided. */
  content?: string;
  /** Rich custom body content (rendered instead of `content` when provided). */
  children?: ReactNode;
  /** Optional content rendered above the answer body (e.g. Thinking state or Tool call cards). */
  beforeContent?: ReactNode;
  /** Optional attachments list displayed on user messages. */
  attachments?: readonly { id: string; name: string; meta?: string }[];
  /** Source citations rendered as hoverable inline chips and a collapsible Sources drawer. */
  citations?: readonly AiCitation[];
  /** Display style for auto-parsed inline citations. Defaults to `'number'`. */
  citationVariant?: 'number' | 'domain';
  /** Controlled or initial Sources drawer expansion. Defaults to `false`. */
  defaultSourcesOpen?: boolean;
  /** Fired when a citation chip or source card is clicked. */
  onCitationClick?: (citation: AiCitation) => void;
  /** Shows animated streaming cursor and agent working ring while response is generating. */
  streaming?: boolean;
  /** Text copied by the Copy action; defaults to `content`. */
  copyText?: string;
  /** Shows the Copy action button when `true` (default for non-streaming assistant turns). */
  copyable?: boolean;
  /** Fired after copying message text. */
  onCopy?: (text: string) => void;
  /** Shows the Retry / Regenerate button when provided. */
  onRetry?: () => void;
  /** Controlled thumbs up/down feedback state. */
  feedback?: AiFeedbackValue;
  /** Uncontrolled initial feedback state. */
  defaultFeedback?: AiFeedbackValue;
  /** Fired when the user toggles thumbs up or thumbs down. */
  onFeedbackChange?: (value: AiFeedbackValue) => void;
  /** Enables thumbs up/down action buttons (defaults to `true` when `onFeedbackChange` is provided or on assistant turns). */
  showFeedback?: boolean;
  /** Fired when the user picks a dislike reason chip. */
  onFeedbackReason?: (reason: string) => void;
  /** Optional response branch navigation (`1 / 2`). */
  branch?: AiMessageBranch;
  /** Optional clickable follow-up prompts rendered beneath the action bar. */
  followUps?: readonly string[];
  onFollowUp?: (prompt: string) => void;
  /** Extra custom buttons placed in the message action bar. */
  extraActions?: ReactNode;
  /** Localized labels and aria strings. */
  labels?: Partial<AiMessageLabels>;
  className?: string;
  style?: CSSProperties;
};

const DEFAULT_LABELS: AiMessageLabels = {
  copy: 'Copy response',
  copied: 'Copied',
  retry: 'Regenerate',
  helpful: 'Helpful',
  unhelpful: 'Not helpful',
  previousBranch: 'Previous version',
  nextBranch: 'Next version',
  usedSources: (count) => `Used ${count} ${count === 1 ? 'source' : 'sources'}`,
  feedbackPrompt: 'What went wrong?',
  feedbackThanks: 'Thanks for the feedback',
  feedbackReasons: ['Inaccurate', 'Incomplete', 'Wrong tone', 'Outdated'],
  openSource: 'Open source',
};

function getDomain(citation: AiCitation) {
  if (citation.domain) return citation.domain;
  try {
    return new URL(citation.url).hostname.replace(/^www\./, '');
  } catch {
    return citation.url;
  }
}

function getMonogram(citation: AiCitation) {
  if (citation.monogram) return citation.monogram;
  const host = getDomain(citation);
  return host.trim().charAt(0).toUpperCase() || 'S';
}

const Icons = {
  copy: (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="5.5" y="5.5" width="8" height="8" rx="1.6" />
      <path d="M10.5 5.5V3.9A1.4 1.4 0 0 0 9.1 2.5H3.9A1.4 1.4 0 0 0 2.5 3.9v5.2a1.4 1.4 0 0 0 1.4 1.4h1.6" />
    </svg>
  ),
  check: (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m3.5 8.4 3 3 6-6.6" />
    </svg>
  ),
  retry: (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M13 8a5 5 0 1 1-1.35-3.42" />
      <path d="M13 2.8v2.6h-2.6" />
    </svg>
  ),
  thumbUp: (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5.4 7.2 7.8 2.6a1.4 1.4 0 0 1 2.55.8l-.45 2.8h2.6a1.4 1.4 0 0 1 1.37 1.68l-.82 4.1a1.5 1.5 0 0 1-1.47 1.22H5.4V7.2Z" />
      <path d="M2.6 7.2h2.8v6H2.6a.6.6 0 0 1-.6-.6V7.8a.6.6 0 0 1 .6-.6Z" />
    </svg>
  ),
  thumbDown: (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10.6 8.8 8.2 13.4a1.4 1.4 0 0 1-2.55-.8l.45-2.8H3.5a1.4 1.4 0 0 1-1.37-1.68l.82-4.1A1.5 1.5 0 0 1 4.42 2.8h6.18v6Z" />
      <path d="M13.4 8.8h-2.8v-6h2.8a.6.6 0 0 1 .6.6v4.8a.6.6 0 0 1-.6.6Z" />
    </svg>
  ),
  chevronLeft: (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9.8 4.2 6 8l3.8 3.8" />
    </svg>
  ),
  chevronRight: (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6.2 4.2 10 8l-3.8 3.8" />
    </svg>
  ),
  arrowUpRight: (
    <svg width="12.5" height="12.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 11 11 5M6.2 5H11v4.8" />
    </svg>
  ),
  followUp: (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3.5 4v3.2A2.3 2.3 0 0 0 5.8 9.5h6.7M9.6 6.7l2.9 2.8-2.9 2.8" />
    </svg>
  ),
};

export function InlineCitation({
  citation,
  variant = 'number',
  highlighted = false,
  onHoverChange,
  onSelect,
  openSourceLabel = DEFAULT_LABELS.openSource,
}: InlineCitationProps) {
  const domain = getDomain(citation);
  const monogram = getMonogram(citation);
  const chipLabel = variant === 'domain' ? domain : String(citation.id);

  return (
    <>
      <style href="biu-ai-message-v1" precedence="default">
        {css}
      </style>
      <HoverCard
        width={292}
        openDelay={160}
        closeDelay={140}
        content={
          <div data-biu="am-cite-card">
            <div data-biu="am-cite-card-head">
              <span data-biu="am-source-mono" aria-hidden="true">
                {monogram}
              </span>
              <span data-biu="am-cite-card-domain">{domain}</span>
              <span data-biu="am-cite-card-num">[{citation.id}]</span>
            </div>
            <strong data-biu="am-cite-card-title">{citation.title}</strong>
            {citation.excerpt && <p data-biu="am-cite-card-excerpt">{citation.excerpt}</p>}
            <a
              href={citation.url}
              target="_blank"
              rel="noreferrer"
              data-biu="am-cite-card-link"
              onClick={(e) => {
                if (onSelect) {
                  e.preventDefault();
                  onSelect(citation);
                }
              }}
            >
              <span>{openSourceLabel}</span>
              {Icons.arrowUpRight}
            </a>
          </div>
        }
      >
        <a
          href={citation.url}
          target="_blank"
          rel="noreferrer"
          data-biu="am-cite"
          data-variant={variant}
          data-highlighted={highlighted || undefined}
          aria-label={`Source ${citation.id}: ${citation.title}`}
          onMouseEnter={() => onHoverChange?.(true)}
          onMouseLeave={() => onHoverChange?.(false)}
          onFocus={() => onHoverChange?.(true)}
          onBlur={() => onHoverChange?.(false)}
          onClick={(e) => {
            if (onSelect) {
              e.preventDefault();
              onSelect(citation);
            }
          }}
        >
          {chipLabel}
        </a>
      </HoverCard>
    </>
  );
}

export function MessageSources({
  citations,
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  highlightedId,
  onHoverCitation,
  onSelectCitation,
  label = DEFAULT_LABELS.usedSources,
}: MessageSourcesProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const open = controlledOpen ?? internalOpen;
  const toggle = () => {
    const next = !open;
    if (controlledOpen === undefined) setInternalOpen(next);
    onOpenChange?.(next);
  };

  if (citations.length === 0) return null;

  return (
    <>
      <style href="biu-ai-message-v1" precedence="default">
        {css}
      </style>
      <div data-biu="am-sources">
        <button
          type="button"
          data-biu="am-sources-toggle"
          aria-expanded={open}
          onClick={toggle}
        >
          <span data-biu="am-sources-stack" aria-hidden="true">
            {citations.slice(0, 3).map((item) => (
              <span key={String(item.id)} data-biu="am-source-dot">
                {getMonogram(item)}
              </span>
            ))}
          </span>
          <span>{label(citations.length)}</span>
          <span data-biu="am-sources-chev" data-open={open || undefined} aria-hidden="true">
            {Icons.chevronRight}
          </span>
        </button>

        {open && (
          <div data-biu="am-sources-grid" role="list">
            {citations.map((citation) => {
              const isHighlighted =
                highlightedId != null && String(highlightedId) === String(citation.id);
              return (
                <a
                  key={String(citation.id)}
                  href={citation.url}
                  target="_blank"
                  rel="noreferrer"
                  role="listitem"
                  data-biu="am-source-card"
                  data-highlighted={isHighlighted || undefined}
                  onMouseEnter={() => onHoverCitation?.(citation.id)}
                  onMouseLeave={() => onHoverCitation?.(null)}
                  onClick={(e) => {
                    if (onSelectCitation) {
                      e.preventDefault();
                      onSelectCitation(citation);
                    }
                  }}
                >
                  <div data-biu="am-source-top">
                    <span data-biu="am-source-mono" aria-hidden="true">
                      {getMonogram(citation)}
                    </span>
                    <span data-biu="am-source-domain">{getDomain(citation)}</span>
                    <span data-biu="am-source-idx">{citation.id}</span>
                  </div>
                  <div data-biu="am-source-title">{citation.title}</div>
                  {citation.excerpt && (
                    <div data-biu="am-source-excerpt">{citation.excerpt}</div>
                  )}
                </a>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}

export function AiMessage({
  role = 'assistant',
  author,
  meta,
  timestamp,
  avatar,
  content,
  children,
  beforeContent,
  attachments,
  citations,
  citationVariant = 'number',
  defaultSourcesOpen = false,
  onCitationClick,
  streaming = false,
  copyText,
  copyable,
  onCopy,
  onRetry,
  feedback: controlledFeedback,
  defaultFeedback = null,
  onFeedbackChange,
  showFeedback,
  onFeedbackReason,
  branch,
  followUps,
  onFollowUp,
  extraActions,
  labels: labelsProp,
  className,
  style,
}: AiMessageProps) {
  const labels = useMemo(() => ({ ...DEFAULT_LABELS, ...labelsProp }), [labelsProp]);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const copying = useRef(false);
  const copied = copyStatus === 'copied';
  const [hoveredCitationId, setHoveredCitationId] = useState<string | number | null>(null);
  const [internalFeedback, setInternalFeedback] = useState<AiFeedbackValue>(defaultFeedback);
  const [selectedReason, setSelectedReason] = useState<string | null>(null);

  const feedback = controlledFeedback !== undefined ? controlledFeedback : internalFeedback;
  const setFeedback = useCallback(
    (next: AiFeedbackValue) => {
      if (controlledFeedback === undefined) setInternalFeedback(next);
      onFeedbackChange?.(next);
      if (next !== 'down') setSelectedReason(null);
    },
    [controlledFeedback, onFeedbackChange],
  );

  useEffect(() => {
    if (copyStatus === 'idle') return;
    const t = setTimeout(() => setCopyStatus('idle'), 1600);
    return () => clearTimeout(t);
  }, [copyStatus]);

  const citationMap = useMemo(() => {
    const map = new Map<string, AiCitation>();
    for (const item of citations ?? []) map.set(String(item.id), item);
    return map;
  }, [citations]);

  // Rolling chunk boundaries for smooth blur-fade streaming without breaking single-node text queries
  const streamTrackRef = useRef<{
    lastContent: string;
    boundaries: { start: number; end: number; id: number }[];
    seq: number;
  }>({ lastContent: content ?? '', boundaries: [], seq: 0 });

  if (streaming && content) {
    const track = streamTrackRef.current;
    if (content.length > track.lastContent.length && content.startsWith(track.lastContent)) {
      const start = track.lastContent.length;
      const nextBoundaries = [
        ...track.boundaries,
        { start, end: content.length, id: ++track.seq },
      ];
      // Keep the latest 6 animating chunks so overlapping 210ms blur-fades never cut short
      track.boundaries = nextBoundaries.slice(-6);
    } else if (content !== track.lastContent) {
      track.boundaries = [];
    }
    track.lastContent = content;
  } else {
    streamTrackRef.current.lastContent = content ?? '';
    streamTrackRef.current.boundaries = [];
  }

  const renderInlineCitations = (segment: string, keyPrefix: string) => {
    const parts = segment.split(/(\[[^\]]+\])/g);
    return parts.map((part, i) => {
      const match = part.match(/^\[([^\]]+)\]$/);
      if (match) {
        const citation = citationMap.get(match[1]);
        if (citation) {
          const isHl =
            hoveredCitationId != null && String(hoveredCitationId) === String(citation.id);
          return (
            <Fragment key={`${keyPrefix}-${i}`}>
              <InlineCitation
                citation={citation}
                variant={citationVariant}
                highlighted={isHl}
                openSourceLabel={labels.openSource}
                onHoverChange={(over) => setHoveredCitationId(over ? citation.id : null)}
                onSelect={onCitationClick}
              />
            </Fragment>
          );
        }
      }
      return <Fragment key={`${keyPrefix}-${i}`}>{part}</Fragment>;
    });
  };

  const renderCitedText = (raw: string) => {
    const paragraphs = raw.split(/\n{2,}/);
    const liveBoundaries = streaming ? streamTrackRef.current.boundaries : [];
    let offset = 0;

    return paragraphs.map((para, pIdx) => {
      const paraStart = offset;
      const paraEnd = paraStart + para.length;
      offset = paraEnd;
      while (raw[offset] === '\n') offset++;

      const overlapping = liveBoundaries.filter((b) => b.end > paraStart && b.start < paraEnd);
      let bodyNodes: ReactNode;

      if (overlapping.length === 0) {
        bodyNodes = renderInlineCitations(para, `p${pIdx}`);
      } else {
        const segments: ReactNode[] = [];
        const markers = citationMap.size > 0
          ? Array.from(para.matchAll(/\[([^\]]+)\]/g)).filter((match) => citationMap.has(match[1]))
          : [];
        const preserveCitation = (offset: number) => {
          const index = offset - paraStart;
          const marker = markers.find((match) => match.index < index && index < match.index + match[0].length);
          return marker ? paraStart + marker.index : offset;
        };
        let cursor = paraStart;
        for (const b of overlapping) {
          const segStart = preserveCitation(Math.max(paraStart, b.start));
          const segEnd = preserveCitation(Math.min(paraEnd, b.end));
          if (segStart > cursor) {
            segments.push(
              <Fragment key={`s-${cursor}`}>
                {renderInlineCitations(raw.slice(cursor, segStart), `s${cursor}`)}
              </Fragment>,
            );
          }
          if (segEnd > segStart) {
            segments.push(
              <span key={`t-${b.id}`} data-biu="am-token">
                {renderInlineCitations(raw.slice(segStart, segEnd), `t${b.id}`)}
              </span>,
            );
          }
          cursor = Math.max(cursor, segEnd);
        }
        if (cursor < paraEnd) {
          segments.push(
            <Fragment key={`e-${cursor}`}>
              {renderInlineCitations(raw.slice(cursor, paraEnd), `e${cursor}`)}
            </Fragment>,
          );
        }
        bodyNodes = segments;
      }

      return (
        <p key={pIdx} data-biu="am-para">
          {bodyNodes}
          {streaming && pIdx === paragraphs.length - 1 && (
            <span data-biu="am-cursor" aria-hidden="true" />
          )}
        </p>
      );
    });
  };

  const resolvedCopyText = copyText ?? content ?? '';
  const canCopy = copyable ?? (role === 'assistant' && !streaming && resolvedCopyText.length > 0);
  const canFeedback =
    showFeedback ?? (role === 'assistant' && !streaming && (onFeedbackChange != null || onFeedbackReason != null));

  const handleCopy = async () => {
    if (!resolvedCopyText || copying.current) return;
    copying.current = true;
    try {
      await navigator.clipboard.writeText(resolvedCopyText);
    } catch {
      setCopyStatus('failed');
      return;
    } finally {
      copying.current = false;
    }
    setCopyStatus('copied');
    onCopy?.(resolvedCopyText);
  };

  const showAvatar = avatar === undefined ? role === 'assistant' : avatar !== false;
  const hasFooterActions =
    !streaming && (canCopy || Boolean(onRetry) || canFeedback || Boolean(branch) || Boolean(extraActions));

  const citedBody = useMemo(() => {
    if (children !== undefined || !content) return null;
    return renderCitedText(content);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [children, content, streaming, citationMap, citationVariant, hoveredCitationId, labels.openSource, onCitationClick]);

  return (
    <>
      <style href="biu-ai-message-v1" precedence="default">
        {css}
      </style>
      <article
        data-biu="ai-message"
        data-slot="ai-message"
        data-role={role}
        data-streaming={streaming || undefined}
        className={className}
        style={style}
      >
        {role === 'assistant' && showAvatar && (
          <div data-biu="am-avatar">
            {avatar === true || avatar === undefined ? (
              <Avatar kind="agent" name={author ?? 'Assistant'} size="sm" working={streaming} />
            ) : (
              avatar
            )}
          </div>
        )}

        <div data-biu="am-column">
          {(author || meta || timestamp) && (
            <header data-biu="am-head">
              {author && <strong data-biu="am-author">{author}</strong>}
              {meta && <span data-biu="am-meta">{meta}</span>}
              {timestamp && <time data-biu="am-time">{timestamp}</time>}
            </header>
          )}

          {beforeContent && <div data-biu="am-before">{beforeContent}</div>}

          {attachments && attachments.length > 0 && (
            <div data-biu="am-attachments">
              {attachments.map((file) => (
                <span key={file.id} data-biu="am-att-chip">
                  <span>{file.name}</span>
                  {file.meta && <small>{file.meta}</small>}
                </span>
              ))}
            </div>
          )}

          <div data-biu="am-body">
            {children !== undefined ? (
              <>
                {children}
                {streaming && <span data-biu="am-cursor" aria-hidden="true" />}
              </>
            ) : citedBody}
          </div>

          {citations && citations.length > 0 && (
            <MessageSources
              citations={citations}
              defaultOpen={defaultSourcesOpen}
              highlightedId={hoveredCitationId}
              onHoverCitation={setHoveredCitationId}
              onSelectCitation={onCitationClick}
              label={labels.usedSources}
            />
          )}

          {hasFooterActions && (
            <div data-biu="am-actions" role="toolbar" aria-label="Message actions">
              {branch && branch.total > 1 && (
                <div data-biu="am-branch">
                  <button
                    type="button"
                    data-biu="am-act-btn"
                    aria-label={labels.previousBranch}
                    disabled={branch.current <= 1}
                    onClick={() => branch.onChange(branch.current - 1)}
                  >
                    {Icons.chevronLeft}
                  </button>
                  <span data-biu="am-branch-count">
                    {branch.current} / {branch.total}
                  </span>
                  <button
                    type="button"
                    data-biu="am-act-btn"
                    aria-label={labels.nextBranch}
                    disabled={branch.current >= branch.total}
                    onClick={() => branch.onChange(branch.current + 1)}
                  >
                    {Icons.chevronRight}
                  </button>
                </div>
              )}

              {canCopy && (
                <Tooltip
                  side="bottom"
                  trigger={
                    <button
                      type="button"
                      data-biu="am-act-btn"
                      data-copied={copied || undefined}
                      aria-label={copied ? labels.copied : labels.copy}
                      onClick={handleCopy}
                    >
                      {copied ? Icons.check : Icons.copy}
                    </button>
                  }
                >
                  {copied ? labels.copied : labels.copy}
                </Tooltip>
              )}

              {canCopy && copyStatus === 'failed' && (
                <small role="status">{labels.copyFailed ?? 'Copy failed'}</small>
              )}

              {onRetry && (
                <Tooltip
                  side="bottom"
                  trigger={
                    <button
                      type="button"
                      data-biu="am-act-btn"
                      aria-label={labels.retry}
                      onClick={onRetry}
                    >
                      {Icons.retry}
                    </button>
                  }
                >
                  {labels.retry}
                </Tooltip>
              )}

              {canFeedback && (
                <>
                  <Tooltip
                    side="bottom"
                    trigger={
                      <button
                        type="button"
                        data-biu="am-act-btn"
                        data-active={feedback === 'up' || undefined}
                        aria-label={labels.helpful}
                        aria-pressed={feedback === 'up'}
                        onClick={() => setFeedback(feedback === 'up' ? null : 'up')}
                      >
                        {Icons.thumbUp}
                      </button>
                    }
                  >
                    {labels.helpful}
                  </Tooltip>
                  <Tooltip
                    side="bottom"
                    trigger={
                      <button
                        type="button"
                        data-biu="am-act-btn"
                        data-active={feedback === 'down' || undefined}
                        aria-label={labels.unhelpful}
                        aria-pressed={feedback === 'down'}
                        onClick={() => setFeedback(feedback === 'down' ? null : 'down')}
                      >
                        {Icons.thumbDown}
                      </button>
                    }
                  >
                    {labels.unhelpful}
                  </Tooltip>
                </>
              )}

              {extraActions}
            </div>
          )}

          {feedback === 'down' && !streaming && (
            <div data-biu="am-feedback-panel" role="region" aria-label={labels.feedbackPrompt}>
              <span data-biu="am-feedback-label">
                {selectedReason ? labels.feedbackThanks : labels.feedbackPrompt}
              </span>
              {!selectedReason && (
                <div data-biu="am-feedback-reasons">
                  {labels.feedbackReasons.map((reason) => (
                    <button
                      key={reason}
                      type="button"
                      data-biu="am-reason-chip"
                      onClick={() => {
                        setSelectedReason(reason);
                        onFeedbackReason?.(reason);
                      }}
                    >
                      {reason}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {followUps && followUps.length > 0 && !streaming && (
            <div data-biu="am-followups" role="group" aria-label="Follow-up suggestions">
              {followUps.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  data-biu="am-followup"
                  onClick={() => onFollowUp?.(prompt)}
                >
                  <span data-biu="am-followup-icon" aria-hidden="true">
                    {Icons.followUp}
                  </span>
                  <span>{prompt}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </article>
    </>
  );
}

const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;

@layer components.biu-tokens {
  [data-biu="ai-message"],
  [data-biu="am-sources"],
  [data-biu="am-cite-card"] {
    --am-ink: rgba(15, 23, 42, .9);
    --am-muted: rgba(15, 23, 42, .62);
    --am-faint: var(--biu-color-supporting, rgba(15, 23, 42, .60));
    --am-surface: #ffffff;
    --am-user-bg: rgba(15, 23, 42, .055);
    --am-hover: rgba(15, 23, 42, .055);
    --am-border: rgba(15, 23, 42, .1);
    --am-accent: #0070d6;
    --am-accent-soft: rgba(0, 112, 214, .11);
    --am-ok: #16a34a;
  }
}

@layer components.biu-base {
  [data-biu="ai-message"] {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    width: 100%;
    font-family: var(--biu-font-sans, Inter, system-ui, sans-serif);
    font-size: 14px;
    line-height: 22px;
    color: var(--am-ink);
  }
  [data-biu="ai-message"][data-role="user"] {
    justify-content: flex-end;
  }
  [data-biu="ai-message"][data-role="system"] {
    justify-content: center;
  }

  [data-biu="am-avatar"] {
    flex: none;
    padding-top: 2px;
  }

  [data-biu="am-column"] {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  [data-biu="ai-message"][data-role="user"] [data-biu="am-column"] {
    flex: 0 1 auto;
    max-width: min(78%, 540px);
    align-items: flex-end;
  }
  [data-biu="ai-message"][data-role="system"] [data-biu="am-column"] {
    flex: 0 1 auto;
    align-items: center;
  }

  [data-biu="am-head"] {
    display: flex;
    align-items: baseline;
    gap: 7px;
    font-size: 12.5px;
    line-height: 18px;
  }
  [data-biu="am-author"] {
    font-weight: 560;
    color: var(--am-ink);
  }
  [data-biu="am-meta"],
  [data-biu="am-time"] {
    font-size: 11.5px;
    color: var(--am-faint);
  }

  [data-biu="am-before"] {
    display: grid;
    gap: 8px;
  }

  [data-biu="am-attachments"] {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  [data-biu="am-att-chip"] {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    height: 26px;
    padding: 0 9px;
    border-radius: 8px;
    border: 1px solid var(--am-border);
    background: var(--am-surface);
    font-size: 12px;
    color: var(--am-ink);
  }
  [data-biu="am-att-chip"] small {
    font-size: 11px;
    color: var(--am-faint);
  }

  [data-biu="am-body"] {
    display: grid;
    gap: 10px;
    min-width: 0;
    word-break: break-word;
    animation: biu-am-in var(--biu-duration-base, 220ms) var(--biu-ease-out, cubic-bezier(.22, 1, .36, 1)) both;
  }
  @keyframes biu-am-in {
    from { opacity: 0; transform: translateY(5px); }
    to { opacity: 1; transform: translateY(0); }
  }
  [data-biu="ai-message"][data-role="user"] [data-biu="am-body"] {
    padding: 10px 14px;
    border-radius: 16px 16px 4px 16px;
    background: var(--am-user-bg);
  }
  [data-biu="ai-message"][data-role="system"] [data-biu="am-body"] {
    padding: 4px 12px;
    border-radius: 999px;
    background: var(--am-user-bg);
    font-size: 12px;
    color: var(--am-muted);
  }

  [data-biu="am-para"] {
    margin: 0;
  }
  [data-biu="am-token"] {
    display: inline;
    animation: biu-am-token-in 220ms var(--biu-ease-out, cubic-bezier(.22, 1, .36, 1)) both;
  }
  @keyframes biu-am-token-in {
    from {
      opacity: 0;
      text-shadow: 0 0 6px currentColor;
    }
    to {
      opacity: 1;
      text-shadow: 0 0 0 transparent;
    }
  }

  [data-biu="am-cursor"] {
    display: inline-block;
    width: 2px;
    height: 15px;
    margin-inline-start: 2px;
    vertical-align: -2.5px;
    border-radius: 99px;
    background: var(--am-accent);
    box-shadow: 0 0 6px rgba(37, 99, 235, .35);
    animation: biu-am-blink 820ms ease-in-out infinite;
  }
  @keyframes biu-am-blink {
    0%, 100% {
      opacity: .92;
    }
    50% {
      opacity: .16;
    }
  }

  /* Inline Citation Chip */
  [data-biu="am-cite"] {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    vertical-align: 1px;
    margin-inline: 2px;
    min-width: 18px;
    height: 18px;
    padding: 0 5px;
    box-sizing: border-box;
    border-radius: 999px;
    background: var(--am-hover);
    color: var(--am-muted);
    font-size: 10.5px;
    line-height: 1;
    font-weight: 560;
    font-variant-numeric: tabular-nums;
    text-decoration: none;
    animation: biu-am-cite-pop 220ms var(--biu-ease-pop, cubic-bezier(.2, 1.35, .4, 1)) both;
    transition: background-color 140ms ease, color 140ms ease, box-shadow 140ms ease, transform 160ms var(--biu-ease-pop, cubic-bezier(.2, 1.35, .4, 1));
  }
  @keyframes biu-am-cite-pop {
    from { opacity: 0; transform: scale(.72); }
    to { opacity: 1; transform: scale(1); }
  }
  [data-biu="am-cite"][data-variant="domain"] {
    padding: 0 7px;
    font-size: 11px;
    font-weight: 500;
  }
  [data-biu="am-cite"]:hover,
  [data-biu="am-cite"][data-highlighted] {
    background: var(--am-accent-soft);
    color: var(--am-accent);
    box-shadow: inset 0 0 0 1px rgba(0, 112, 214, .22);
    transform: scale(1.08);
  }

  /* HoverCard Citation Preview */
  [data-biu="am-cite-card"] {
    display: grid;
    gap: 6px;
    font-size: 12.5px;
    line-height: 17px;
    color: var(--am-ink);
  }
  [data-biu="am-cite-card-head"] {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  [data-biu="am-cite-card-domain"] {
    flex: 1;
    min-width: 0;
    font-size: 11.5px;
    color: var(--am-muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  [data-biu="am-cite-card-num"] {
    font-size: 11px;
    color: var(--am-faint);
    font-variant-numeric: tabular-nums;
  }
  [data-biu="am-cite-card-title"] {
    font-size: 13px;
    line-height: 18px;
    font-weight: 560;
  }
  [data-biu="am-cite-card-excerpt"] {
    margin: 0;
    font-size: 12px;
    line-height: 17px;
    color: var(--am-muted);
    display: -webkit-box;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  [data-biu="am-cite-card-link"] {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    width: fit-content;
    font-size: 12px;
    font-weight: 520;
    color: var(--am-accent);
    text-decoration: none;
  }
  [data-biu="am-cite-card-link"]:hover {
    text-decoration: underline;
    text-underline-offset: 2px;
  }

  /* Collapsible Sources Drawer */
  [data-biu="am-sources"] {
    display: grid;
    gap: 8px;
  }
  [data-biu="am-sources-toggle"] {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    width: fit-content;
    height: 28px;
    padding: 0 10px 0 6px;
    margin: 0;
    border: 1px solid var(--am-border);
    border-radius: 999px;
    background: var(--am-surface);
    color: var(--am-muted);
    font: inherit;
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    transition: background-color 140ms ease, color 140ms ease, border-color 140ms ease;
  }
  [data-biu="am-sources-toggle"]:hover {
    background: var(--am-hover);
    color: var(--am-ink);
  }
  [data-biu="am-sources-stack"] {
    display: inline-flex;
    align-items: center;
  }
  [data-biu="am-source-dot"] {
    width: 18px;
    height: 18px;
    box-sizing: border-box;
    border-radius: 999px;
    background: var(--am-user-bg);
    border: 1.5px solid var(--am-surface);
    color: var(--am-ink);
    font-size: 9.5px;
    line-height: 1;
    font-weight: 620;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    margin-inline-start: -4px;
  }
  [data-biu="am-source-dot"]:first-child {
    margin-inline-start: 0;
  }
  [data-biu="am-sources-chev"] {
    display: inline-grid;
    place-items: center;
    line-height: 0;
    opacity: .65;
    transition: transform 160ms cubic-bezier(.22, 1, .36, 1);
  }
  [data-biu="am-sources-chev"][data-open] {
    transform: rotate(90deg);
  }
  [data-biu="am-sources-grid"] {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(188px, 1fr));
    gap: 8px;
  }
  [data-biu="am-source-card"] {
    display: grid;
    gap: 4px;
    align-content: start;
    padding: 9px 10px;
    border-radius: 10px;
    border: 1px solid var(--am-border);
    background: var(--am-surface);
    color: var(--am-ink);
    text-decoration: none;
    animation: biu-am-source-in 210ms var(--biu-ease-out, cubic-bezier(.22, 1, .36, 1)) both;
    transition: border-color 140ms ease, background-color 140ms ease, box-shadow 160ms ease, transform 160ms var(--biu-ease-out, cubic-bezier(.22, 1, .36, 1));
  }
  @keyframes biu-am-source-in {
    from { opacity: 0; transform: translateY(4px) scale(.985); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }
  [data-biu="am-source-card"]:hover,
  [data-biu="am-source-card"][data-highlighted] {
    border-color: rgba(0, 112, 214, .38);
    background: var(--am-accent-soft);
    transform: translateY(-1.5px);
    box-shadow: 0 6px 14px -8px rgba(0, 112, 214, .22);
  }
  [data-biu="am-source-top"] {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  [data-biu="am-source-mono"] {
    width: 18px;
    height: 18px;
    box-sizing: border-box;
    border-radius: 5px;
    background: var(--am-user-bg);
    color: var(--am-ink);
    font-size: 10px;
    line-height: 1;
    font-weight: 620;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
  }
  [data-biu="am-source-domain"] {
    flex: 1;
    min-width: 0;
    font-size: 11px;
    color: var(--am-muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  [data-biu="am-source-idx"] {
    font-size: 10.5px;
    color: var(--am-faint);
    font-variant-numeric: tabular-nums;
  }
  [data-biu="am-source-title"] {
    font-size: 12.5px;
    line-height: 17px;
    font-weight: 540;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  [data-biu="am-source-excerpt"] {
    font-size: 11.5px;
    line-height: 16px;
    color: var(--am-muted);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  /* Message Action Toolbar */
  [data-biu="am-actions"] {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 2px;
    margin-inline-start: -4px;
  }
  [data-biu="am-branch"] {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    margin-inline-end: 4px;
  }
  [data-biu="am-branch-count"] {
    font-size: 11.5px;
    color: var(--am-muted);
    font-variant-numeric: tabular-nums;
    padding: 0 2px;
  }
  [data-biu="am-act-btn"] {
    flex: none;
    box-sizing: border-box;
    width: 28px;
    height: 28px;
    padding: 0;
    margin: 0;
    border: 0;
    border-radius: 7px;
    background: transparent;
    color: var(--am-muted);
    display: inline-grid;
    place-items: center;
    line-height: 0;
    cursor: pointer;
    transition: background-color 140ms ease, color 140ms ease;
  }
  [data-biu="am-act-btn"]:hover:not(:disabled) {
    background: var(--am-hover);
    color: var(--am-ink);
  }
  [data-biu="am-act-btn"]:active:not(:disabled) {
    transform: scale(.92);
  }
  [data-biu="am-act-btn"]:disabled {
    opacity: .35;
    cursor: not-allowed;
  }
  [data-biu="am-act-btn"][data-copied] {
    color: var(--am-ok);
  }
  [data-biu="am-act-btn"][data-active] {
    background: var(--am-hover);
    color: var(--am-ink);
  }

  /* Dislike Feedback Reason Drawer */
  [data-biu="am-feedback-panel"] {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    padding: 8px 10px;
    border-radius: 10px;
    border: 1px solid var(--am-border);
    background: var(--am-user-bg);
    font-size: 12px;
  }
  [data-biu="am-feedback-label"] {
    color: var(--am-muted);
    font-weight: 500;
  }
  [data-biu="am-feedback-reasons"] {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }
  [data-biu="am-reason-chip"] {
    height: 24px;
    padding: 0 9px;
    margin: 0;
    border: 1px solid var(--am-border);
    border-radius: 999px;
    background: var(--am-surface);
    color: var(--am-ink);
    font: inherit;
    font-size: 11.5px;
    cursor: pointer;
    transition: background-color 130ms ease, border-color 130ms ease;
  }
  [data-biu="am-reason-chip"]:hover {
    background: var(--am-hover);
    border-color: var(--am-muted);
  }

  /* Follow-up Prompts */
  [data-biu="am-followups"] {
    display: grid;
    gap: 4px;
    padding-top: 4px;
    border-top: 1px solid var(--am-border);
  }
  [data-biu="am-followup"] {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    padding: 6px 8px;
    margin: 0;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--am-muted);
    font: inherit;
    font-size: 13px;
    line-height: 18px;
    text-align: start;
    cursor: pointer;
    transition: background-color 140ms ease, color 140ms ease;
  }
  [data-biu="am-followup"]:hover {
    background: var(--am-hover);
    color: var(--am-ink);
  }
  [data-biu="am-followup-icon"] {
    flex: none;
    display: inline-grid;
    place-items: center;
    opacity: .6;
  }

  [data-biu="ai-message"] :is(button, a):focus-visible {
    outline: 2px solid var(--biu-color-focus, rgba(0, 112, 214, .65));
    outline-offset: 2px;
  }
}

@layer components.biu-appearance {
  html[data-appearance="dark"] :is([data-biu="ai-message"], [data-biu="am-sources"], [data-biu="am-cite-card"]) {
    --am-ink: rgba(248, 250, 252, .92);
    --am-muted: rgba(248, 250, 252, .64);
    --am-faint: rgba(248, 250, 252, .60);
    --am-surface: #17181c;
    --am-user-bg: rgba(255, 255, 255, .07);
    --am-hover: rgba(255, 255, 255, .08);
    --am-border: rgba(255, 255, 255, .11);
    --am-accent: #38bdf8;
    --am-accent-soft: rgba(56, 189, 248, .14);
    --am-ok: #4ade80;
  }
}

@layer components.biu-theme {
  html[data-biu-theme="comic"] [data-biu="ai-message"][data-role="user"] [data-biu="am-body"],
  html[data-biu-theme="comic"] [data-biu="am-source-card"] {
    border: 2px solid #171717;
    box-shadow: 2px 2px 0 #171717;
  }
  html[data-biu-theme="comic"][data-appearance="dark"] [data-biu="ai-message"][data-role="user"] [data-biu="am-body"],
  html[data-biu-theme="comic"][data-appearance="dark"] [data-biu="am-source-card"] {
    border-color: #f5edc8;
    box-shadow: 2px 2px 0 #f5edc8;
  }
}

@media (prefers-reduced-motion: reduce) {
  [data-biu="am-cursor"],
  [data-biu="am-body"],
  [data-biu="am-token"],
  [data-biu="am-cite"],
  [data-biu="am-source-card"] {
    animation: none !important;
    transition: none !important;
  }
}
`;
