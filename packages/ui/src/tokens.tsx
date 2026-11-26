'use client';
import React from 'react';

/**
 * Canonical Default design tokens for BIU UI ("Sculpted Tactile Monochrome").
 *
 * Pure achromatic neutral palette with physical keycap depth, softer rounded
 * geometry (11px / 16px / 20px) echoing Nunito headings, and crisp pure-CSS
 * micro-motion.
 */
export const biuDefaultTokensCss = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
@layer components.biu-tokens {
:root {
  /* Typography */
  --biu-font-heading: var(--font-biu-heading, "Nunito", Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif);
  --biu-font-sans: Inter, InterVariable, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --biu-font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;

  /* Surfaces (Light — Warm Paper Neutral) */
  --biu-color-canvas: #f8f8f7;
  --biu-color-subtle: rgba(20, 20, 22, .045);
  --biu-color-surface: #ffffff;
  --biu-color-surface-elevated: #ffffff;
  --biu-color-hover: rgba(20, 20, 22, .05);
  --biu-color-active: rgba(20, 20, 22, .09);

  /* Keycap Surface Gradients (Light) */
  --biu-bg-primary: linear-gradient(180deg, #42424b 0%, #27272e 45%, #16161a 100%);
  --biu-bg-primary-hover: linear-gradient(180deg, #4b4b55 0%, #2f2f37 45%, #1c1c21 100%);
  --biu-bg-secondary: linear-gradient(180deg, #ffffff 0%, #f4f4f6 100%);
  --biu-bg-secondary-hover: linear-gradient(180deg, #ffffff 0%, #ededf0 100%);

  /* Ink Hierarchy (Light) */
  --biu-color-text: rgba(20, 20, 22, .92);
  --biu-color-fg: var(--biu-color-text);
  --biu-color-supporting: rgba(20, 20, 22, .62);
  --biu-color-muted: rgba(20, 20, 22, .60);
  --biu-color-primary: #18181b;
  --biu-color-on-primary: #fcfcfc;

  /* Borders & Monochrome Focus Halo (Light) */
  --biu-color-border: rgba(20, 20, 22, .09);
  --biu-color-border-strong: rgba(20, 20, 22, .16);
  --biu-color-focus: rgba(20, 20, 22, .75);
  --biu-shadow-focus-ring: 0 0 0 4px rgba(20, 20, 22, .09);

  /* Semantic Status Palette (Light) */
  --biu-tone-neutral-bg: rgba(20, 20, 22, .055);
  --biu-tone-neutral-fg: rgba(20, 20, 22, .74);
  --biu-tone-neutral-accent: #52525b;
  --biu-tone-info-bg: rgba(0, 119, 255, .1);
  --biu-tone-info-fg: #0058c6;
  --biu-tone-info-accent: #0077ff;
  --biu-tone-success-bg: rgba(0, 168, 72, .11);
  --biu-tone-success-fg: #0f6b3c;
  --biu-tone-success-accent: #109451;
  --biu-tone-warning-bg: rgba(245, 130, 0, .13);
  --biu-tone-warning-fg: #9a4d00;
  --biu-tone-warning-accent: #d97706;
  --biu-tone-danger-bg: rgba(229, 57, 45, .11);
  --biu-tone-danger-fg: #b42318;
  --biu-tone-danger-accent: #dc2626;
  --biu-tone-purple-bg: rgba(139, 92, 246, .12);
  --biu-tone-purple-fg: #5b21b6;
  --biu-tone-purple-accent: #7c3aed;

  /* Radius Ladder (Soft Rounded Geometry echoing Nunito) */
  --biu-radius-xs: 8px;
  --biu-radius-control: 11px;
  --biu-radius-panel: 16px;
  --biu-radius-dialog: 20px;
  --biu-radius-pill: 999px;

  /* Spacing Scale */
  --biu-space-4: 4px;
  --biu-space-6: 6px;
  --biu-space-8: 8px;
  --biu-space-12: 12px;
  --biu-space-16: 16px;
  --biu-space-20: 20px;
  --biu-space-24: 24px;
  --biu-space-32: 32px;

  /* Control Heights */
  --biu-control-sm: 28px;
  --biu-control-md: 32px;
  --biu-control-lg: 36px;

  /* Elevation & Physical Keycap Shadows (Light) */
  --biu-shadow-primary-rim: inset 0 1px 0 rgba(255, 255, 255, .25), inset 0 -1.5px 0 rgba(0, 0, 0, .48), 0 0 0 .5px rgba(0, 0, 0, .28), 0 2px 4px -1px rgba(0, 0, 0, .12);
  --biu-shadow-primary-hover: inset 0 1px 0 rgba(255, 255, 255, .3), inset 0 -1.5px 0 rgba(0, 0, 0, .52), 0 0 0 .5px rgba(0, 0, 0, .32), 0 3px 8px -3px rgba(0, 0, 0, .15);
  --biu-shadow-primary-active: inset 0 1.5px 2px rgba(0, 0, 0, .45), 0 0 0 .5px rgba(0, 0, 0, .25);
  --biu-shadow-control: inset 0 1px 0 rgba(255, 255, 255, .95), inset 0 -1px 0 rgba(0, 0, 0, .06), 0 0 0 .5px rgba(0, 0, 0, .11), 0 2px 4px -1px rgba(0, 0, 0, .06);
  --biu-shadow-control-hover: inset 0 1px 0 #ffffff, inset 0 -1px 0 rgba(0, 0, 0, .08), 0 0 0 .5px rgba(0, 0, 0, .16), 0 4px 10px -3px rgba(0, 0, 0, .1);
  --biu-shadow-control-active: inset 0 1px 2px rgba(0, 0, 0, .08), 0 0 0 .5px rgba(0, 0, 0, .14);
  --biu-shadow-card: inset 0 1px 0 rgba(255, 255, 255, .9), 0 0 0 .5px rgba(0, 0, 0, .075), 0 2px 6px -1px rgba(0, 0, 0, .055), 0 1px 2px rgba(0, 0, 0, .04);
  --biu-shadow-card-hover: inset 0 1px 0 #ffffff, 0 0 0 .5px rgba(0, 0, 0, .12), 0 14px 28px -10px rgba(0, 0, 0, .13), 0 3px 8px -2px rgba(0, 0, 0, .06);
  --biu-shadow-popup: 0 0 0 .5px rgba(0, 0, 0, .1), 0 14px 34px -8px rgba(0, 0, 0, .18), 0 4px 10px -3px rgba(0, 0, 0, .08);
  --biu-shadow-dialog: 0 0 0 .5px rgba(0, 0, 0, .1), 0 28px 60px -14px rgba(0, 0, 0, .26), 0 6px 16px -4px rgba(0, 0, 0, .1);

  /* Motion */
  --biu-duration-instant: 120ms;
  --biu-duration-fast: 120ms;
  --biu-duration-quick: 170ms;
  --biu-duration-base: 200ms;
  --biu-duration-standard: 230ms;
  --biu-duration-slow: 260ms;
  --biu-ease-out: cubic-bezier(.22, 1, .36, 1);
  --biu-ease-standard: cubic-bezier(.22, 1, .36, 1);
  --biu-ease-in-out: cubic-bezier(.65, 0, .35, 1);
  --biu-ease-pop: cubic-bezier(.2, 1.35, .4, 1);
}

html[data-appearance="dark"] {
  /* Surfaces (Dark — Sculpted Charcoal) */
  --biu-color-canvas: #141416;
  --biu-color-subtle: rgba(255, 255, 255, .055);
  --biu-color-surface: #1d1d20;
  --biu-color-surface-elevated: #242428;
  --biu-color-hover: rgba(255, 255, 255, .07);
  --biu-color-active: rgba(255, 255, 255, .11);

  /* Keycap Surface Gradients (Dark) */
  --biu-bg-primary: linear-gradient(180deg, #ffffff 0%, #e9e9ef 48%, #cfd0d9 100%);
  --biu-bg-primary-hover: linear-gradient(180deg, #ffffff 0%, #f0f0f5 48%, #d8d9e2 100%);
  --biu-bg-secondary: linear-gradient(180deg, #27272b 0%, #1d1d21 100%);
  --biu-bg-secondary-hover: linear-gradient(180deg, #2f2f34 0%, #232328 100%);

  /* Ink Hierarchy (Dark) */
  --biu-color-text: rgba(255, 255, 255, .93);
  --biu-color-fg: var(--biu-color-text);
  --biu-color-supporting: rgba(255, 255, 255, .64);
  --biu-color-muted: rgba(255, 255, 255, .60);
  --biu-color-primary: #f4f4f6;
  --biu-color-on-primary: #141416;

  /* Borders & Monochrome Focus Halo (Dark) */
  --biu-color-border: rgba(255, 255, 255, .11);
  --biu-color-border-strong: rgba(255, 255, 255, .2);
  --biu-color-focus: rgba(255, 255, 255, .82);
  --biu-shadow-focus-ring: 0 0 0 4px rgba(255, 255, 255, .13);

  /* Semantic Status Palette (Dark) */
  --biu-tone-neutral-bg: rgba(255, 255, 255, .08);
  --biu-tone-neutral-fg: rgba(255, 255, 255, .78);
  --biu-tone-neutral-accent: #a1a1aa;
  --biu-tone-info-bg: rgba(0, 119, 255, .22);
  --biu-tone-info-fg: #70b8ff;
  --biu-tone-info-accent: #60a5fa;
  --biu-tone-success-bg: rgba(0, 240, 74, .14);
  --biu-tone-success-fg: #5fc88a;
  --biu-tone-success-accent: #34d399;
  --biu-tone-warning-bg: rgba(251, 106, 0, .18);
  --biu-tone-warning-fg: #ffb35c;
  --biu-tone-warning-accent: #fbbf24;
  --biu-tone-danger-bg: rgba(255, 53, 35, .18);
  --biu-tone-danger-fg: #ff8a7a;
  --biu-tone-danger-accent: #fb7185;
  --biu-tone-purple-bg: rgba(185, 138, 240, .18);
  --biu-tone-purple-fg: #c9a2f5;
  --biu-tone-purple-accent: #a78bfa;

  /* Elevation & Physical Keycap Shadows (Dark) */
  --biu-shadow-primary-rim: inset 0 1px 0 #ffffff, inset 0 -1.5px 0 rgba(0, 0, 0, .24), 0 0 0 .5px rgba(255, 255, 255, .24), 0 2px 5px rgba(0, 0, 0, .44);
  --biu-shadow-primary-hover: inset 0 1px 0 #ffffff, inset 0 -1.5px 0 rgba(0, 0, 0, .26), 0 0 0 .5px rgba(255, 255, 255, .3), 0 4px 12px -3px rgba(0, 0, 0, .52);
  --biu-shadow-primary-active: inset 0 1.5px 2px rgba(0, 0, 0, .26), 0 0 0 .5px rgba(255, 255, 255, .22);
  --biu-shadow-control: inset 0 1px 0 rgba(255, 255, 255, .09), inset 0 -1px 0 rgba(0, 0, 0, .45), 0 0 0 .5px rgba(255, 255, 255, .14), 0 2px 5px rgba(0, 0, 0, .42);
  --biu-shadow-control-hover: inset 0 1px 0 rgba(255, 255, 255, .14), inset 0 -1px 0 rgba(0, 0, 0, .5), 0 0 0 .5px rgba(255, 255, 255, .22), 0 6px 14px -4px rgba(0, 0, 0, .54);
  --biu-shadow-control-active: inset 0 1px 2px rgba(0, 0, 0, .55), 0 0 0 .5px rgba(255, 255, 255, .14);
  --biu-shadow-card: inset 0 1px 0 rgba(255, 255, 255, .06), 0 0 0 .5px rgba(255, 255, 255, .11), 0 3px 8px rgba(0, 0, 0, .42);
  --biu-shadow-card-hover: inset 0 1px 0 rgba(255, 255, 255, .1), 0 0 0 .5px rgba(255, 255, 255, .18), 0 16px 32px -10px rgba(0, 0, 0, .62);
  --biu-shadow-popup: 0 0 0 .5px rgba(255, 255, 255, .15), 0 16px 38px -8px rgba(0, 0, 0, .68);
  --biu-shadow-dialog: 0 0 0 .5px rgba(255, 255, 255, .16), 0 28px 60px -14px rgba(0, 0, 0, .75);
}
}
`;

export function BiuTokens() {
  return <style href="biu-tokens-v1" precedence="default">{biuDefaultTokensCss}</style>;
}
