// What every page can ask of the frame: open the order, open a dish, put one straight into the order.
import { createContext, useContext, useEffect, useState, type MouseEvent, type ReactNode } from 'react';
import type { MenuItem } from '@profitstudio/restaurant-engine';
import { navigate } from '../lib/router';

export interface Ui {
  openOrder(): void;
  openDish(item: MenuItem): void;
  /** One press: the dish as it usually comes, straight into the order; when something has to be decided, the dish opens. */
  addDish(item: MenuItem): void;
}
export const UiContext = createContext<Ui | null>(null);
export function useUi(): Ui {
  const ui = useContext(UiContext);
  if (!ui) throw new Error('useUi outside <Frame>');
  return ui;
}

export const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const slug = (name: string) => name.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function useMedia(query: string): boolean {
  const [on, setOn] = useState(() => window.matchMedia(query).matches);
  useEffect(() => { const m = window.matchMedia(query); const f = () => setOn(m.matches); f(); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, [query]);
  return on;
}

/** Scrolls to a part of the home page and moves keyboard focus to its heading (without a second jump). */
export function goTo(id: string) {
  const el = document.getElementById(id);
  if (!el) return false;
  el.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
  document.getElementById(`${id}-h`)?.focus({ preventScroll: true });
  return true;
}
/** A link to a part of the menu: a scroll on the home page, a page change (then a scroll) anywhere else. */
export function PartLink({ id = 'menu', className, children, onClick, current }: { id?: string; className?: string; children: ReactNode; onClick?(): void; current?: boolean }) {
  return (
    <a href={`/#${id}`} className={className} aria-current={current ? 'true' : undefined} onClick={(e: MouseEvent) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      onClick?.();
      if (location.pathname === '/' && goTo(id)) return;
      navigate(`/#${id}`);
    }}>{children}</a>
  );
}
