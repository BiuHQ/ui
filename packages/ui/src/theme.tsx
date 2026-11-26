'use client';
import { useEffect, useLayoutEffect, useRef } from 'react';

export type BiuThemeDefinition = { id: string; css: string };

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;
const themeStack: { token: object; id: string | undefined }[] = [];
let rootInitialTheme: string | null = null;

function syncRootTheme() {
  const root = document.documentElement;
  if (!themeStack.length) {
    if (rootInitialTheme === null) root.removeAttribute('data-biu-theme');
    else root.setAttribute('data-biu-theme', rootInitialTheme);
    rootInitialTheme = null;
    return;
  }
  const activeId = themeStack[themeStack.length - 1].id;
  if (activeId) root.setAttribute('data-biu-theme', activeId);
  else root.removeAttribute('data-biu-theme');
}

export function BiuTheme({ theme }: { theme?: BiuThemeDefinition }) {
  const token = useRef<object | null>(null);
  if (!token.current) token.current = {};
  useIsomorphicLayoutEffect(() => {
    const id = theme?.id;
    const entry = themeStack.find(item => item.token === token.current);
    if (entry) {
      entry.id = id;
    } else {
      if (!themeStack.length) rootInitialTheme = document.documentElement.getAttribute('data-biu-theme');
      themeStack.push({ token: token.current!, id });
    }
    syncRootTheme();
  }, [theme]);
  useIsomorphicLayoutEffect(() => () => {
    const index = themeStack.findIndex(item => item.token === token.current);
    if (index >= 0) themeStack.splice(index, 1);
    syncRootTheme();
  }, []);
  return theme ? <style href={`biu-theme-${theme.id}`} precedence="biu-theme">{theme.css}</style> : null;
}
