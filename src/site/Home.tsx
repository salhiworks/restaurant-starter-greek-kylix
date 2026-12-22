// Home: the pot, then noon, then the menu.
import { useEffect, useMemo } from 'react';
import { useReadable } from '@profitstudio/restaurant-engine/react';
import { useContent } from '../lib/content';
import { findItem, fromPrice, useDishes } from '../lib/dishes';
import { isFigure } from '../lib/figures';
import { price } from '../lib/format';
import { menu } from '../lib/store';
import { Photo } from './Art';
import { Bar } from './Frame';
import { Inscription } from './Inscription';
import { MenuBoard } from './MenuBoard';
import { Pot, type Stop } from './Pot';
import { StatusLine } from './StatusLine';
import { goTo, useUi } from './ui';

export function Home() {
  const c = useContent(); const { menu: m, ordering } = useReadable(menu); const { openDish } = useUi();
  const stops = useMemo<Stop[]>(() => c.list('hero.figures').flatMap((f) => (isFigure(f.figure) ? [{ figure: f.figure, item: findItem(m, String(f.item ?? '')) }] : [])), [c, m]);
  // A link to a part of the menu (/#meze) from another page or from outside: there once the menu is.
  const ready = !!m;
  useEffect(() => { const id = location.hash.slice(1); if (ready && /^[A-Za-z][\w-]*$/.test(id)) requestAnimationFrame(() => goTo(id)); }, [ready]);
  return (
    <>
      <div className="hero">
        <Inscription text={c.text('hero.line')} />
        {stops.length > 0 && <Pot stops={stops} currency={m?.currency} onPick={openDish} />}
        <div className="hero-say">
          <p className="hero-what">{c.text('brand.what')}</p>
          {ordering && <StatusLine status={ordering} />}
        </div>
      </div>
      <Bar home />
      <Noon />
      <MenuBoard />
    </>
  );
}

/** The turn: from paint to food. One photograph as large as the window, and the dish it shows. */
function Noon() {
  const c = useContent(); const { menu: m } = useReadable(menu); const { greek } = useDishes(); const { openDish } = useUi();
  const wide = c.image('noon.image'); const tall = c.image('noon.tall') ?? wide;
  const item = findItem(m, c.text('noon.item')); const p = item && fromPrice(item);
  if (!wide && !item) return null;
  return (
    <section className="noon" aria-label={item?.name ?? 'From the kitchen'}>
      {wide && <Photo path={wide.path} w={wide.w} alt={wide.alt} sizes="100vw" className="noon-wide" />}
      {tall && <Photo path={tall.path} w={tall.w} alt={tall.alt} sizes="100vw" className="noon-tall" />}
      {item && m && (
        <div className="noon-say">
          <h2 className="t-big">{item.name}</h2>
          <div className="noon-words">{greek(item.name) && <p lang="el" className="greek">{greek(item.name)}</p>}<p>{item.description}</p></div>
          {item.available
            ? <button type="button" className="btn btn--clay" onClick={() => openDish(item)}><span>Choose and add</span>{p?.amount != null && <span>{p.from && 'from '}{price(p.amount, m.currency)}</span>}</button>
            : <p className="gone">Sold out today</p>}
        </div>
      )}
    </section>
  );
}
