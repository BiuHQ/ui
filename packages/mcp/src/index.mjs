#!/usr/bin/env node
/**
 * @biudev/mcp — Zero-dependency Model Context Protocol (MCP) stdio server for BIU UI.
 *
 * Exposes live BIU UI component docs, DESIGN.md, AGENTS.md, 10 dual-mode themes,
 * and verified MIT vs. Pro install guidance over JSON-RPC 2.0 stdio.
 */
import { readFileSync } from 'node:fs';
import readline from 'node:readline';

const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

const SERVER_INFO = {
  name: '@biudev/mcp',
  version,
};

const PROTOCOL_VERSION = '2024-11-05';

function resolveBaseUrl(argv = process.argv.slice(2)) {
  const idx = argv.indexOf('--base-url');
  const raw = (idx >= 0 && argv[idx + 1]) || process.env.BIU_SITE_URL || 'https://ui.biu.dev';
  return raw.replace(/\/+$/, '');
}

const BASE_URL = resolveBaseUrl();
const REGISTRY_URL = `${BASE_URL}/r/${version}`;

const MIT_PRIMITIVES = new Set([
  'accordion',
  'avatar',
  'badge',
  'breadcrumb',
  'button',
  'button-group',
  'calendar',
  'card',
  'chat-composer',
  'checkbox',
  'chip-group',
  'color-picker',
  'combobox',
  'command-menu',
  'context-menu',
  'data-table',
  'date-range-picker',
  'dialog',
  'drawer',
  'dropdown-menu',
  'empty-state',
  'file-upload',
  'hover-card',
  'icon-button',
  'input',
  'model-picker',
  'otp-input',
  'pagination',
  'popover',
  'progress',
  'radio-group',
  'resizable',
  'scroll-area',
  'select',
  'separator',
  'sidebar',
  'skeleton',
  'slider',
  'spinner',
  'switch',
  'tabs',
  'tag-input',
  'text-area',
  'thinking-loader',
  'thinking-state',
  'toaster',
  'tooltip',
  'ai-message',
  'tokens',
  'theme-dark',
  'theme',
]);

const STARTER_DOCS = new Map([
  ['app-shell-flat', ['AppShellFlat', '<AppShellFlat workspace="Acme"><p>Workspace content</p></AppShellFlat>', 'Provide `nav` and `groups` for sidebar items, `onNavigate` for application routing, and `panel` for a custom inspector.']],
  ['auth-screen', ['AuthScreen', '<AuthScreen variant="centered" headingAs="h2" onSignIn={signIn} />', 'Supply application handlers such as `onSignIn`, `onSignUp`, and `onVerifyOtp`. Use `demo` only for a local preview.']],
  ['pricing-table-block', ['PricingTableBlock', '<PricingTableBlock headingAs="h2" onSelectTier={selectTier} />', 'Pass `tiers` and `billingPeriods` for your offers. `onSelectTier` receives the tier and active period ID.']],
  ['ai-start-block', ['AiStartBlock', '<AiStartBlock headingAs="h2" onSubmitPrompt={submitPrompt} />', 'Set `templates` and `quickContexts` to match your workflow. `onSubmitPrompt` receives the prompt, model ID, contexts, and attachments.']],
  ['bento-hero-block', ['BentoHeroBlock', '<BentoHeroBlock title="Build with Acme" headingAs="h2" />', 'Pass your feature `tiles` and connect `onPrimaryAction` and `onSecondaryAction` to your product.']],
  ['changelog-block', ['ChangelogBlock', '<ChangelogBlock headingAs="h2" releases={productReleases} />', 'Pass versioned `releases` and optional `testimonials` to customize the timeline and quotes.']],
]);
const MIT_STARTER_BLOCKS = new Set(STARTER_DOCS.keys());

const PRO_COMPONENTS = [
  'message-scroller',
  'tool-call-card',
  'approval-card',
  'decision-card',
  'agent-activity',
  'agent-fleet',
  'agent-graph',
  'diff-card',
  'agent-handoff',
  'agent-lanes',
  'agent-ledger',
  'context-window',
  'stat-card',
  'area-chart',
  'bar-chart',
  'usage-meter',
  'filter-menu',
  'stepper-form',
];

const PRO_BLOCKS = new Set([
  'app-shell-inset',
  'ai-chat-screen',
  'agent-inbox-workspace',
  'run-inspector',
  'ai-evals-screen',
  'knowledge-base-screen',
  'data-table-01',
  'data-table-02',
  'kanban-board',
  'crm-pipeline-screen',
  'settings-workspace',
  'event-calendar',
  'event-calendar-01',
  'event-calendar-02',
  'event-calendar-03',
]);

