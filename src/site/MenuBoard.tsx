// The menu: an inscription in columns between photographs. A category is laid out as the owner chose in the
// website's content (a photograph per dish, one photograph with the dishes in columns, or words alone);
// every category and every dish on the engine's menu is shown whatever is written there.
import { useReadable } from '@profitstudio/restaurant-engine/react';
import type { Menu, MenuItem } from '@profitstudio/restaurant-engine';
import type { ImageValue } from '@profitstudio/restaurant-engine';
import { useContent } from '../lib/content';
import { fromPrice, useDishes } from '../lib/dishes';
import { isFigure } from '../lib/figures';
import { price } from '../lib/format';
import { itemImage } from '../lib/images';
import { menu } from '../lib/store';
import { Figure, Photo } from './Art';
import { slug, useUi } from './ui';

type Category = Menu['categories'][number];
/** How many photographs stand in each row, so that no two rows in a category are the same. "wide" is one with its words beside it. */
type Row = 'wide' | 'ab' | 'ba' | 'three';
const COUNT: Record<Row, number> = { wide: 1, ab: 2, ba: 2, three: 3 };
const ROWS: Record<number, Row[]> = { 1: ['wide'], 2: ['ab'], 3: ['wide', 'ba'], 4: ['ab', 'ba'], 5: ['wide', 'ba', 'ab'], 6: ['wide', 'three', 'ab'], 7: ['ab', 'three', 'ba'] };
function rowsOf(items: MenuItem[]): { row: Row; items: MenuItem[] }[] {
  const out: { row: Row; items: MenuItem[] }[] = []; let left = items;
  while (left.length) for (const row of ROWS[Math.min(7, left.length)]!) { out.push({ row, items: left.slice(0, COUNT[row]) }); left = left.slice(COUNT[row]); if (!left.length) break; }
  return out;
}
const SIZES: Record<Row, [string, string]> = { wide: ['(max-width: 699px) 100vw, 67vw', ''], ab: ['(max-width: 699px) 50vw, 59vw', '(max-width: 699px) 50vw, 42vw'], ba: ['(max-width: 699px) 50vw, 42vw', '(max-width: 699px) 50vw, 59vw'], three: ['(max-width: 699px) 100vw, 34vw', '(max-width: 699px) 50vw, 34vw'] };

export function MenuBoard() {
  const { menu: m, error } = useReadable(menu) as { menu: Menu | null; error?: unknown };
  const c = useContent();
  if (!m) return <section id="menu" className="menu menu--wait"><h2 id="menu-h" tabIndex={-1} className="t-big">Menu</h2><p role="status">{error ? 'The menu could not be loaded. Reload the page, or call us.' : 'The menu is on its way…'}</p></section>;
  return (
    <div id="menu" className="menu">
      <h2 id="menu-h" tabIndex={-1} className="sr-only">Menu</h2>
      {c.on('notice.show') && c.text('notice.text') && <p className="notice">{c.text('notice.text')}</p>}
      {m.categories.filter((x) => x.items.length).map((x, i) => <Part key={x.id} category={x} n={i} currency={m.currency} />)}
    </div>
  );
}

function Part({ category, n, currency }: { category: Category; n: number; currency: string }) {
  const d = useDishes(); const set = d.part(category.name);
  const look = String(set?.look ?? 'plates'); const ground = set ? String(set.ground) : n % 2 ? 'black' : 'clay';
  const figure = isFigure(set?.figure) ? set.figure : null; const table = look === 'table' ? (set?.image as ImageValue | null) : null;
  const pictured = look === 'plates' ? category.items.filter((i) => itemImage(i)) : [];
  const written = category.items.filter((i) => !pictured.includes(i));
  const id = slug(category.name);
  return (
    <section id={id} data-part className={`part on-${ground}`} aria-labelledby={`${id}-h`}>
      <header className="part-head">
        <h3 id={`${id}-h`} tabIndex={-1} className="t-huge">{category.name}</h3>
        {category.description && <p className="part-say">{category.description}</p>}
        {figure && <Figure name={figure} on={ground === 'black' ? 'black' : 'clay'} sizes="(max-width: 699px) 300px, 480px" />}
      </header>
      {table && <Photo path={table.path} w={table.w} alt={table.alt} sizes="100vw" className="table" />}
      {rowsOf(pictured).map((r, k) => (
        <div key={k} className={`row row--${r.row}`} data-side={k % 2 ? 'right' : 'left'}>
          {r.items.map((it, j) => (
            <article key={it.id} className="dish dish--pic" data-gone={!it.available || undefined}>
              <Photo path={itemImage(it)!} sizes={SIZES[r.row][Math.min(j, 1)] || SIZES[r.row][0]} className="dish-pic" />
              <Entry item={it} currency={currency} />
            </article>
          ))}
        </div>
      ))}
      {written.length > 0 && <div className="columns" data-n={written.length}>{written.map((it) => <article key={it.id} className="dish" data-gone={!it.available || undefined}><Entry item={it} currency={currency} /></article>)}</div>}
    </section>
  );
}

function Entry({ item, currency }: { item: MenuItem; currency: string }) {
  const { openDish, addDish } = useUi(); const greek = useDishes().greek(item.name); const p = fromPrice(item);
  return (
    <div className="entry">
      <h4 className="entry-name">{item.available ? <button type="button" onClick={() => openDish(item)}>{item.name}</button> : item.name}</h4>
      {greek && <p lang="el" className="greek">{greek}</p>}
      {item.description && <p className="entry-say">{item.description}</p>}
      <p className="entry-price">{item.available ? <>{p.amount !== null && <>{p.from && <small>from </small>}{price(p.amount, currency)}</>}</> : <span className="gone">Sold out today</span>}</p>
      {item.available && <button type="button" className="plus" aria-label={`Add ${item.name}`} onClick={() => addDish(item)}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3v14M3 10h14" /></svg></button>}
    </div>
  );
}
