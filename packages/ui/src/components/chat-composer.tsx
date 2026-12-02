'use client';
import React, {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type DragEvent,
  type KeyboardEvent,
  type ClipboardEvent,
  type ReactNode,
} from 'react';
import { DropdownMenu, type DropdownMenuItem } from './dropdown-menu';
import { Tooltip } from './tooltip';

export type ChatComposerStatus = 'ready' | 'submitted' | 'streaming';

export type ChatComposerModel = {
  id: string;
  name: string;
  description?: string;
  badge?: string;
  icon?: ReactNode;
};

export type ChatComposerApprovalMode = {
  id: string;
  label: string;
  description?: string;
  tone?: 'neutral' | 'info' | 'warning' | 'danger';
};

export type ChatComposerAttachment = {
  id: string;
  name: string;
  size?: number;
  mimeType?: string;
  /** Caller-owned preview URL. The composer generates its own temporary previews for image files without one. */
  previewUrl?: string;
  file?: File;
};

export type ChatComposerSuggestion = {
  id: string;
  label: string;
  prompt: string;
  icon?: ReactNode;
};

export type ChatComposerCommand = {
  /** Command slug without the leading slash (e.g. `'review'`, `'fix'`). */
  value: string;
  /** Human-readable command title shown in the slash menu. */
  label: string;
  /** Optional short explanation shown beside or beneath the label. */
  description?: string;
  /** Optional leading icon. */
  icon?: ReactNode;
  /** Optional trailing keyboard hint or badge. */
  shortcut?: string;
};

export type ChatComposerAction = {
  /** Action identifier passed to `onAction`. */
  value: string;
  /** Action label rendered inside the `+` menu. */
  label: string;
  /** Optional supporting description. */
  description?: string;
  /** Optional leading icon. */
  icon?: ReactNode;
};

export type ChatComposerSubmitPayload = {
  text: string;
  attachments: ChatComposerAttachment[];
  modelId?: string;
  approvalModeId?: string;
};

export type ChatComposerLabels = {
  placeholder: string;
  send: string;
  stop: string;
  submitting: string;
  attach: string;
  removeAttachment: (name: string) => string;
  selectModel: string;
  selectApproval: string;
  voiceStart: string;
  voiceStop: string;
  dropHint: string;
  voiceUnavailable?: string;
  /** @deprecated Voice input no longer inserts example text. */
  dictationSample: string;
};

export type ChatComposerProps = {
  /** Controlled text value. */
  value?: string;
  /** Uncontrolled initial text value. */
  defaultValue?: string;
  /** Fired whenever the prompt text changes. */
  onValueChange?: (value: string) => void;
  /** Fired when the user submits via Enter or the send button. */
  onSubmit?: (payload: ChatComposerSubmitPayload) => void;
  /** Fired when the user clicks Stop during `'streaming'` status. */
  onStop?: () => void;
  /** Current submission / streaming lifecycle state. Defaults to `'ready'`. */
  status?: ChatComposerStatus;
  /** Placeholder copy inside the auto-growing textarea. */
  placeholder?: string;
  /** Disables typing, attachments, and submission. */
  disabled?: boolean;
  /** Auto-focus the textarea on mount. */
  autoFocus?: boolean;
  /** Maximum textarea height in pixels before scrolling. Defaults to `200`. */
  maxHeight?: number;
  /** Available models shown in the bottom-left model picker. Pass `[]` to hide. */
  models?: readonly ChatComposerModel[];
  /** Controlled selected model id. */
  model?: string;
  /** Uncontrolled initial model id. */
  defaultModel?: string;
  /** Fired when the user selects a different model. */
  onModelChange?: (modelId: string) => void;
  /** Optional human-in-the-loop approval modes (e.g. Always ask / Approve edits / Full access). */
  approvalModes?: readonly ChatComposerApprovalMode[];
  /** Controlled selected approval mode id. */
  approvalMode?: string;
  /** Uncontrolled initial approval mode id. */
  defaultApprovalMode?: string;
  /** Fired when the user switches approval mode. */
  onApprovalModeChange?: (modeId: string) => void;
  /** Controlled attachment list. */
  attachments?: readonly ChatComposerAttachment[];
  /** Uncontrolled initial attachments. */
  defaultAttachments?: readonly ChatComposerAttachment[];
  /** Fired whenever attachments are added or removed. */
  onAttachmentsChange?: (attachments: ChatComposerAttachment[]) => void;
  /** Enables file attach button, paste, and drag-and-drop. Defaults to `true`. */
  allowAttachments?: boolean;
  /** Accepted MIME types / extensions for the file picker, paste, and drop. */
  accept?: string;
  /** Maximum number of attached files. Defaults to `8`. */
  maxAttachments?: number;
  /** Shows the voice dictation trigger with animated waveform feedback. Defaults to `true`. */
  voice?: boolean;
  /** Optional custom handler when toggling voice input; if omitted, uses Web Speech API with graceful fallback. */
  onVoiceChange?: (listening: boolean) => void;
  /** Optional starter prompt chips displayed beneath the composer card. */
  suggestions?: readonly ChatComposerSuggestion[];
  /** If `true`, clicking a suggestion submits immediately instead of filling the textarea. Defaults to `false`. */
  submitOnSuggestion?: boolean;
  /** Optional `/` slash commands surfaced in a floating menu when typing `/` in the prompt. */
  commands?: readonly ChatComposerCommand[];
  /** Fired when the user selects a `/` slash command. */
  onCommand?: (command: ChatComposerCommand) => void;
  /** Optional quick actions rendered in a `+` dropdown menu alongside file upload. */
  actions?: readonly ChatComposerAction[];
  /** Fired when the user picks an item from the `+` quick actions menu. */
  onAction?: (actionValue: string) => void;
  /** Optional banner or context slot rendered at the top of the composer card (e.g. reply quote or approval notice). */
  header?: ReactNode;
  /** Optional custom controls rendered on the left side of the bottom toolbar after built-in pickers. */
  leadingActions?: ReactNode;
  /** Optional custom controls rendered on the right side of the bottom toolbar before voice/send. */
  trailingActions?: ReactNode;
  /** Optional hint text rendered beneath the composer (e.g. keyboard shortcut or disclaimer). */
  footerHint?: ReactNode;
  /** Localized labels and aria strings. */
  labels?: Partial<ChatComposerLabels>;
  className?: string;
  style?: CSSProperties;
};

