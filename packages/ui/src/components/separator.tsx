'use client';
import React, { type ComponentPropsWithRef, type ReactNode } from 'react';
import { Separator as BaseSeparator } from '@base-ui/react/separator';

export type SeparatorOrientation = 'horizontal' | 'vertical';
export type SeparatorVariant = 'solid' | 'dashed' | 'subtle';
export type SeparatorLabelAlign = 'center' | 'start' | 'end';

export type SeparatorProps = Omit<ComponentPropsWithRef<'div'>, 'children'> & {
  /** Axis of the divider line. Defaults to `'horizontal'`. */
  orientation?: SeparatorOrientation;
  /** Visual style of the divider line. Defaults to `'solid'`. */
  variant?: SeparatorVariant;
  /** When `true` (default), hides the divider line from assistive tech; set `false` for a semantic `role="separator"`. */
  decorative?: boolean;
  /** Optional inline label for horizontal dividers (e.g. `"or"`, `"Today"`, `"Earlier"`). Ignored when vertical. */
  label?: ReactNode;
  /** Horizontal alignment of the inline label. Defaults to `'center'`. */
  labelAlign?: SeparatorLabelAlign;
};

export function Separator({
  orientation = 'horizontal',
  variant = 'solid',
  decorative = true,
  label,
  labelAlign = 'center',
  className,
  role,
  'aria-label': ariaLabel,
  'aria-orientation': ariaOrientation,
  ref,
  ...props
}: SeparatorProps) {
  const isVertical = orientation === 'vertical';
  const hasLabel = !isVertical && label != null && label !== false && label !== '';

  if (hasLabel) {
    const resolvedAriaLabel =
      ariaLabel ?? (!decorative && (typeof label === 'string' || typeof label === 'number') ? String(label) : undefined);

    return (
      <>
        <style href="biu-separator-v1" precedence="default">
          {css}
        </style>
        <div
          ref={ref}
          data-biu="separator"
          data-orientation="horizontal"
          data-variant={variant}
          data-label=""
          data-label-align={labelAlign}
          role={role ?? (decorative ? undefined : 'separator')}
          aria-orientation={decorative ? undefined : ariaOrientation}
          aria-label={resolvedAriaLabel}
          className={className}
          {...props}
        >
          <span data-biu="separator-line" data-side="start" aria-hidden="true" />
          <span data-biu="separator-label">{label}</span>
          <span data-biu="separator-line" data-side="end" aria-hidden="true" />
        </div>
      </>
    );
  }

  return (
    <>
      <style href="biu-separator-v1" precedence="default">
        {css}
      </style>
      <BaseSeparator
        ref={ref}
        orientation={orientation}
        data-biu="separator"
        data-orientation={orientation}
        data-variant={variant}
        role={role ?? (decorative ? 'none' : 'separator')}
        aria-orientation={decorative ? undefined : ariaOrientation ?? (isVertical ? 'vertical' : undefined)}
        aria-label={decorative ? undefined : ariaLabel}
        className={className}
        {...props}
      />
    </>
  );
}

const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
@layer components.biu-base {
[data-biu="separator"]{
  --sep-line:var(--biu-color-border, rgba(20,20,22,.09));
  --sep-line-subtle:rgba(20,20,22,.05);
  --sep-text:var(--biu-color-muted, rgba(20,20,22,.60));
  --sep-weight:1px;
  --sep-style:solid;
  box-sizing:border-box;
  flex-shrink:0;
}
@media(min-resolution:2dppx){
  [data-biu="separator"]{--sep-weight:.5px}
}
[data-biu="separator"][data-variant="dashed"]{--sep-style:dashed;--sep-weight:1px}
[data-biu="separator"][data-variant="subtle"]{--sep-line:var(--sep-line-subtle)}

[data-biu="separator"][data-orientation="horizontal"]:not([data-label]){
  display:block;
  width:100%;
  height:0;
  border-top:var(--sep-weight) var(--sep-style) var(--sep-line);
}

[data-biu="separator"][data-orientation="vertical"]{
  display:inline-block;
  align-self:center;
  vertical-align:middle;
  width:0;
  height:16px;
  border-inline-start:var(--sep-weight) var(--sep-style) var(--sep-line);
}

[data-biu="separator"][data-label]{
  display:flex;
  align-items:center;
  gap:10px;
  width:100%;
  min-width:0;
  font:400 12px/16px var(--biu-font-sans, Inter,InterVariable,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif);
  -webkit-font-smoothing:antialiased;
}
[data-biu="separator-line"]{
  flex:1 1 0;
  min-width:12px;
  height:0;
  border-top:var(--sep-weight) var(--sep-style) var(--sep-line);
}
[data-biu="separator"][data-label-align="start"] [data-biu="separator-line"][data-side="start"],
[data-biu="separator"][data-label-align="end"] [data-biu="separator-line"][data-side="end"]{
  flex:0 0 16px;
}
[data-biu="separator-label"]{
  flex:0 1 auto;
  min-width:0;
  max-width:80%;
  color:var(--sep-text);
  text-align:center;
  overflow-wrap:anywhere;
}

@media(forced-colors:active){
  [data-biu="separator"]{--sep-line:CanvasText;--sep-line-subtle:CanvasText;--sep-text:CanvasText}
}
}
`;
