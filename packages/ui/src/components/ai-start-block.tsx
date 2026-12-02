'use client';
import React, { useRef, useState, type CSSProperties } from 'react';
import { ChatComposer, type ChatComposerAttachment, type ChatComposerSubmitPayload } from './chat-composer';
import { DEFAULT_MODEL_OPTIONS, ModelPicker } from './model-picker';

export type AiStartTemplate = {
  /** Unique identifier of the starter prompt template. */
  id: string;
  /** Short category eyebrow shown above the card title. */
  category: string;
  /** Concise prompt template title. */
  title: string;
  /** Supporting description of what the workflow produces. */
  description: string;
  /** Full prompt text injected into the composer when clicked. */
  prompt: string;
};

export type AiStartBlockProps = {
  /** Primary greeting headline rendered above the composer. */
  greeting?: string;
  /** Optional supporting copy under the greeting. */
  subtitle?: string;
  /** Compact eyebrow pill rendered above the headline. */
  badge?: string;
  /** Clickable starter workflow cards that prefill the prompt composer. */
  templates?: readonly AiStartTemplate[];
  /** Toggleable workspace context chips attached to the prompt. */
  quickContexts?: readonly string[];
  /** Initial selected model id for the integrated `ModelPicker`. */
  defaultModel?: string;
  /** Handles a prompt and any attached files. Return false or reject to leave the draft available for retry. */
  onSubmitPrompt?: (payload: { prompt: string; modelId: string; contexts: string[]; attachments: ChatComposerAttachment[] }) => boolean | void | Promise<boolean | void>;
  /** Heading tag level for semantic document outlines (`'h1'`, `'h2'`, or `'h3'`). Defaults to `'h2'`. */
  headingAs?: 'h1' | 'h2' | 'h3';
  /** Additional CSS class name applied to the block root. */
  className?: string;
  /** Inline style overrides applied to the block root. */
  style?: CSSProperties;
};

export const DEFAULT_AI_START_TEMPLATES: readonly AiStartTemplate[] = [
  {
    id: 'audit-perf',
    category: 'Diagnostics',
    title: 'Trace checkout p95 spikes',
    description: 'Inspect slow SQL spans and propose an index or caching fix.',
    prompt: 'Analyze the last 24h checkout traces, identify the top 3 p95 bottlenecks, and draft a minimal PR plan.',
  },
  {
    id: 'ui-refactor',
    category: 'Design System',
    title: 'Migrate view to BIU tokens',
    description: 'Strip hardcoded colors and enforce Light/Dark AA contrast.',
    prompt: 'Audit this workspace screen against DESIGN.md rules, replace hardcoded hex values with --biu-* tokens, and verify contrast.',
  },
  {
    id: 'eval-suite',
    category: 'Quality',
    title: 'Generate golden eval cases',
    description: 'Turn recent edge-case regressions into reproducible rubric tests.',
    prompt: 'Create 10 golden evaluation test cases covering tool timeouts, empty search results, and citation grounding.',
  },
  {
    id: 'release-notes',
    category: 'Shipping',
    title: 'Draft structured changelog',
    description: 'Summarize merged commits into user-facing highlights and migration steps.',
    prompt: 'Summarize commits since the last tag into concise changelog sections grouped by New, Improved, and Fixed.',
  },
];

const DEFAULT_CONTEXTS = ['Codebase', 'DESIGN.md', 'Prod Traces', 'Eval Dataset'] as const;