export const DEFAULT_CHAT_MODELS: readonly ChatComposerModel[] = [
  { id: 'auto', name: 'Auto', description: 'Routes each prompt to the best model', badge: 'Smart' },
  { id: 'claude-sonnet', name: 'Claude Sonnet 4', description: 'Balanced coding & reasoning', badge: 'Fast' },
  { id: 'gpt-5', name: 'GPT-5', description: 'Deep synthesis & long context', badge: 'Pro' },
  { id: 'gemini-pro', name: 'Gemini 2.5 Pro', description: 'Multimodal analysis & tool use', badge: '1M' },
];

export const DEFAULT_APPROVAL_MODES: readonly ChatComposerApprovalMode[] = [
  { id: 'ask', label: 'Always ask', description: 'Confirm before running tools or edits', tone: 'neutral' },
  { id: 'auto-edit', label: 'Approve edits', description: 'Auto-approve file edits, ask for shell', tone: 'info' },
  { id: 'full', label: 'Full access', description: 'Run tools autonomously without pausing', tone: 'warning' },
];

const DEFAULT_LABELS = {
  placeholder: 'Ask anything, or drop files to attach…',
  send: 'Send message',
  stop: 'Stop generating',
  submitting: 'Sending message',
  attach: 'Attach files',
  removeAttachment: (name) => `Remove ${name}`,
  selectModel: 'Select model',
  selectApproval: 'Select approval mode',
  voiceStart: 'Start voice input',
  voiceStop: 'Stop voice input',
  voiceUnavailable: 'Voice input is unavailable.',
  dropHint: 'Drop files to attach',
} satisfies Omit<ChatComposerLabels, 'dictationSample'>;

function formatBytes(bytes?: number) {
  if (bytes == null || !Number.isFinite(bytes)) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10240 ? 1 : 0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function fileExtension(name: string) {
  const idx = name.lastIndexOf('.');
  if (idx === -1 || idx === name.length - 1) return 'FILE';
  return name.slice(idx + 1, idx + 5).toUpperCase();
}

function AttachmentPreview({ name, file, previewUrl }: ChatComposerAttachment) {
  const [ownedPreview, setOwnedPreview] = useState<{ file: File; url: string }>();

  useEffect(() => {
    if (previewUrl || !file?.type.startsWith('image/') || typeof URL.createObjectURL !== 'function') {
      setOwnedPreview(undefined);
      return;
    }
    const url = URL.createObjectURL(file);
    setOwnedPreview({ file, url });
    return () => URL.revokeObjectURL(url);
  }, [file, previewUrl]);

  const src = previewUrl || (ownedPreview?.file === file ? ownedPreview?.url : undefined);
  return src ? (
    <img src={src} alt="" data-biu="cc-file-thumb" />
  ) : (
    <span data-biu="cc-file-ext" aria-hidden="true">{fileExtension(name)}</span>
  );
}

const Icons = {
  plus: (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" aria-hidden="true">
      <path d="M8 3.2v9.6M3.2 8h9.6" />
    </svg>
  ),
  chevronDown: (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m4.5 6.4 3.5 3.5 3.5-3.5" />
    </svg>
  ),
  arrowUp: (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M8 12.6V3.4M4.2 7.2 8 3.4l3.8 3.8" />
    </svg>
  ),
  stop: (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <rect x="3" y="3" width="10" height="10" rx="2.2" />
    </svg>
  ),
  mic: (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="5.75" y="2.2" width="4.5" height="7.4" rx="2.25" />
      <path d="M3.6 7.8a4.4 4.4 0 0 0 8.8 0M8 12.2v1.8M5.8 14h4.4" />
    </svg>
  ),
  close: (
    <svg width="10.5" height="10.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <path d="M4.2 4.2l7.6 7.6M11.8 4.2l-7.6 7.6" />
    </svg>
  ),
  spark: (
    <svg width="13.5" height="13.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M8 2.2 9.4 6.6 13.8 8 9.4 9.4 8 13.8 6.6 9.4 2.2 8 6.6 6.6 8 2.2Z" />
    </svg>
  ),
  shield: (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M8 2.2 13 4.1v3.7c0 3-2.1 5.1-5 6-2.9-.9-5-3-5-6V4.1L8 2.2Z" />
    </svg>
  ),
  upload: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M8 10.8V3.2M4.8 6.4 8 3.2l3.2 3.2" />
      <path d="M2.8 11.4v1.1A1.5 1.5 0 0 0 4.3 14h7.4a1.5 1.5 0 0 0 1.5-1.5v-1.1" />
    </svg>
  ),
};

