'use client';
import { createElement, type ElementType, type ComponentPropsWithRef, type HTMLAttributes, type Ref, type ReactNode } from 'react';

export type CardProps = HTMLAttributes<HTMLElement> & {ref?: Ref<HTMLElement>} & {
  /** Underlying semantic element rendered for the card container. */
  as?: 'div' | 'section' | 'article' | 'li';
  /** Enables hover elevation and full-card interactive target styling. */
  interactive?: boolean;
  /** Highlights the card in a selected visual state. */
  selected?: boolean;
};
export function Card({as: Element = 'div', interactive, selected, children, ...props}: CardProps) {
  return <><style href="biu-card-v1" precedence="default">{css}</style>{createElement(Element as ElementType, {...props, 'data-biu':'card', 'data-interactive':interactive || undefined, 'data-selected':selected || undefined}, children)}</>;
}
export type CardHeaderProps = Omit<ComponentPropsWithRef<'div'>, 'title'> & {
  /** Primary title rendered in the card header. */
  title: ReactNode;
  /** Supporting subtitle displayed beneath the card title. */
  description?: ReactNode;
  /** Leading icon rendered next to the card title. */
  icon?: ReactNode;
  /** Trailing action element aligned to the right side of the header. */
  action?: ReactNode;
  /** Heading tag used to render the card title. */
  titleAs?: 'h2' | 'h3' | 'h4' | 'p';
};
export function CardHeader({title, description, icon, action, titleAs: Title = 'h3', children, ...props}: CardHeaderProps) {
  return <div {...props} data-biu="card-header">{icon && <span data-biu="card-icon">{icon}</span>}<div data-biu="card-titles"><Title data-biu="card-title">{title}</Title>{description && <p data-biu="card-description">{description}</p>}{children}</div>{action && <div data-biu="card-action">{action}</div>}</div>;
}
export function CardContent(props: ComponentPropsWithRef<'div'>) {return <div {...props} data-biu="card-content"/>}
export function CardFooter(props: ComponentPropsWithRef<'div'>) {return <div {...props} data-biu="card-footer"/>}
const css = `
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
@layer components.biu-base {
[data-biu="card"]{position:relative;display:flex;flex-direction:column;gap:var(--biu-space-12, 12px);box-sizing:border-box;min-width:0;width:100%;padding:16px;border-radius:var(--biu-radius-panel, 16px);background:var(--biu-color-surface, #fff);color:var(--biu-color-text, rgba(20,20,22,.92));box-shadow:var(--biu-shadow-card, inset 0 1px 0 rgba(255,255,255,.9),0 0 0 .5px rgba(0,0,0,.075),0 2px 6px -1px rgba(0,0,0,.055),0 1px 2px rgba(0,0,0,.04));font:13px/20px var(--biu-font-sans, Inter,InterVariable,ui-sans-serif,system-ui,sans-serif);overflow-wrap:anywhere;transition:box-shadow var(--biu-duration-base, 200ms) var(--biu-ease-out, cubic-bezier(.22,1,.36,1)),background-color var(--biu-duration-quick, 170ms) ease,transform var(--biu-duration-base, 200ms) var(--biu-ease-out, cubic-bezier(.22,1,.36,1))}
[data-biu="card"][data-selected]{background:color-mix(in srgb,rgba(0,0,0,.88) 3.5%,#fff);box-shadow:0 0 0 1px rgba(0,0,0,.18),0 2px 6px -1px rgba(0,0,0,.07)}
@media(hover:hover){[data-biu="card"][data-interactive]:hover:not([data-selected]){transform:translateY(-3px);box-shadow:var(--biu-shadow-card-hover, inset 0 1px 0 #ffffff,0 0 0 .5px rgba(0,0,0,.12),0 14px 28px -10px rgba(0,0,0,.13),0 3px 8px -2px rgba(0,0,0,.06))}}
[data-biu="card"][data-interactive]:active{transform:translateY(0) scale(.985)}
[data-biu="card"][data-interactive]:has([data-biu="card-title"] :focus-visible){outline:2px solid var(--biu-color-focus, rgba(0,96,226,.72));outline-offset:2px}
[data-biu="card"][data-interactive] [data-biu="card-title"] :is(a,button)::after{content:"";position:absolute;inset:0}
[data-biu="card"] :is([data-biu="card-action"],[data-biu="card-content"],[data-biu="card-footer"]) :is(button,a,input,select,textarea){position:relative;z-index:1}
[data-biu="card-header"]{display:flex;align-items:flex-start;gap:var(--biu-space-12, 12px);min-width:0}[data-biu="card-icon"]{display:flex;flex:none;align-items:center;justify-content:center;min-width:20px;min-height:20px;color:inherit;opacity:.7}[data-biu="card-titles"]{display:grid;gap:2px;flex:1;min-width:0}[data-biu="card-title"]{margin:0;font-family:var(--biu-font-heading, var(--biu-font-sans, Inter,InterVariable,ui-sans-serif,system-ui,sans-serif));font-size:14px;line-height:20px;font-weight:700;letter-spacing:-.01em;color:inherit}html:not([data-biu-theme="comic"]) [data-biu="card-title"]{color:#000}[data-biu="card-title"] :is(button,a){font:inherit;color:inherit;text-align:inherit;background:none;border:0;padding:0;text-decoration:none;cursor:pointer}[data-biu="card"][data-interactive] [data-biu="card-title"] :is(button,a):focus-visible{outline:none}[data-biu="card"]:not([data-interactive]) [data-biu="card-title"] :is(button,a):focus-visible{outline:2px solid var(--biu-color-focus, rgba(0,96,226,.72));outline-offset:2px;border-radius:4px}[data-biu="card-description"]{margin:0;color:rgba(0,0,0,.61);font-size:13px;line-height:20px}[data-biu="card-action"]{flex:none}[data-biu="card-content"],[data-biu="card-footer"]{min-width:0}[data-biu="card-footer"]{display:flex;align-items:center;min-height:28px;flex-wrap:wrap;gap:var(--biu-space-8, 8px);color:rgba(0,0,0,.61);font-size:12px;line-height:16px}
@media(prefers-reduced-motion:reduce){[data-biu="card"]{transition:none}}@media(forced-colors:active){[data-biu="card"]{border:1px solid CanvasText}[data-biu="card"][data-selected]{border:2px solid Highlight}}
}
`;
