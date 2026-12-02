'use client';
import React, { useRef, useState, type CSSProperties, type DragEvent } from 'react';

export type UploadedFileItem = {
  /** Unique identifier for this file entry. */
  id: string;
  /** File name displayed in the queue list. */
  name: string;
  /** File size in bytes. */
  size: number;
  /** Optional MIME type descriptor. */
  type?: string;
  /** Optional ingestion or upload status badge. */
  status?: 'ready' | 'uploading' | 'indexed' | 'error';
  /** Underlying browser File reference when added via file picker or drag-and-drop. */
  file?: File;
};

export type FileUploadProps = {
  /** Field heading displayed above the dropzone. */
  label?: string;
  /** Supporting helper copy shown inside the dropzone (e.g. `'PDF, MD, JSON up to 10 MB'`). */
  description?: string;
  /** Accepted file extensions or MIME types passed to `<input accept>`. */
  accept?: string;
  /** Allows selecting multiple files at once. Defaults to `true`. */
  multiple?: boolean;
  /** Maximum number of files permitted in the list. Defaults to `6`. */
  maxFiles?: number;
  /** Maximum allowed size per file in bytes. Defaults to `10 * 1024 * 1024` (10 MB). */
  maxSizeBytes?: number;
  /** Controlled list of queued or uploaded files. */
  files?: readonly UploadedFileItem[];
  /** Uncontrolled initial list of files. */
  defaultFiles?: readonly UploadedFileItem[];
  /** Fired whenever files are added or removed. */
  onFilesChange?: (files: UploadedFileItem[]) => void;
  /** Disables drag-and-drop and file selection. */
  disabled?: boolean;
  /** Additional CSS class name applied to the wrapper. */
  className?: string;
  /** Inline style overrides applied to the wrapper. */
  style?: CSSProperties;
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
@layer components.biu-base {
  [data-biu="file-upload"] {
    --biu-fu-bg: var(--biu-color-surface, #ffffff);
    --biu-fu-subtle: var(--biu-color-canvas, #f8f8f7);
    --biu-fu-border: var(--biu-color-border, rgba(20, 20, 22, 0.14));
    --biu-fu-text: var(--biu-color-text, rgba(20, 20, 22, 0.92));
    --biu-fu-muted: var(--biu-color-supporting, rgba(20, 20, 22, 0.58));
    display: flex;
    flex-direction: column;
    gap: 10px;
    width: 100%;
    color: var(--biu-fu-text);
    font-family: var(--biu-font-sans, Inter, InterVariable, ui-sans-serif, system-ui, sans-serif);
    box-sizing: border-box;
  }
  [data-biu="file-upload"] * {
    box-sizing: border-box;
  }
  [data-biu="file-upload-label"] {
    font-size: 13px;
    font-weight: 580;
  }
  [data-biu="file-upload-zone"] {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 24px 18px;
    border-radius: 14px;
    border: 1.5px dashed var(--biu-fu-border);
    background: var(--biu-fu-subtle);
    color: inherit;
    text-align: center;
    cursor: pointer;
    transition: border-color 140ms ease, background-color 140ms ease;
  }
  [data-biu="file-upload-zone"]:hover:not(:disabled),
  [data-biu="file-upload-zone"][data-dragging] {
    border-color: #18181b;
    background: var(--biu-fu-bg);
  }
  [data-biu="file-upload-zone"]:focus-visible {
    outline: 2px solid var(--biu-color-focus, rgba(0, 96, 226, 0.7));
    outline-offset: 2px;
  }
  [data-biu="file-upload-zone"]:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
  [data-biu="file-upload-icon"] {
    width: 34px;
    height: 34px;
    border-radius: 10px;
    border: 1px solid var(--biu-fu-border);
    background: var(--biu-fu-bg);
    display: inline-grid;
    place-items: center;
    color: var(--biu-fu-muted);
    margin-bottom: 2px;
  }
  [data-biu="file-upload-cta"] {
    font-size: 13px;
    font-weight: 600;
  }
  [data-biu="file-upload-desc"] {
    font-size: 12px;
    color: var(--biu-fu-muted);
  }
  [data-biu="file-upload-error"] {
    padding: 8px 11px;
    border-radius: 9px;
    background: rgba(220, 38, 38, 0.09);
    color: #b91c1c;
    font-size: 12px;
    font-weight: 540;
  }
  [data-biu="file-upload-list"] {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  [data-biu="file-upload-item"] {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 9px 12px;
    border-radius: 11px;
    border: 1px solid var(--biu-fu-border);
    background: var(--biu-fu-bg);
  }
  [data-biu="file-upload-meta"] {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  [data-biu="file-upload-name"] {
    font-size: 12.5px;
    font-weight: 580;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  [data-biu="file-upload-size"] {
    font-size: 11px;
    font-variant-numeric: tabular-nums;
    color: var(--biu-fu-muted);
  }
  [data-biu="file-upload-actions"] {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    flex: none;
  }
  [data-biu="file-upload-pill"] {
    font-size: 10.5px;
    font-weight: 620;
    padding: 2px 7px;
    border-radius: 999px;
    background: rgba(20, 20, 22, 0.08);
    color: var(--biu-fu-muted);
  }
  [data-biu="file-upload-pill"][data-status="uploading"] { background: #dbeafe; color: #1e40af; }
  [data-biu="file-upload-pill"][data-status="indexed"] { background: #dcfce7; color: #166534; }
  [data-biu="file-upload-pill"][data-status="error"] { background: #fee2e2; color: #991b1b; }
  [data-biu="file-upload-remove"] {
    border: 0;
    background: transparent;
    color: var(--biu-fu-muted);
    width: 24px;
    height: 24px;
    border-radius: 6px;
    cursor: pointer;
    font-size: 15px;
    line-height: 1;
  }
  [data-biu="file-upload-remove"]:hover {
    background: rgba(20, 20, 22, 0.06);
    color: var(--biu-fu-text);
  }
  html[data-appearance="dark"] [data-biu="file-upload"] {
    --biu-fu-bg: #1d1d20;
    --biu-fu-subtle: var(--biu-color-canvas, #141416);
    --biu-fu-border: rgba(255, 255, 255, 0.14);
    --biu-fu-text: rgba(255, 255, 255, 0.92);
    --biu-fu-muted: rgba(255, 255, 255, 0.58);
  }
  html[data-appearance="dark"] [data-biu="file-upload-zone"]:hover:not(:disabled),
  html[data-appearance="dark"] [data-biu="file-upload-zone"][data-dragging] {
    border-color: #f4f4f5;
  }
  html[data-appearance="dark"] [data-biu="file-upload-error"] {
    background: rgba(248, 113, 113, 0.15);
    color: #fca5a5;
  }
  html[data-appearance="dark"] [data-biu="file-upload-pill"] {
    background: rgba(255, 255, 255, 0.08);
  }
  html[data-appearance="dark"] [data-biu="file-upload-pill"][data-status="uploading"] {
    background: rgba(96, 165, 250, 0.16);
    color: #bfdbfe;
  }
  html[data-appearance="dark"] [data-biu="file-upload-pill"][data-status="indexed"] {
    background: rgba(74, 222, 128, 0.16);
    color: #86efac;
  }
  html[data-appearance="dark"] [data-biu="file-upload-pill"][data-status="error"] {
    background: rgba(248, 113, 113, 0.16);
    color: #fca5a5;
  }
  html[data-appearance="dark"] [data-biu="file-upload-remove"]:hover {
    background: rgba(255, 255, 255, 0.08);
  }
}
`;

export function FileUpload({
  label,
  description = 'Drop files here or click to browse (PDF, Markdown, JSON up to 10 MB)',
  accept,
  multiple = true,
  maxFiles = 6,
  maxSizeBytes = 10 * 1024 * 1024,
  files: controlledFiles,
  defaultFiles = [],
  onFilesChange,
  disabled = false,
  className,
  style,
}: FileUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const dragDepthRef = useRef(0);
  const [internalFiles, setInternalFiles] = useState<UploadedFileItem[]>(() => [...defaultFiles]);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const list = controlledFiles ?? internalFiles;

  const commit = (next: UploadedFileItem[]) => {
    if (controlledFiles === undefined) setInternalFiles(next);
    onFilesChange?.(next);
  };

  const ingestFiles = (incoming: FileList | File[]) => {
    if (disabled) return;
    setError(null);
    const acceptedTypes = accept?.toLowerCase().split(',').map((type) => type.trim()).filter(Boolean) ?? [];
    const accepted: UploadedFileItem[] = [];
    for (const file of Array.from(incoming)) {
      const name = file.name.toLowerCase();
      const type = file.type.toLowerCase();
      if (acceptedTypes.length && !acceptedTypes.some((specifier) => {
        if (specifier.startsWith('.')) return name.endsWith(specifier);
        if (specifier.endsWith('/*')) return type.startsWith(specifier.slice(0, -1));
        return type === specifier;
      })) {
        setError(`"${file.name}" is not an accepted file type.`);
        continue;
      }
      if (file.size > maxSizeBytes) {
        setError(`"${file.name}" exceeds the ${formatBytes(maxSizeBytes)} limit.`);
        continue;
      }
      if (list.length + accepted.length >= maxFiles) {
        setError(`Maximum of ${maxFiles} files allowed.`);
        break;
      }
      accepted.push({
        id: `${file.name}-${file.size}-${Date.now()}-${accepted.length}`,
        name: file.name,
        size: file.size,
        type: file.type,
        status: 'ready',
        file,
      });
      if (!multiple) break;
    }
    if (accepted.length > 0) {
      commit([...list, ...accepted]);
    }
  };

  const handleDrop = (e: DragEvent<HTMLButtonElement>) => {
    e.preventDefault();
    dragDepthRef.current = 0;
    setDragging(false);
    if (disabled || !e.dataTransfer?.files?.length) return;
    ingestFiles(e.dataTransfer.files);
  };

  const removeFile = (id: string) => {
    setError(null);
    commit(list.filter((f) => f.id !== id));
  };

  return (
    <>
      <style href="biu-file-upload-v1" precedence="default">
        {css}
      </style>
      <div data-biu="file-upload" className={className} style={style}>
        {label && <span data-biu="file-upload-label">{label}</span>}
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          aria-label={label ? `${label} file input` : 'Choose files'}
          style={{ display: 'none' }}
          onChange={(e) => {
            if (e.target.files?.length) ingestFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <button
          type="button"
          disabled={disabled}
          data-biu="file-upload-zone"
          data-dragging={dragging || undefined}
          onClick={() => inputRef.current?.click()}
          onDragEnter={(e) => {
            e.preventDefault();
            if (disabled) return;
            dragDepthRef.current += 1;
            setDragging(true);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled) setDragging(true);
          }}
          onDragLeave={(e) => {
            dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
            if (dragDepthRef.current === 0 && !e.currentTarget.contains(e.relatedTarget as Node | null)) {
              setDragging(false);
            }
          }}
          onDrop={handleDrop}
        >
          <span data-biu="file-upload-icon" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M8 10.5V2.8m0 0L5.2 5.6M8 2.8l2.8 2.8M2.5 11v1.5A1.5 1.5 0 0 0 4 14h8a1.5 1.5 0 0 0 1.5-1.5V11" />
            </svg>
          </span>
          <span data-biu="file-upload-cta">Drop files or click to upload</span>
          <span data-biu="file-upload-desc">{description}</span>
        </button>

        {error && (
          <div data-biu="file-upload-error" role="alert">
            {error}
          </div>
        )}

        {list.length > 0 && (
          <div data-biu="file-upload-list" role="list" aria-label="Queued files">
            {list.map((item) => (
              <div key={item.id} data-biu="file-upload-item" role="listitem">
                <div data-biu="file-upload-meta">
                  <span data-biu="file-upload-name">{item.name}</span>
                  <span data-biu="file-upload-size">{formatBytes(item.size)}</span>
                </div>
                <div data-biu="file-upload-actions">
                  {item.status && <span data-biu="file-upload-pill" data-status={item.status}>{item.status}</span>}
                  {!disabled && (
                    <button
                      type="button"
                      data-biu="file-upload-remove"
                      aria-label={`Remove ${item.name}`}
                      onClick={() => removeFile(item.id)}
                    >
                      ×
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
