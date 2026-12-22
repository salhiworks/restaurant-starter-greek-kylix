// Finding dishes by the names the owner writes in the website's content, and their Greek names.
import { useMemo } from 'react';
import type { Menu, MenuItem } from '@profitstudio/restaurant-engine';
import { useReadable } from '@profitstudio/restaurant-engine/react';
import { useContent } from './content';
import { isFigure, type FigureKey } from './figures';
import { menu } from './store';

const key = (s: string) => s.trim().toLowerCase();
export const findItem = (m: Menu | null | undefined, name: string): MenuItem | null => (name.trim() ? m?.categories.flatMap((c) => c.items).find((i) => key(i.name) === key(name)) ?? null : null);

export function useDishes() {
  const { menu: m } = useReadable(menu); const c = useContent();
  return useMemo(() => {
    const items = new Map((m?.categories ?? []).flatMap((x) => x.items).map((i) => [key(i.name), i]));
    const greek = new Map(c.list('words.list').map((w) => [key(String(w.name ?? '')), String(w.greek ?? '')]));
    const partOf = new Map((m?.categories ?? []).flatMap((x) => x.items.map((i) => [key(i.name), key(x.name)] as const)));
    const parts = new Map(c.list('menu.parts').map((p) => [key(String(p.name ?? '')), p]));
    const made = new Map(c.list('hero.figures').map((f) => [key(String(f.item ?? '')), f.figure]));
    return {
      find: (name: string) => items.get(key(name)) ?? null,
      greek: (name: string) => greek.get(key(name)) ?? '',
      part: (name: string) => parts.get(key(name)) ?? null,
      /** The figure that makes this dish: its own on the frieze, else the one beside its category. */
      figureOf: (name: string): FigureKey => {
        const own = made.get(key(name)); if (isFigure(own)) return own;
        const f = parts.get(partOf.get(key(name)) ?? '')?.figure; return isFigure(f) ? f : 'diner';
      },
    };
  }, [m, c]);
}
/** The smallest price of a dish that can be ordered now, or its price. */
export const fromPrice = (i: MenuItem): { amount: number | null; from: boolean } => {
  if (!i.variants.length) return { amount: i.price, from: false };
  const open = i.variants.filter((v) => v.available); const list = (open.length ? open : i.variants).map((v) => v.price);
  return { amount: Math.min(...list), from: new Set(i.variants.map((v) => v.price)).size > 1 };
};