const PRO_SLUGS = new Set([...PRO_COMPONENTS, ...PRO_BLOCKS, 'theme-comic']);
const FOUNDATION_DOCS = new Map([
  ['tokens', '/docs/design-system'],
  ['theme-dark', '/docs/design-system/colors'],
  ['theme', '/designs'],
  ['theme-comic', '/designs#tactile-comic'],
]);
const MIT_FOUNDATION_USAGE = new Map([
  ['tokens', ['BiuTokens', 'tokens', '<BiuTokens />', 'Mount once in the root layout. It supplies shared CSS tokens and takes no props.']],
  ['theme-dark', ['BiuAppearance', 'appearance', '<BiuAppearance dark={isDark} />', 'Mount alongside `BiuTokens`. The optional `dark` boolean defaults to false and controls the root `data-appearance` attribute.']],
  ['theme', ['BiuTheme', 'theme', '<BiuTheme theme={myTheme} />', 'Pass a `BiuThemeDefinition` with `id` and `css`. Define overrides in `@layer components.biu-theme` and scope them to the matching root `data-biu-theme`.']],
]);

const DESIGN_SYSTEMS = [
  { id: 'tactile-monochrome', name: 'Tactile Monochrome', tier: 'free', style: 'Warm paper & sculpted charcoal keycap depth' },
  { id: 'clean-flat', name: 'Clean Flat', tier: 'free', style: 'Razor-crisp flat surfaces with 1px hairlines' },
  { id: 'editorial-paper', name: 'Editorial Paper', tier: 'free', style: 'Warm ivory paper, espresso ink & serif display' },
  { id: 'tactile-comic', name: 'Tactile Comic', tier: 'pro', style: 'Hand-inked 2px outlines, hard offset shadows & sunny yellow' },
  { id: 'graphite-ops', name: 'Graphite Ops', tier: 'pro', style: 'Cool slate steel, 6px precision radii & cobalt accents' },
  { id: 'swiss-mono', name: 'Swiss Mono', tier: 'pro', style: 'Zero-radius precision grids, monospace type & signal red' },
  { id: 'warm-atelier', name: 'Warm Atelier', tier: 'pro', style: 'Sand linen canvas, clay terracotta & organic curves' },
  { id: 'terminal-phosphor', name: 'Terminal Phosphor', tier: 'pro', style: 'Obsidian terminal surfaces with emerald phosphor signals' },
  { id: 'studio-brutal', name: 'Studio Brutal', tier: 'pro', style: 'Sharp 2px ink borders & acid lime primary triggers' },
  { id: 'quiet-glass', name: 'Quiet Glass', tier: 'pro', style: 'Restrained frosted translucency & specular light rims' },
];

const slugSchema = { type: 'string', pattern: '^\\s*[a-z0-9-]+\\s*$' };

const TOOLS = [
  {
    name: 'list_components',
    description:
      'List BIU UI React 19 components and workspace blocks. Optionally filter by query or tier.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Optional case-insensitive filter string (e.g. "chat", "table", "dialog").' },
        tier: { type: 'string', enum: ['all', 'free', 'pro'], description: 'Filter by edition tier (default: all).' },
      },
    },
  },
  {
    name: 'get_component_docs',
    description:
      'Fetch component props, usage examples, and installation. MIT starter blocks and foundations include a quick-start example and a link to the full documentation. Pro blocks link to their public previews and API references.',
    inputSchema: {
      type: 'object',
      required: ['slug'],
      properties: {
        slug: { ...slugSchema, description: 'Kebab-case component, starter block, or foundation slug.' },
      },
    },
  },
  {
    name: 'get_design_spec',
    description:
      'Fetch the canonical BIU UI DESIGN.md visual specification (anti-slop rules, 4-layer CSS cascade, Light/Dark tokens, radius/height ladders, motion curves).',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'get_agent_guide',
    description:
      'Fetch the canonical BIU UI AGENTS.md operating guide (stack invariants, installation tree, MIT vs Pro rules, verification checklist).',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'list_design_systems',
    description:
      'List all 10 dual-mode BIU Themes & AI Design Systems (3 free MIT 5-file DESIGN.md + <BiuTheme /> packs and 7 Pro live previews).',
    inputSchema: {
      type: 'object',
      properties: {
        tier: { type: 'string', enum: ['all', 'free', 'pro'], description: 'Filter themes by edition tier (default: all).' },
      },
    },
  },
  {
    name: 'get_install_command',
    description:
      'Return verified installation commands for one or more BIU UI slugs via shadcn Registry, @biudev/cli, or npm, and flag any Pro-only items before hallucinating imports.',
    inputSchema: {
      type: 'object',
      required: ['slugs'],
      properties: {
        slugs: {
          type: 'array',
          minItems: 1,
          items: slugSchema,
          description: 'List of kebab-case component or starter block slugs.',
        },
        mode: {
          type: 'string',
          enum: ['shadcn', 'cli', 'npm'],
          description: 'Preferred installation method (default: shadcn).',
        },
      },
    },
  },
];

