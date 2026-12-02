import { defineConfig } from 'tsup';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export default defineConfig({
  entry: [
    'src/index.ts',
    'src/theme.tsx',
    'src/appearance.tsx',
    'src/registry.ts',
    'src/components/accordion.tsx',
    'src/components/ai-message.tsx',
    'src/components/avatar.tsx',
    'src/components/badge.tsx',
    'src/components/breadcrumb.tsx',
    'src/components/button.tsx',
    'src/components/button-group.tsx',
    'src/components/calendar.tsx',
    'src/components/card.tsx',
    'src/components/chat-composer.tsx',
    'src/components/checkbox.tsx',
    'src/components/chip-group.tsx',
    'src/components/color-picker.tsx',
    'src/components/combobox.tsx',
    'src/components/command-menu.tsx',
    'src/components/context-menu.tsx',
    'src/components/data-table.tsx',
    'src/components/date-range-picker.tsx',
    'src/components/dialog.tsx',
    'src/components/drawer.tsx',
    'src/components/dropdown-menu.tsx',
    'src/components/empty-state.tsx',
    'src/components/file-upload.tsx',
    'src/components/hover-card.tsx',
    'src/components/icon-button.tsx',
    'src/components/input.tsx',
    'src/components/model-picker.tsx',
    'src/components/otp-input.tsx',
    'src/components/pagination.tsx',
    'src/components/popover.tsx',
    'src/components/progress.tsx',
    'src/components/radio-group.tsx',
    'src/components/resizable.tsx',
    'src/components/scroll-area.tsx',
    'src/components/select.tsx',
    'src/components/separator.tsx',
    'src/components/sidebar.tsx',
    'src/components/skeleton.tsx',
    'src/components/slider.tsx',
    'src/components/spinner.tsx',
    'src/components/switch.tsx',
    'src/components/tabs.tsx',
    'src/components/tag-input.tsx',
    'src/components/text-area.tsx',
    'src/components/thinking-loader.tsx',
    'src/components/thinking-state.tsx',
    'src/components/toaster.tsx',
    'src/components/tooltip.tsx',
  ],
  format: ['esm'],
  dts: true,
  clean: true,
  splitting: true,
  sourcemap: false,
  treeshake: true,
  external: ['react', 'react-dom', 'react/jsx-runtime', '@base-ui/react'],
  esbuildOptions(options) {
    options.jsx = 'automatic';
  },
  async onSuccess() {
    const clientEntries = [
      'dist/index.js',
      'dist/theme.js',
      'dist/appearance.js',
      ...readdirSync('dist/components')
        .filter((f) => f.endsWith('.js'))
        .map((f) => join('dist/components', f)),
    ];
    for (const file of clientEntries) {
      const code = readFileSync(file, 'utf8');
      if (!code.startsWith('"use client"') && !code.startsWith("'use client'")) {
        writeFileSync(file, `"use client";\n${code}`);
      }
    }
  },
});