const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
@layer components.biu-base {
  [data-biu="ai-start"] {
    --biu-as-bg: var(--biu-color-canvas, #f8f8f7);
    --biu-as-card: var(--biu-color-surface, #ffffff);
    --biu-as-border: var(--biu-color-border, rgba(20, 20, 22, 0.1));
    --biu-as-text: var(--biu-color-text, rgba(20, 20, 22, 0.92));
    --biu-as-muted: var(--biu-color-supporting, rgba(20, 20, 22, 0.58));
    width: 100%;
    min-height: 540px;
    padding: 44px 24px;
    background: var(--biu-as-bg);
    color: var(--biu-as-text);
    font-family: var(--biu-font-sans, Inter, InterVariable, ui-sans-serif, system-ui, sans-serif);
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
  }
  [data-biu="ai-start"] * {
    box-sizing: border-box;
  }
  [data-biu="ai-start-inner"] {
    width: 100%;
    max-width: 760px;
    display: flex;
    flex-direction: column;
    gap: 22px;
  }
  [data-biu="ai-start-head"] {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 8px;
  }
  [data-biu="ai-start-eyebrow"] {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 10px;
    border-radius: 999px;
    border: 1px solid var(--biu-as-border);
    background: var(--biu-as-card);
    font-size: 11.5px;
    font-weight: 580;
    color: var(--biu-as-muted);
  }
  [data-biu="ai-start-title"] {
    margin: 0;
    font-size: clamp(24px, 3vw, 32px);
    line-height: 1.15;
    font-weight: 700;
    letter-spacing: -0.028em;
  }
  [data-biu="ai-start-sub"] {
    margin: 0;
    max-width: 520px;
    font-size: 14px;
    line-height: 1.55;
    color: var(--biu-as-muted);
  }
  [data-biu="ai-start-bar"] {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }
  [data-biu="ai-start-contexts"] {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  [data-biu="ai-start-chip"] {
    border: 1px solid var(--biu-as-border);
    background: var(--biu-as-card);
    color: var(--biu-as-muted);
    border-radius: 999px;
    padding: 5px 10px;
    font-family: inherit;
    font-weight: 540;
    font-size: 12px;
    line-height: 1;
    cursor: pointer;
    transition: background-color 140ms ease, color 140ms ease, border-color 140ms ease;
  }
  [data-biu="ai-start-chip"][data-active] {
    background: #18181b;
    border-color: #18181b;
    color: #ffffff;
  }
  [data-biu="ai-start-grid"] {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }
  @media (max-width: 640px) {
    [data-biu="ai-start-grid"] {
      grid-template-columns: minmax(0, 1fr);
    }
  }
  [data-biu="ai-start-tpl"] {
    border: 1px solid var(--biu-as-border);
    border-radius: 14px;
    background: var(--biu-as-card);
    color: inherit;
    padding: 14px 15px;
    text-align: left;
    display: flex;
    flex-direction: column;
    gap: 4px;
    cursor: pointer;
    transition: border-color 140ms ease, transform 120ms ease;
  }
  [data-biu="ai-start-tpl"]:hover {
    border-color: rgba(20, 20, 22, 0.28);
    transform: translateY(-1px);
  }
  [data-biu="ai-start-tpl-cat"] {
    font-size: 10.5px;
    font-weight: 650;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: var(--biu-as-muted);
  }
  [data-biu="ai-start-tpl-title"] {
    font-size: 13.5px;
    font-weight: 620;
  }
  [data-biu="ai-start-tpl-desc"] {
    font-size: 12px;
    line-height: 1.45;
    color: var(--biu-as-muted);
  }
  [data-biu="ai-start-status"] {
    padding: 10px 14px;
    border-radius: 12px;
    border: 1px solid var(--biu-as-border);
    background: var(--biu-as-card);
    font-size: 12.5px;
    color: var(--biu-as-muted);
  }
  html[data-appearance="dark"] [data-biu="ai-start"] {
    --biu-as-bg: #141416;
    --biu-as-card: #1d1d20;
    --biu-as-border: rgba(255, 255, 255, 0.11);
    --biu-as-text: rgba(255, 255, 255, 0.92);
    --biu-as-muted: rgba(255, 255, 255, 0.58);
  }
  html[data-appearance="dark"] [data-biu="ai-start-chip"][data-active] {
    background: #f4f4f5;
    border-color: #f4f4f5;
    color: #141416;
  }
  html[data-appearance="dark"] [data-biu="ai-start-tpl"]:hover {
    border-color: rgba(255, 255, 255, 0.28);
  }
}
`;

export function AiStartBlock({
  greeting = 'What should we ship next?',
  subtitle = 'Attach live workspace context, pick a reasoning model, or launch from a verified prompt workflow.',
  badge = 'Workspace Ready · Zero-Tailwind MIT',
  templates = DEFAULT_AI_START_TEMPLATES,
  quickContexts = DEFAULT_CONTEXTS,
  defaultModel = DEFAULT_MODEL_OPTIONS[0].id,
  onSubmitPrompt,
  headingAs = 'h2',
  className,
  style,
}: AiStartBlockProps) {
  const [prompt, setPrompt] = useState('');
  const [modelId, setModelId] = useState(defaultModel);
  const [activeContexts, setActiveContexts] = useState<string[]>(() =>
    quickContexts.slice(0, 2),
  );
  const [lastSubmitted, setLastSubmitted] = useState<string | null>(null);
  const [attachments, setAttachments] = useState<ChatComposerAttachment[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(false);
  const submitPending = useRef(false);
  const HeadingTag = headingAs;

  const submitPrompt = async ({ text, attachments }: ChatComposerSubmitPayload) => {
    if (submitPending.current) return;
    const contexts = quickContexts.filter((context) => activeContexts.includes(context));
    setLastSubmitted(null);
    setSubmitError(false);

    if (onSubmitPrompt) {
      submitPending.current = true;
      setSubmitting(true);
      try {
        if ((await onSubmitPrompt({ prompt: text, modelId, contexts, attachments })) === false) {
          setSubmitError(true);
          return;
        }
      } catch {
        setSubmitError(true);
        return;
      } finally {
        submitPending.current = false;
        setSubmitting(false);
      }
    }

    const content = [text, ...attachments.map(({ name }) => name)].filter(Boolean).join(' · ');
    setLastSubmitted(`${onSubmitPrompt ? 'Submitted' : 'Demo prompt'} on ${modelId}: ${content}`);
    setPrompt('');
    setAttachments([]);
  };

  const toggleContext = (ctx: string) => {
    setActiveContexts((prev) =>
      prev.includes(ctx) ? prev.filter((item) => item !== ctx) : [...prev, ctx],
    );
  };

  return (
    <>
      <style href="biu-ai-start-block-v1" precedence="default">
        {css}
      </style>
      <section data-biu="ai-start" className={className} style={style}>
        <div data-biu="ai-start-inner">
          <header data-biu="ai-start-head">
            {badge && <span data-biu="ai-start-eyebrow">{badge}</span>}
            <HeadingTag data-biu="ai-start-title">{greeting}</HeadingTag>
            {subtitle && <p data-biu="ai-start-sub">{subtitle}</p>}
          </header>

          <div data-biu="ai-start-bar">
            <div data-biu="ai-start-contexts" role="group" aria-label="Workspace context">
              {quickContexts.map((ctx) => {
                const active = activeContexts.includes(ctx);
                return (
                  <button
                    key={ctx}
                    type="button"
                    aria-pressed={active}
                    data-biu="ai-start-chip"
                    data-active={active || undefined}
                    onClick={() => toggleContext(ctx)}
                  >
                    {active ? `✓ ${ctx}` : `+ ${ctx}`}
                  </button>
                );
              })}
            </div>
            <ModelPicker
              size="sm"
              value={modelId}
              onValueChange={(id) => setModelId(id)}
            />
          </div>

          <ChatComposer
            value={prompt}
            onValueChange={setPrompt}
            attachments={attachments}
            onAttachmentsChange={setAttachments}
            status={submitting ? 'submitted' : 'ready'}
            disabled={submitting}
            models={[]}
            placeholder="Describe a feature, paste a trace ID, or choose a template below…"
            onSubmit={submitPrompt}
          />

          {submitError && <div data-biu="ai-start-status" role="alert">Unable to submit your prompt. Try again.</div>}

          {lastSubmitted && (
            <div data-biu="ai-start-status" role="status">
              {lastSubmitted}
            </div>
          )}

          <div data-biu="ai-start-grid">
            {templates.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                data-biu="ai-start-tpl"
                disabled={submitting}
                onClick={() => setPrompt(tpl.prompt)}
              >
                <span data-biu="ai-start-tpl-cat">{tpl.category}</span>
                <span data-biu="ai-start-tpl-title">{tpl.title}</span>
                <span data-biu="ai-start-tpl-desc">{tpl.description}</span>
              </button>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