const RESOURCES = [
  {
    uri: 'biu://design-spec',
    name: 'BIU UI DESIGN.md',
    description: 'Sculpted Tactile Monochrome visual specification & anti-slop rules.',
    mimeType: 'text/markdown',
  },
  {
    uri: 'biu://agent-guide',
    name: 'BIU UI AGENTS.md',
    description: 'Operating guide for coding agents building with BIU UI.',
    mimeType: 'text/markdown',
  },
  {
    uri: 'biu://llms-index',
    name: 'BIU UI /llms.txt',
    description: 'Machine-readable index of BIU UI components, blocks, and guides.',
    mimeType: 'text/plain',
  },
];

async function fetchText(path) {
  const url = `${BASE_URL}${path}`;
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': '@biudev/mcp/' + version },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } catch (error) {
    throw new UpstreamError(`Failed to read ${url}: ${error.message}`, { cause: error });
  }
}

class UpstreamError extends Error {}

class RpcError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function validateToolInput(value, schema, path = 'arguments') {
  const invalid = message => { throw new RpcError(-32602, `${path} ${message}`); };
  if (schema.type === 'object') {
    if (!isRecord(value)) invalid('must be an object');
    for (const key of schema.required ?? []) {
      if (!Object.hasOwn(value, key)) invalid(`requires "${key}"`);
    }
    for (const [key, property] of Object.entries(schema.properties)) {
      if (Object.hasOwn(value, key)) validateToolInput(value[key], property, `${path}.${key}`);
    }
  } else if (schema.type === 'array') {
    if (!Array.isArray(value)) invalid('must be an array');
    if (value.length < schema.minItems) invalid(`must contain at least ${schema.minItems} item(s)`);
    value.forEach((item, index) => validateToolInput(item, schema.items, `${path}[${index}]`));
  } else if (schema.type === 'string') {
    if (typeof value !== 'string') invalid('must be a string');
    if (schema.enum && !schema.enum.includes(value)) invalid(`must be one of ${schema.enum.join(', ')}`);
    if (schema.pattern && !new RegExp(schema.pattern).test(value)) invalid('must be a kebab-case slug');
  }
}

function getMitGuide(slug) {
  const starter = STARTER_DOCS.get(slug);
  const foundation = MIT_FOUNDATION_USAGE.get(slug);
  if (!starter && !foundation) return undefined;

  const [name, file, example, customization] = foundation ?? [starter[0], slug, starter[1], starter[2]];
  const docs = BASE_URL + (starter ? `/blocks/${slug}#api` : FOUNDATION_DOCS.get(slug));
  const lines = [
    `# ${name} — BIU UI`, '',
    starter ? 'MIT · editable Registry starter block' : 'MIT · foundation', '',
    '## Install from the shadcn Registry', '',
    `In components.json, map the @biudev registry to ${REGISTRY_URL}/{name}.json.`, '',
    '```bash', `pnpm dlx shadcn add @biudev/${slug}`, '```', '',
    '## Usage', '',
    '```tsx',
    `import { ${name} } from "@/components/ui/biu/${file}";`,
    example, '```', '',
    customization, '',
  ];
  if (starter) {
    lines.push('Mount `BiuTokens` from the installed `tokens.tsx` once in your root layout.', '');
  } else {
    lines.push(`After the npm package is released, run \`pnpm add @biudev/ui\` and import \`${name}\` from the package root.`, '');
  }
  lines.push(`Documentation and API: ${docs}`, '');
  return lines.join('\n');
}