export function ChatComposer({
  value: controlledValue,
  defaultValue = '',
  onValueChange,
  onSubmit,
  onStop,
  status = 'ready',
  placeholder,
  disabled = false,
  autoFocus = false,
  maxHeight = 200,
  models = DEFAULT_CHAT_MODELS,
  model: controlledModel,
  defaultModel,
  onModelChange,
  approvalModes,
  approvalMode: controlledApprovalMode,
  defaultApprovalMode,
  onApprovalModeChange,
  attachments: controlledAttachments,
  defaultAttachments = [],
  onAttachmentsChange,
  allowAttachments = true,
  accept,
  maxAttachments = 8,
  voice = true,
  onVoiceChange,
  suggestions,
  submitOnSuggestion = false,
  commands,
  onCommand,
  actions,
  onAction,
  header,
  leadingActions,
  trailingActions,
  footerHint,
  labels: labelsProp,
  className,
  style,
}: ChatComposerProps) {
  const labels = useMemo(() => ({ ...DEFAULT_LABELS, ...labelsProp }), [labelsProp]);
  const resolvedPlaceholder = placeholder ?? labels.placeholder;
  const textareaId = useId();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragDepthRef = useRef(0);
  const recognitionRef = useRef<{ stop?: () => void } | null>(null);

  // Text value state
  const [internalValue, setInternalValue] = useState(defaultValue);
  const text = controlledValue ?? internalValue;
  const setText = useCallback(
    (next: string) => {
      if (controlledValue === undefined) setInternalValue(next);
      onValueChange?.(next);
    },
    [controlledValue, onValueChange],
  );

  // Model selection state
  const [internalModel, setInternalModel] = useState(defaultModel ?? models[0]?.id ?? '');
  const activeModelId = controlledModel ?? internalModel;
  const activeModel = models.find((m) => m.id === activeModelId) ?? models[0];
  const selectModel = useCallback(
    (id: string) => {
      if (controlledModel === undefined) setInternalModel(id);
      onModelChange?.(id);
    },
    [controlledModel, onModelChange],
  );

  // Approval mode selection state
  const [internalApproval, setInternalApproval] = useState(
    defaultApprovalMode ?? approvalModes?.[0]?.id ?? '',
  );
  const activeApprovalId = controlledApprovalMode ?? internalApproval;
  const activeApproval = approvalModes?.find((m) => m.id === activeApprovalId) ?? approvalModes?.[0];
  const selectApproval = useCallback(
    (id: string) => {
      if (controlledApprovalMode === undefined) setInternalApproval(id);
      onApprovalModeChange?.(id);
    },
    [controlledApprovalMode, onApprovalModeChange],
  );

  // Attachments state
  const [internalAttachments, setInternalAttachments] = useState<ChatComposerAttachment[]>(() => [
    ...defaultAttachments,
  ]);
  const attachments = controlledAttachments ?? internalAttachments;
  const setAttachments = useCallback(
    (next: ChatComposerAttachment[]) => {
      if (controlledAttachments === undefined) setInternalAttachments(next);
      onAttachmentsChange?.(next);
    },
    [controlledAttachments, onAttachmentsChange],
  );

  // Drag & voice states
  const [dragging, setDragging] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceUnavailable, setVoiceUnavailable] = useState(false);

  // Stop recognition on unmount
  useEffect(
    () => () => {
      const recognition = recognitionRef.current;
      recognitionRef.current = null;
      recognition?.stop?.();
    },
    [],
  );

  // Auto-grow textarea height
  useLayoutEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const nextHeight = Math.min(el.scrollHeight, maxHeight);
    el.style.height = `${Math.max(nextHeight, 24)}px`;
  }, [text, maxHeight]);

  const addFiles = useCallback(
    (fileList: FileList | File[]) => {
      const room = maxAttachments - attachments.length;
      if (!allowAttachments || disabled || room <= 0) return false;
      const specifiers = accept?.toLowerCase().split(',').map((entry) => entry.trim()).filter(Boolean) ?? [];
      const added: ChatComposerAttachment[] = Array.from(fileList)
        .filter((file) => {
          if (specifiers.length === 0) return true;
          const name = file.name.toLowerCase();
          const type = file.type.toLowerCase();
          return specifiers.some((specifier) => {
            if (specifier.startsWith('.')) return name.endsWith(specifier);
            if (specifier === 'image/*' || specifier === 'audio/*' || specifier === 'video/*') {
              return type.startsWith(specifier.slice(0, -1));
            }
            return type === specifier;
          });
        })
        .slice(0, room)
        .map((file, idx) => ({
          id: `${file.name}-${file.size}-${Date.now()}-${idx}`,
          name: file.name,
          size: file.size,
          mimeType: file.type,
          file,
        }));
      if (added.length === 0) return false;
      setAttachments([...attachments, ...added]);
      return true;
    },
    [accept, allowAttachments, disabled, maxAttachments, attachments, setAttachments],
  );

  const removeAttachment = useCallback(
    (id: string) => {
      setAttachments(attachments.filter((item) => item.id !== id));
    },
    [attachments, setAttachments],
  );

  const stopVoice = useCallback(() => {
    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    recognition?.stop?.();
    setListening(false);
    onVoiceChange?.(false);
  }, [onVoiceChange]);

  const isBusy = status === 'streaming' || status === 'submitted';
  const canSend = !!onSubmit && !disabled && !isBusy && (text.trim().length > 0 || attachments.length > 0);

  const triggerSubmit = useCallback(
    (overrideText?: string) => {
      const candidate = overrideText ?? text;
      const trimmed = candidate.trim();
      if (!onSubmit || disabled || isBusy) return;
      if (trimmed.length === 0 && attachments.length === 0) return;
      if (listening || recognitionRef.current) stopVoice();
      onSubmit({
        text: trimmed,
        attachments: [...attachments],
        modelId: activeModel?.id,
        approvalModeId: activeApproval?.id,
      });
      if (controlledValue === undefined && text) setText('');
      if (controlledAttachments === undefined && attachments.length) setAttachments([]);
    },
    [
      text,
      disabled,
      isBusy,
      attachments,
      listening,
      stopVoice,
      onSubmit,
      activeModel?.id,
      activeApproval?.id,
      controlledValue,
      controlledAttachments,
      setText,
      setAttachments,
    ],
  );

  const toggleVoice = useCallback(() => {
    if (disabled) return;
    if (listening) {
      stopVoice();
      return;
    }
    setVoiceUnavailable(false);
    if (onVoiceChange) {
      setListening(true);
      onVoiceChange(true);
      return;
    }

    // Attempt Web Speech API when available in browser
    const win = typeof window !== 'undefined' ? (window as unknown as Record<string, unknown>) : null;
    const SpeechRec = (win?.SpeechRecognition ?? win?.webkitSpeechRecognition) as
      | (new () => {
          lang: string;
          interimResults: boolean;
          onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
          onerror: (() => void) | null;
          onend: (() => void) | null;
          start: () => void;
          stop: () => void;
        })
      | undefined;

    if (SpeechRec) {
      try {
        const rec = new SpeechRec();
        rec.lang = 'en-US';
        rec.interimResults = false;
        rec.onresult = (event) => {
          if (recognitionRef.current !== rec) return;
          const transcript = event.results?.[0]?.[0]?.transcript?.trim();
          if (transcript) {
            const draft = textareaRef.current?.value.trimEnd() ?? '';
            setText(draft ? `${draft} ${transcript}` : transcript);
          }
        };
        const finish = (unavailable: boolean) => {
          if (recognitionRef.current !== rec) return;
          recognitionRef.current = null;
          setListening(false);
          if (unavailable) setVoiceUnavailable(true);
        };
        rec.onerror = () => finish(true);
        rec.onend = () => finish(false);
        recognitionRef.current = rec;
        setListening(true);
        rec.start();
        return;
      } catch {
        recognitionRef.current = null;
        setListening(false);
      }
    }

    setVoiceUnavailable(true);
  }, [disabled, listening, onVoiceChange, stopVoice, setText]);

  const [commandDismissed, setCommandDismissed] = useState(false);
  const [commandIndex, setCommandIndex] = useState(0);

  const slashMatch = useMemo(() => {
    if (!commands?.length || disabled) return null;
    const m = /^\/([^\s]*)$/.exec(text);
    return m ? m[1].toLowerCase() : null;
  }, [commands, disabled, text]);

  const filteredCommands = useMemo(() => {
    if (slashMatch === null || !commands?.length) return [];
    if (!slashMatch) return [...commands];
    return commands.filter(
      (cmd) =>
        cmd.value.toLowerCase().includes(slashMatch) ||
        cmd.label.toLowerCase().includes(slashMatch) ||
        (cmd.description?.toLowerCase().includes(slashMatch) ?? false),
    );
  }, [commands, slashMatch]);

  const showSlashMenu = slashMatch !== null && !commandDismissed && filteredCommands.length > 0;

  useEffect(() => {
    setCommandDismissed(false);
    setCommandIndex(0);
  }, [slashMatch]);

  const selectCommand = useCallback(
    (cmd: ChatComposerCommand) => {
      setText(`/${cmd.value} `);
      setCommandDismissed(true);
      onCommand?.(cmd);
      requestAnimationFrame(() => textareaRef.current?.focus());
    },
    [onCommand, setText],
  );

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (showSlashMenu && !event.nativeEvent.isComposing) {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setCommandIndex((cur) => (cur + 1) % filteredCommands.length);
        return;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        setCommandIndex((cur) => (cur - 1 + filteredCommands.length) % filteredCommands.length);
        return;
      }
      if (event.key === 'Tab' || (event.key === 'Enter' && !event.shiftKey)) {
        event.preventDefault();
        const chosen = filteredCommands[Math.min(commandIndex, filteredCommands.length - 1)];
        if (chosen) selectCommand(chosen);
        return;
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        setCommandDismissed(true);
        return;
      }
    }
    if (onSubmit && event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      if (canSend) triggerSubmit();
    } else if (event.key === 'Escape' && listening) {
      event.preventDefault();
      stopVoice();
    }
  };

  const handlePaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    const files = event.clipboardData?.files;
    if (files?.length && addFiles(files)) event.preventDefault();
  };

  const handleDragEnter = (event: DragEvent<HTMLFormElement>) => {
    if (!allowAttachments || disabled) return;
    event.preventDefault();
    dragDepthRef.current += 1;
    setDragging(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLFormElement>) => {
    if (!allowAttachments || disabled) return;
    event.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) setDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLFormElement>) => {
    if (!allowAttachments || disabled) return;
    event.preventDefault();
    dragDepthRef.current = 0;
    setDragging(false);
    if (event.dataTransfer?.files?.length) {
      addFiles(event.dataTransfer.files);
    }
  };

  const modelMenuItems: DropdownMenuItem[] = useMemo(
    () =>
      models.map((item) => ({
        type: 'radio' as const,
        label: item.name,
        description: item.description,
        shortcut: item.badge,
        checked: item.id === activeModel?.id,
        onSelect: () => selectModel(item.id),
      })),
    [models, activeModel?.id, selectModel],
  );

  const approvalMenuItems: DropdownMenuItem[] = useMemo(
    () =>
      (approvalModes ?? []).map((mode) => ({
        type: 'radio' as const,
        label: mode.label,
        description: mode.description,
        checked: mode.id === activeApproval?.id,
        onSelect: () => selectApproval(mode.id),
      })),
    [approvalModes, activeApproval?.id, selectApproval],
  );

  const actionMenuItems: DropdownMenuItem[] = useMemo(() => {
    const items: DropdownMenuItem[] = (actions ?? []).map((action) => ({
      label: action.label,
      description: action.description,
      icon: action.icon,
      onSelect: () => onAction?.(action.value),
    }));
    if (allowAttachments && items.length > 0) {
      items.push({
        label: labels.attach,
        icon: Icons.upload,
        divider: true,
        disabled: attachments.length >= maxAttachments,
        onSelect: () => fileInputRef.current?.click(),
      });
    }
    return items;
  }, [actions, allowAttachments, attachments.length, labels.attach, maxAttachments, onAction]);

  return (
    <>
      <style href="biu-chat-composer-v1" precedence="default">
        {css}
      </style>
      <div
        data-biu="chat-composer-wrap"
        data-slot="chat-composer"
        className={className}
        style={style}
      >
        {showSlashMenu && (
          <div data-biu="cc-slash-menu" role="listbox" aria-label="Slash commands">
            {filteredCommands.map((cmd, idx) => {
              const isSelected = idx === Math.min(commandIndex, filteredCommands.length - 1);
              return (
                <button
                  key={cmd.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  data-biu="cc-slash-item"
                  data-active={isSelected ? '' : undefined}
                  onMouseEnter={() => setCommandIndex(idx)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    selectCommand(cmd);
                  }}
                >
                  {cmd.icon && <span data-biu="cc-slash-icon" aria-hidden="true">{cmd.icon}</span>}
                  <span data-biu="cc-slash-copy">
                    <span data-biu="cc-slash-head">
                      <span data-biu="cc-slash-cmd">/{cmd.value}</span>
                      <span data-biu="cc-slash-label">{cmd.label}</span>
                    </span>
                    {cmd.description && <span data-biu="cc-slash-desc">{cmd.description}</span>}
                  </span>
                  {cmd.shortcut && <kbd data-biu="cc-slash-key">{cmd.shortcut}</kbd>}
                </button>
              );
            })}
          </div>
        )}
        <form
          data-biu="chat-composer"
          data-status={status}
          data-disabled={disabled || undefined}
          data-dragging={dragging || undefined}
          data-listening={listening || undefined}
          onSubmit={(event) => {
            event.preventDefault();
            if (status === 'streaming') onStop?.();
            else if (canSend) triggerSubmit();
          }}
          onDragEnter={handleDragEnter}
          onDragOver={(e) => {
            if (allowAttachments && !disabled) e.preventDefault();
          }}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          {dragging && (
            <div data-biu="cc-drop-overlay" aria-live="polite">
              {Icons.upload}
              <span>{labels.dropHint}</span>
            </div>
          )}

          {header && <div data-biu="cc-header">{header}</div>}

          {attachments.length > 0 && (
            <div data-biu="cc-attachments" role="list" aria-label="Attachments">
              {attachments.map((att) => (
                <div key={att.id} data-biu="cc-file" role="listitem">
                  <AttachmentPreview {...att} />
                  <span data-biu="cc-file-meta">
                    <span data-biu="cc-file-name">{att.name}</span>
                    {att.size != null && (
                      <span data-biu="cc-file-size">{formatBytes(att.size)}</span>
                    )}
                  </span>
                  <button
                    type="button"
                    data-biu="cc-file-remove"
                    aria-label={labels.removeAttachment(att.name)}
                    disabled={disabled}
                    onClick={() => removeAttachment(att.id)}
                  >
                    {Icons.close}
                  </button>
                </div>
              ))}
            </div>
          )}

          <div
            data-biu="cc-input-area"
            onClick={(e) => {
              if (e.target === e.currentTarget) textareaRef.current?.focus();
            }}
          >
            <textarea
              ref={textareaRef}
              id={textareaId}
              data-biu="cc-textarea"
              rows={1}
              value={text}
              disabled={disabled}
              autoFocus={autoFocus}
              placeholder={resolvedPlaceholder}
              aria-label={resolvedPlaceholder}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={handleKeyDown}
              onPaste={handlePaste}
            />
          </div>

          <div data-biu="cc-toolbar">
            <div data-biu="cc-toolbar-left">
              {(allowAttachments || actionMenuItems.length > 0) && (
                <>
                  {allowAttachments && (
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      accept={accept}
                      tabIndex={-1}
                      aria-hidden="true"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        if (e.target.files) addFiles(e.target.files);
                        e.target.value = '';
                      }}
                    />
                  )}
                  {actionMenuItems.length > 0 ? (
                    <DropdownMenu
                      align="start"
                      side="top"
                      style={{ width: 244 }}
                      items={actionMenuItems}
                      trigger={
                        <button
                          type="button"
                          data-biu="cc-icon-btn"
                          aria-label={labels.attach}
                          disabled={disabled}
                        >
                          {Icons.plus}
                        </button>
                      }
                    />
                  ) : (
                    <Tooltip
                      side="top"
                      trigger={
                        <button
                          type="button"
                          data-biu="cc-icon-btn"
                          aria-label={labels.attach}
                          disabled={disabled || attachments.length >= maxAttachments}
                          onClick={() => fileInputRef.current?.click()}
                        >
                          {Icons.plus}
                        </button>
                      }
                    >
                      {labels.attach}
                    </Tooltip>
                  )}
                </>
              )}

              {models.length > 0 && activeModel && (
                <DropdownMenu
                  align="start"
                  side="top"
                  style={{ width: 252 }}
                  items={modelMenuItems}
                  trigger={
                    <button
                      type="button"
                      data-biu="cc-picker"
                      aria-label={labels.selectModel}
                      disabled={disabled}
                    >
                      <span data-biu="cc-picker-icon" aria-hidden="true">
                        {activeModel.icon ?? Icons.spark}
                      </span>
                      <span data-biu="cc-picker-label">{activeModel.name}</span>
                      <span data-biu="cc-picker-chev" aria-hidden="true">
                        {Icons.chevronDown}
                      </span>
                    </button>
                  }
                />
              )}

              {approvalModes && approvalModes.length > 0 && activeApproval && (
                <DropdownMenu
                  align="start"
                  side="top"
                  style={{ width: 248 }}
                  items={approvalMenuItems}
                  trigger={
                    <button
                      type="button"
                      data-biu="cc-picker"
                      data-tone={activeApproval.tone ?? 'neutral'}
                      aria-label={labels.selectApproval}
                      disabled={disabled}
                    >
                      <span data-biu="cc-approval-dot" aria-hidden="true" />
                      <span data-biu="cc-picker-label">{activeApproval.label}</span>
                      <span data-biu="cc-picker-chev" aria-hidden="true">
                        {Icons.chevronDown}
                      </span>
                    </button>
                  }
                />
              )}

              {leadingActions}
            </div>

            <div data-biu="cc-toolbar-right">
              {trailingActions}

              {voice && (
                <Tooltip
                  side="top"
                  trigger={
                    <button
                      type="button"
                      data-biu="cc-icon-btn"
                      data-voice=""
                      data-listening={listening || undefined}
                      aria-label={listening ? labels.voiceStop : labels.voiceStart}
                      aria-pressed={listening}
                      disabled={disabled}
                      onClick={toggleVoice}
                    >
                      {listening ? (
                        <span data-biu="cc-wave" aria-hidden="true">
                          <i />
                          <i />
                          <i />
                          <i />
                        </span>
                      ) : (
                        Icons.mic
                      )}
                    </button>
                  }
                >
                  {listening ? labels.voiceStop : labels.voiceStart}
                </Tooltip>
              )}

              {status === 'streaming' ? (
                <Tooltip
                  side="top"
                  trigger={
                    <button
                      type="button"
                      data-biu="cc-submit"
                      data-kind="stop"
                      aria-label={labels.stop}
                      onClick={() => onStop?.()}
                    >
                      {Icons.stop}
                    </button>
                  }
                >
                  {labels.stop}
                </Tooltip>
              ) : (
                <button
                  type="submit"
                  data-biu="cc-submit"
                  data-kind={status === 'submitted' ? 'pending' : 'send'}
                  aria-label={status === 'submitted' ? labels.submitting : labels.send}
                  disabled={!canSend}
                >
                  {status === 'submitted' ? (
                    <span data-biu="cc-spinner" aria-hidden="true" />
                  ) : (
                    Icons.arrowUp
                  )}
                </button>
              )}
            </div>
          </div>
        </form>

        {voice && voiceUnavailable && (
          <div data-biu="cc-hint" role="status">{labels.voiceUnavailable ?? DEFAULT_LABELS.voiceUnavailable}</div>
        )}

        {suggestions && suggestions.length > 0 && (
          <div data-biu="cc-suggestions" role="group" aria-label="Prompt suggestions">
            {suggestions.map((item) => (
              <button
                key={item.id}
                type="button"
                data-biu="cc-suggestion"
                disabled={disabled || isBusy || (submitOnSuggestion && !onSubmit)}
                onClick={() => {
                  if (submitOnSuggestion) {
                    triggerSubmit(item.prompt);
                  } else {
                    setText(item.prompt);
                    textareaRef.current?.focus();
                  }
                }}
              >
                {item.icon && (
                  <span data-biu="cc-suggestion-icon" aria-hidden="true">
                    {item.icon}
                  </span>
                )}
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        )}

        {footerHint && <div data-biu="cc-hint">{footerHint}</div>}
      </div>
    </>
  );
}

const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;

@layer components.biu-tokens {
  [data-biu="chat-composer-wrap"] {
    --cc-bg: #ffffff;
    --cc-ink: rgba(15, 23, 42, .9);
    --cc-muted: rgba(15, 23, 42, .62);
    --cc-faint: var(--biu-color-supporting, rgba(15, 23, 42, .60));
    --cc-border: rgba(15, 23, 42, .11);
    --cc-border-focus: rgba(15, 23, 42, .22);
    --cc-hover: rgba(15, 23, 42, .05);
    --cc-chip-bg: rgba(15, 23, 42, .04);
    --cc-accent: #0070d6;
    --cc-submit-bg: #111827;
    --cc-submit-fg: #ffffff;
    --cc-shadow: 0 1px 2px rgba(15, 23, 42, .04), 0 6px 20px -12px rgba(15, 23, 42, .14);
    --cc-shadow-focus: 0 0 0 3px rgba(0, 112, 214, .11), 0 6px 22px -12px rgba(15, 23, 42, .18);
  }
}

@layer components.biu-base {
  [data-biu="chat-composer-wrap"] {
    width: 100%;
    display: grid;
    gap: 10px;
    font-family: var(--biu-font-sans, Inter, system-ui, sans-serif);
    color: var(--cc-ink);
  }

  [data-biu="chat-composer"] {
    position: relative;
    display: flex;
    flex-direction: column;
    border-radius: 20px;
    background: var(--cc-bg);
    border: 1px solid var(--cc-border);
    box-shadow: var(--cc-shadow);
    transition: border-color 160ms ease, box-shadow 180ms ease;
  }
  [data-biu="chat-composer"]:focus-within {
    border-color: var(--cc-border-focus);
    box-shadow: var(--cc-shadow-focus);
  }
  [data-biu="chat-composer"][data-dragging] {
    border-color: var(--cc-accent);
    box-shadow: 0 0 0 3px rgba(0, 112, 214, .16);
  }
  [data-biu="chat-composer"][data-status="streaming"],
  [data-biu="chat-composer"][data-status="submitted"] {
    border-color: rgba(0, 112, 214, .34);
    animation: biu-cc-streaming 2s ease-in-out infinite;
  }
  @keyframes biu-cc-streaming {
    0%, 100% { box-shadow: var(--cc-shadow), 0 0 0 0 rgba(0, 112, 214, .14); }
    50% { box-shadow: var(--cc-shadow), 0 0 0 3px rgba(0, 112, 214, .11); }
  }
  [data-biu="chat-composer"][data-disabled] {
    opacity: .62;
  }

  [data-biu="cc-drop-overlay"] {
    position: absolute;
    inset: 4px;
    z-index: 6;
    border-radius: 16px;
    border: 1.5px dashed var(--cc-accent);
    background: rgba(255, 255, 255, .92);
    color: var(--cc-accent);
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    font-size: 13px;
    font-weight: 540;
    pointer-events: none;
  }

  [data-biu="cc-header"] {
    padding: 8px 12px;
    border-bottom: 1px solid var(--cc-border);
    border-radius: 20px 20px 0 0;
    background: var(--cc-chip-bg);
    font-size: 12.5px;
    line-height: 18px;
  }

  [data-biu="cc-attachments"] {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding: 10px 12px 2px;
  }
  [data-biu="cc-file"] {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    max-width: 220px;
    height: 36px;
    padding: 4px 6px 4px 5px;
    box-sizing: border-box;
    border-radius: 10px;
    background: var(--cc-chip-bg);
    border: 1px solid var(--cc-border);
    animation: biu-cc-chip-in 200ms var(--biu-ease-pop, cubic-bezier(.2, 1.35, .4, 1)) both;
    transition: border-color 140ms ease, transform 140ms var(--biu-ease-out, cubic-bezier(.22, 1, .36, 1));
  }
  [data-biu="cc-file"]:hover {
    border-color: var(--biu-color-border-strong, rgba(15, 23, 42, .18));
  }
  @keyframes biu-cc-chip-in {
    from { opacity: 0; transform: translateY(3px) scale(.92); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }
  [data-biu="cc-file-thumb"] {
    width: 26px;
    height: 26px;
    border-radius: 6px;
    object-fit: cover;
    flex: none;
  }
  [data-biu="cc-file-ext"] {
    width: 26px;
    height: 26px;
    border-radius: 6px;
    background: var(--cc-bg);
    border: 1px solid var(--cc-border);
    color: var(--cc-muted);
    font-size: 9px;
    font-weight: 640;
    letter-spacing: .02em;
    display: inline-grid;
    place-items: center;
    flex: none;
  }
  [data-biu="cc-file-meta"] {
    min-width: 0;
    display: grid;
    gap: 1px;
  }
  [data-biu="cc-file-name"] {
    font-size: 12px;
    line-height: 14px;
    font-weight: 500;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  [data-biu="cc-file-size"] {
    font-size: 10.5px;
    line-height: 12px;
    color: var(--cc-faint);
    font-variant-numeric: tabular-nums;
  }
  [data-biu="cc-file-remove"] {
    flex: none;
    width: 20px;
    height: 20px;
    padding: 0;
    margin: 0;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: var(--cc-muted);
    display: inline-grid;
    place-items: center;
    line-height: 0;
    cursor: pointer;
    transition: background-color 130ms ease, color 130ms ease;
  }
  [data-biu="cc-file-remove"]:hover {
    background: var(--cc-hover);
    color: var(--cc-ink);
  }

  [data-biu="cc-input-area"] {
    padding: 13px 16px 6px;
    cursor: text;
  }
  [data-biu="cc-textarea"] {
    display: block;
    width: 100%;
    min-height: 24px;
    padding: 0;
    margin: 0;
    border: 0;
    outline: 0;
    resize: none;
    background: transparent;
    color: var(--cc-ink);
    font: inherit;
    font-size: 14px;
    line-height: 22px;
    overflow-y: auto;
    scrollbar-width: thin;
    scrollbar-color: rgba(128, 128, 128, .24) transparent;
  }
  [data-biu="cc-textarea"]::-webkit-scrollbar {
    width: 4px;
  }
  [data-biu="cc-textarea"]::-webkit-scrollbar-thumb {
    border-radius: 999px;
    background: rgba(128, 128, 128, .26);
  }
  [data-biu="cc-textarea"]::placeholder {
    color: var(--cc-faint);
  }

  [data-biu="cc-toolbar"] {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px;
    padding: 6px 10px 10px;
  }
  [data-biu="cc-toolbar-left"],
  [data-biu="cc-toolbar-right"] {
    display: inline-flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px;
  }

  [data-biu="cc-icon-btn"] {
    flex: none;
    box-sizing: border-box;
    width: 30px;
    height: 30px;
    padding: 0;
    margin: 0;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: var(--cc-muted);
    display: inline-grid;
    place-items: center;
    line-height: 0;
    cursor: pointer;
    transition: background-color 140ms ease, color 140ms ease;
  }
  [data-biu="cc-icon-btn"]:hover:not(:disabled) {
    background: var(--cc-hover);
    color: var(--cc-ink);
  }
  [data-biu="cc-icon-btn"]:active:not(:disabled),
  [data-biu="cc-picker"]:active:not(:disabled) {
    transform: scale(.95);
  }
  [data-biu="cc-icon-btn"]:disabled {
    opacity: .38;
    cursor: not-allowed;
  }
  [data-biu="cc-icon-btn"][data-listening] {
    background: rgba(220, 38, 38, .12);
    color: #dc2626;
  }

  [data-biu="cc-picker"] {
    height: 30px;
    padding: 0 9px;
    margin: 0;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: var(--cc-muted);
    font: inherit;
    font-size: 12.5px;
    line-height: 18px;
    font-weight: 500;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    cursor: pointer;
    transition: background-color 140ms ease, color 140ms ease;
  }
  [data-biu="cc-picker"]:hover:not(:disabled) {
    background: var(--cc-hover);
    color: var(--cc-ink);
  }
  [data-biu="cc-picker"]:disabled {
    opacity: .45;
    cursor: not-allowed;
  }
  [data-biu="cc-picker-icon"],
  [data-biu="cc-picker-chev"] {
    display: inline-grid;
    place-items: center;
    line-height: 0;
    flex: none;
  }
  [data-biu="cc-picker-chev"] {
    opacity: .62;
  }
  [data-biu="cc-picker-label"] {
    white-space: nowrap;
  }

  [data-biu="cc-approval-dot"] {
    width: 7px;
    height: 7px;
    border-radius: 999px;
    background: currentColor;
    opacity: .55;
    flex: none;
  }
  [data-biu="cc-picker"][data-tone="info"] [data-biu="cc-approval-dot"] {
    background: #0070d6;
    opacity: 1;
  }
  [data-biu="cc-picker"][data-tone="warning"] [data-biu="cc-approval-dot"] {
    background: #d97706;
    opacity: 1;
  }
  [data-biu="cc-picker"][data-tone="danger"] [data-biu="cc-approval-dot"] {
    background: #dc2626;
    opacity: 1;
  }

  [data-biu="cc-wave"] {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    height: 14px;
  }
  [data-biu="cc-wave"] i {
    display: block;
    width: 2px;
    height: 6px;
    border-radius: 99px;
    background: currentColor;
    animation: biu-cc-wave 760ms ease-in-out infinite;
  }
  [data-biu="cc-wave"] i:nth-child(2) {
    animation-delay: 120ms;
  }
  [data-biu="cc-wave"] i:nth-child(3) {
    animation-delay: 240ms;
  }
  [data-biu="cc-wave"] i:nth-child(4) {
    animation-delay: 360ms;
  }
  @keyframes biu-cc-wave {
    0%, 100% {
      height: 4px;
    }
    50% {
      height: 13px;
    }
  }

  [data-biu="cc-submit"] {
    flex: none;
    box-sizing: border-box;
    width: 32px;
    height: 32px;
    padding: 0;
    margin: 0;
    border: 0;
    border-radius: 999px;
    background: var(--cc-submit-bg);
    color: var(--cc-submit-fg);
    display: inline-grid;
    place-items: center;
    line-height: 0;
    cursor: pointer;
    transition: transform 140ms cubic-bezier(.22, 1, .36, 1), opacity 140ms ease, background-color 140ms ease;
  }
  [data-biu="cc-submit"]:active:not(:disabled) {
    transform: scale(.93);
  }
  [data-biu="cc-submit"]:disabled {
    opacity: .22;
    cursor: not-allowed;
  }
  [data-biu="cc-spinner"] {
    width: 14px;
    height: 14px;
    border-radius: 999px;
    border: 1.8px solid currentColor;
    border-top-color: transparent;
    animation: biu-cc-spin 700ms linear infinite;
  }
  @keyframes biu-cc-spin {
    to {
      transform: rotate(360deg);
    }
  }

  [data-biu="cc-suggestions"] {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  [data-biu="cc-suggestion"] {
    height: 30px;
    padding: 0 11px;
    margin: 0;
    border: 1px solid var(--cc-border);
    border-radius: 999px;
    background: var(--cc-bg);
    color: var(--cc-muted);
    font: inherit;
    font-size: 12px;
    line-height: 16px;
    font-weight: 480;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    cursor: pointer;
    transition: background-color 140ms ease, color 140ms ease, border-color 140ms ease;
  }
  [data-biu="cc-suggestion"]:hover:not(:disabled) {
    background: var(--cc-chip-bg);
    border-color: var(--cc-border-focus);
    color: var(--cc-ink);
  }
  [data-biu="cc-suggestion"]:disabled {
    opacity: .45;
    cursor: not-allowed;
  }
  [data-biu="cc-suggestion-icon"] {
    display: inline-grid;
    place-items: center;
    line-height: 0;
    opacity: .72;
  }

  [data-biu="cc-hint"] {
    font-size: 11.5px;
    line-height: 16px;
    color: var(--cc-faint);
    text-align: center;
  }

  [data-biu="chat-composer-wrap"] {
    position: relative;
  }
  [data-biu="cc-slash-menu"] {
    position: absolute;
    left: 0;
    right: 0;
    bottom: calc(100% + 8px);
    z-index: 40;
    padding: 5px;
    border-radius: 14px;
    border: 1px solid var(--cc-border);
    background: var(--cc-bg);
    box-shadow: var(--cc-shadow);
    display: grid;
    gap: 2px;
    max-height: 240px;
    overflow-y: auto;
  }
  [data-biu="cc-slash-item"] {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 7px 9px;
    border: 0;
    border-radius: 9px;
    background: transparent;
    color: var(--cc-ink);
    font: inherit;
    text-align: left;
    cursor: pointer;
    transition: background 110ms ease;
  }
  [data-biu="cc-slash-item"][data-active],
  [data-biu="cc-slash-item"]:hover {
    background: var(--cc-hover);
  }
  [data-biu="cc-slash-icon"] {
    width: 24px;
    height: 24px;
    flex: none;
    border-radius: 7px;
    background: var(--cc-chip-bg);
    color: var(--cc-muted);
    display: grid;
    place-items: center;
  }
  [data-biu="cc-slash-icon"] svg {
    width: 14px;
    height: 14px;
  }
  [data-biu="cc-slash-copy"] {
    flex: 1;
    min-width: 0;
    display: grid;
    gap: 1px;
  }
  [data-biu="cc-slash-head"] {
    display: flex;
    align-items: baseline;
    gap: 6px;
  }
  [data-biu="cc-slash-cmd"] {
    font: 600 12.5px/1.3 var(--biu-font-mono, ui-monospace, monospace);
    color: var(--cc-ink);
  }
  [data-biu="cc-slash-label"] {
    font-size: 12px;
    color: var(--cc-muted);
  }
  [data-biu="cc-slash-desc"] {
    font-size: 11.5px;
    color: var(--cc-muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  [data-biu="cc-slash-key"] {
    flex: none;
    padding: 1px 6px;
    border-radius: 5px;
    border: 1px solid var(--cc-border);
    font: 500 10.5px/16px var(--biu-font-mono, ui-monospace, monospace);
    color: var(--cc-muted);
  }

  [data-biu="chat-composer-wrap"] button:focus-visible {
    outline: 2px solid var(--biu-color-focus, rgba(0, 112, 214, .65));
    outline-offset: 2px;
  }
}

@layer components.biu-appearance {
  html[data-appearance="dark"] [data-biu="chat-composer-wrap"] {
    --cc-bg: #17181c;
    --cc-ink: rgba(248, 250, 252, .92);
    --cc-muted: rgba(248, 250, 252, .64);
    --cc-faint: rgba(248, 250, 252, .60);
    --cc-border: rgba(255, 255, 255, .11);
    --cc-border-focus: rgba(255, 255, 255, .24);
    --cc-hover: rgba(255, 255, 255, .07);
    --cc-chip-bg: rgba(255, 255, 255, .05);
    --cc-submit-bg: #f8fafc;
    --cc-submit-fg: #0f172a;
    --cc-shadow: 0 2px 6px rgba(0, 0, 0, .28), 0 10px 26px -12px rgba(0, 0, 0, .48);
    --cc-shadow-focus: 0 0 0 3px rgba(56, 189, 248, .18), 0 10px 26px -12px rgba(0, 0, 0, .55);
  }
  html[data-appearance="dark"] [data-biu="cc-drop-overlay"] {
    background: rgba(23, 24, 28, .92);
  }
}

@layer components.biu-theme {
  html[data-biu-theme="comic"] [data-biu="chat-composer"],
  html[data-biu-theme="comic"] [data-biu="cc-slash-menu"] {
    border: 2px solid #171717;
    box-shadow: 3px 3px 0 #171717;
  }
  html[data-biu-theme="comic"][data-appearance="dark"] [data-biu="chat-composer"],
  html[data-biu-theme="comic"][data-appearance="dark"] [data-biu="cc-slash-menu"] {
    border-color: #f5edc8;
    box-shadow: 3px 3px 0 #f5edc8;
  }
}

@media (prefers-reduced-motion: reduce) {
  [data-biu="cc-wave"] i,
  [data-biu="cc-spinner"],
  [data-biu="chat-composer"][data-status="streaming"],
  [data-biu="chat-composer"][data-status="submitted"],
  [data-biu="cc-file"] {
    animation: none !important;
  }
}
`;