async function handleToolCall(name, args = {}) {
  if (name === 'list_components') {
    const tier = args.tier || 'all';
    const query = typeof args.query === 'string' ? args.query.trim().toLowerCase() : '';
    try {
      const text = await fetchText('/llms.txt');
      const lines = text.split('\n').filter((line) => {
        if (!/^- \[.*\]\([^)]+\) \[(MIT|Pro preview)\]:/.test(line)) return false;
        if (tier === 'free' && !line.includes('[MIT]')) return false;
        if (tier === 'pro' && !line.includes('[Pro preview]')) return false;
        if (query && !line.toLowerCase().includes(query)) return false;
        return true;
      });
      return {
        content: [
          {
            type: 'text',
            text:
              lines.length > 0
                ? `# BIU UI Catalog (${lines.length} matches)\n\n${lines.join('\n')}`
                : `No components matched query="${query}" tier="${tier}". Browse ${BASE_URL}/components`,
          },
        ],
      };
    } catch {
      const freeList = [...MIT_PRIMITIVES, ...MIT_STARTER_BLOCKS].sort();
      const proList = [...PRO_SLUGS].sort();
      const combined = [
        ...(tier === 'pro' ? [] : freeList.map((s) => `- ${s} [MIT]`)),
        ...(tier === 'free' ? [] : proList.map((s) => `- ${s} [Pro preview]`)),
      ].filter((line) => !query || line.toLowerCase().includes(query));
      return {
        content: [{ type: 'text', text: `# BIU UI Offline Catalog (${combined.length})\n\n${combined.join('\n')}` }],
      };
    }
  }

  if (name === 'get_component_docs') {
    const requestedSlug = args.slug.trim();
    const slug = requestedSlug === 'text-field' ? 'input' : requestedSlug;
    const mitGuide = getMitGuide(slug);
    if (mitGuide) return { content: [{ type: 'text', text: mitGuide }] };
    const foundation = FOUNDATION_DOCS.get(slug);
    if (foundation || PRO_BLOCKS.has(slug)) {
      const docs = BASE_URL + (foundation ?? '/blocks/' + slug);
      const tier = PRO_SLUGS.has(slug) ? 'Pro · requires Registry access' : 'MIT';
      const registry = PRO_SLUGS.has(slug) ? '@biudev-pro/' : '@biudev/';
      const text = '# ' + slug + ' — BIU UI\n\n' + tier + '\nDocumentation and examples: ' + docs +
        '\nRegistry item: ' + registry + slug + '\n';
      return { content: [{ type: 'text', text }] };
    }
    const text = await fetchText('/docs/components/' + slug + '/llms.txt');
    return { content: [{ type: 'text', text }] };
  }

  if (name === 'get_design_spec') {
    const text = await fetchText('/DESIGN.md');
    return { content: [{ type: 'text', text }] };
  }

  if (name === 'get_agent_guide') {
    const text = await fetchText('/AGENTS.md');
    return { content: [{ type: 'text', text }] };
  }

  if (name === 'list_design_systems') {
    const tier = args.tier || 'all';
    const items = DESIGN_SYSTEMS.filter((item) => tier === 'all' || item.tier === tier);
    const lines = items.map(
      (item) =>
        `- **${item.name}** (\`${item.id}\`) [${item.tier === 'free' ? 'MIT · Free 5-file pack + <BiuTheme />' : 'Pro · Live Preview'}]: ${item.style} — ${BASE_URL}/designs#${item.id}`,
    );
    return {
      content: [
        {
          type: 'text',
          text: `# BIU Themes & AI Design Systems (${items.length})\n\n${lines.join('\n')}\n\nExplore & download at ${BASE_URL}/designs`,
        },
      ],
    };
  }

  if (name === 'get_install_command') {
    const slugs = args.slugs.map(slug => slug.trim());
    const mode = args.mode || 'shadcn';

    const freeUi = slugs.filter((s) => MIT_PRIMITIVES.has(s));
    const freeBlocks = slugs.filter((s) => MIT_STARTER_BLOCKS.has(s));
    const proItems = slugs.filter((s) => PRO_SLUGS.has(s));
    const unknown = slugs.filter((s) => !MIT_PRIMITIVES.has(s) && !MIT_STARTER_BLOCKS.has(s) && !PRO_SLUGS.has(s));

    const out = [];
    const freeAll = [...freeUi, ...freeBlocks];
    if (freeAll.length > 0) {
      if (mode === 'npm') {
        if (freeUi.length > 0) {
          out.push(`### npm (after @biudev/ui is published)\n\`\`\`bash\npnpm add @biudev/ui\n\`\`\``);
        }
        if (freeBlocks.length > 0) {
          out.push(
            `### Starter blocks (Registry source only)\n\`\`\`bash\npnpm dlx shadcn add ${freeBlocks.map((s) => `@biudev/${s}`).join(' ')}\n\`\`\``,
          );
        }
      } else if (mode === 'cli') {
        out.push(
          `### BIU CLI (after @biudev/cli is published)\n\`\`\`bash\nnpx @biudev/cli add ${freeAll.join(' ')} --registry ${REGISTRY_URL} --install\n\`\`\``,
        );
      } else {
        out.push(
          `### shadcn Registry (MIT — ensure "@biudev": "${REGISTRY_URL}/{name}.json" is in components.json)\n\`\`\`bash\npnpm dlx shadcn add ${freeAll.map((s) => `@biudev/${s}`).join(' ')}\n\`\`\``,
        );
      }
    }

    if (proItems.length > 0) {
      out.push(
        `### BIU UI Pro Notice\nThe following items are **BIU UI Pro** and are NOT available in the free \`@biudev\` registry or \`@biudev/ui\` npm package: ${proItems.map((s) => `\`${s}\``).join(', ')}.\nDo not hallucinate free imports for them—either use an authenticated \`@biudev-pro\` registry or compose equivalents from MIT primitives. Live previews: ${BASE_URL}/pricing`,
      );
    }

    if (unknown.length > 0) {
      out.push(
        `### Unknown Slugs\nNot found in BIU UI catalog: ${unknown.map((s) => `\`${s}\``).join(', ')}. Call \`list_components\` to inspect valid slugs.`,
      );
    }

    return { content: [{ type: 'text', text: out.join('\n\n') }] };
  }

  throw new Error(`Unknown tool: ${name}`);
}

async function handleResourceRead(uri) {
  if (uri === 'biu://design-spec') {
    return { contents: [{ uri, mimeType: 'text/markdown', text: await fetchText('/DESIGN.md') }] };
  }
  if (uri === 'biu://agent-guide') {
    return { contents: [{ uri, mimeType: 'text/markdown', text: await fetchText('/AGENTS.md') }] };
  }
  if (uri === 'biu://llms-index') {
    return { contents: [{ uri, mimeType: 'text/plain', text: await fetchText('/llms.txt') }] };
  }
  throw new RpcError(-32002, `Unknown resource URI: ${uri}`);
}

function send(msg) {
  process.stdout.write(`${JSON.stringify(msg)}\n`);
}

async function handleMessage(msg) {
  if (Array.isArray(msg)) {
    send({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Batch requests are not supported' } });
    return;
  }
  const id = msg?.id;
  const validId = typeof id === 'string' || Number.isInteger(id);
  if (!isRecord(msg) || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string' ||
      (Object.hasOwn(msg, 'id') && !validId)) {
    send({ jsonrpc: '2.0', id: validId ? id : null, error: { code: -32600, message: 'Invalid Request' } });
    return;
  }
  const { method, params } = msg;

  // Notifications carry no id and expect no response
  if (id === undefined) return;

  try {
    if (params !== undefined && !isRecord(params)) throw new RpcError(-32602, 'params must be an object');
    if (method === 'initialize') {
      send({
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: PROTOCOL_VERSION,
          capabilities: {
            tools: {},
            resources: {},
          },
          serverInfo: SERVER_INFO,
        },
      });
      return;
    }

    if (method === 'ping') {
      send({ jsonrpc: '2.0', id, result: {} });
      return;
    }

    if (method === 'tools/list') {
      send({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
      return;
    }

    if (method === 'tools/call') {
      if (typeof params?.name !== 'string' || !params.name) throw new RpcError(-32602, 'params.name must be a non-empty string');
      const tool = TOOLS.find(item => item.name === params.name);
      if (!tool) throw new RpcError(-32602, `Unknown tool: ${params.name}`);
      const args = params.arguments === undefined ? {} : params.arguments;
      validateToolInput(args, tool.inputSchema);
      const result = await handleToolCall(tool.name, args).catch(error => {
        if (!(error instanceof UpstreamError)) throw error;
        return { content: [{ type: 'text', text: error.message }], isError: true };
      });
      send({ jsonrpc: '2.0', id, result });
      return;
    }

    if (method === 'resources/list') {
      send({ jsonrpc: '2.0', id, result: { resources: RESOURCES } });
      return;
    }

    if (method === 'resources/read') {
      if (typeof params?.uri !== 'string' || !params.uri) throw new RpcError(-32602, 'params.uri must be a non-empty string');
      const result = await handleResourceRead(params?.uri);
      send({ jsonrpc: '2.0', id, result });
      return;
    }

    send({
      jsonrpc: '2.0',
      id,
      error: { code: -32601, message: `Method not found: ${String(method)}` },
    });
  } catch (err) {
    send({
      jsonrpc: '2.0',
      id,
      error: { code: err instanceof RpcError ? err.code : -32603, message: err instanceof Error ? err.message : String(err) },
    });
  }
}

process.stdout.on('error', (err) => {
  if (err && err.code === 'EPIPE') process.exit(0);
});

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
const shutdown = () => {
  rl.close();
  process.exit(0);
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
rl.on('line', (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  try {
    const parsed = JSON.parse(trimmed);
    void handleMessage(parsed);
  } catch {
    send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
  }
});
