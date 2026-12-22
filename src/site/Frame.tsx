// The frame of every page: the line of words (under the frieze at home, on top elsewhere), the item
// window, the order, and the foot of the pot.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { MODE_NOTICES, type MenuItem } from '@profitstudio/restaurant-engine';
import { createItemSelection } from '@profitstudio/restaurant-engine/storefront';
import { useReadable } from '@profitstudio/restaurant-engine/react';
import { useContent } from '../lib/content';
import { demo, isSimulated } from '../lib/engine';
import type { FigureKey } from '../lib/figures';
import { phone, price } from '../lib/format';
import { isBundledPicture, itemImage } from '../lib/images';
import { Link, navigate, usePath } from '../lib/router';
import { cart, forgetMyOrders, menu } from '../lib/store';
import { Figure } from './Art';
import { DishWindow } from './DishWindow';
import { OrderDialog } from './Order';
import { PartLink, slug, UiContext, useMedia, useUi, type Ui } from './ui';

const PAGES = [{ to: '/the-pot', label: 'The pot' }, { to: '/visit', label: 'Visit' }, { to: '/track', label: 'Track' }];
/** Pages where the order is already the whole page: no order button. */
const ORDER_PAGES = ['/cart', '/checkout', '/order-placed'];
const SITE_IMAGES = ['noon.image', 'noon.tall', 'pot.image', 'visit.image'];
const FOOT: FigureKey[] = ['boy', 'fish', 'bread', 'rider', 'goat', 'dough', 'octopus', 'parcel'];

/** The order, one button at every width: in the line on a wide window, under the thumb on a phone. */
function OrderButton() {
  const { openOrder } = useUi(); const { itemCount, lines } = useReadable(cart); const { menu: m } = useReadable(menu);
  // A display estimate from the engine's own line estimates; checkout shows the engine's quote.
  const sum = lines.reduce((n, l) => n + l.display.unitEstimate * l.quantity, 0);
  const total = itemCount > 0 && m ? price(sum, m.currency) : '';
  return (
    <button type="button" className="order-btn" onClick={openOrder} aria-haspopup="dialog">
      <span className="sr-only">{itemCount ? `Your order, ${itemCount} ${itemCount === 1 ? 'item' : 'items'}, ${total}` : 'Your order, empty'}</span>
      <span aria-hidden="true">{itemCount ? `Order (${itemCount})` : 'Order'}</span>{total && <span aria-hidden="true" className="order-sum" key={sum}>{total}</span>}
    </button>
  );
}

/** The engraved line. At home it lies under the frieze, then stays on top and becomes the menu's own index. */
export function Bar({ home }: { home?: boolean }) {
  const c = useContent(); const path = usePath().replace(/\/+$/, '') || '/';
  const { menu: m } = useReadable(menu);
  const mark = useRef<HTMLDivElement>(null); const list = useRef<HTMLDivElement>(null);
  const [past, setPast] = useState(false); const [here, setHere] = useState('');
  const phoneSize = useMedia('(max-width: 699px)');
  const parts = (m?.categories ?? []).filter((x) => x.items.length);
  useEffect(() => {
    if (!home) return;
    let raf = 0;
    const read = () => {
      raf = 0; const top = mark.current?.getBoundingClientRect().top ?? 1; setPast(top < -8);
      let now = ''; document.querySelectorAll<HTMLElement>('[data-part]').forEach((s) => { if (s.getBoundingClientRect().top < window.innerHeight * 0.4) now = s.id; }); setHere(now);
    };
    const on = () => { raf ||= requestAnimationFrame(read); };
    read(); window.addEventListener('scroll', on, { passive: true }); window.addEventListener('resize', on);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', on); window.removeEventListener('resize', on); };
  }, [home, m]);
  // The part being read stays in sight when the index is wider than the window.
  useEffect(() => { const box = list.current; const el = box?.querySelector<HTMLElement>('[aria-current]'); if (box && el && past) box.scrollTo({ left: el.offsetLeft - box.clientWidth / 2 + el.clientWidth / 2 }); }, [here, past]);
  const ordering = ORDER_PAGES.includes(path);
  const index = !!home && past && parts.length > 0;
  return (
    <>
      {home && <div ref={mark} aria-hidden="true" />}
      <div className="bar" data-index={index || undefined}>
        <Link to="/" className="brand" aria-label={`${c.text('brand.name')}, home`}>{c.text('brand.name')}</Link>
        <nav aria-label={index ? 'Menu' : 'Pages'}>
          <div className="bar-links" ref={list} key={String(index)}>
            {index
              ? parts.map((p) => <PartLink key={p.id} id={slug(p.name)} current={here === slug(p.name)}>{p.name}</PartLink>)
              : <><PartLink>Menu</PartLink>{PAGES.map((p) => <Link key={p.to} to={p.to} aria-current={path === p.to ? 'page' : undefined}>{p.label}</Link>)}</>}
          </div>
        </nav>
        {!ordering && !phoneSize && <OrderButton />}
      </div>
      {!ordering && phoneSize && <div className="thumb"><PartLink>Menu</PartLink><OrderButton /></div>}
    </>
  );
}

export function Frame({ children }: { children: ReactNode }) {
  const { menu: m, ordering } = useReadable(menu);
  const path = usePath().replace(/\/+$/, '') || '/'; const c = useContent();
  const [orderOpen, setOrderOpen] = useState(false); const [dish, setDish] = useState<MenuItem | null>(null);
  const [toast, setToast] = useState<{ id: number; name?: string; text?: string } | null>(null); const timer = useRef(0);
  const say = useCallback((t: { name?: string; text?: string }) => { window.clearTimeout(timer.current); setToast({ id: Date.now(), ...t }); timer.current = window.setTimeout(() => setToast(null), 4500); }, []);
  const ui = useMemo<Ui>(() => ({
    openOrder: () => { setToast(null); if (location.pathname === '/checkout') navigate('/cart'); else setOrderOpen(true); },
    openDish: setDish,
    addDish: (item) => { const line = createItemSelection(item).confirm(); if (!line) { setDish(item); return; } cart.add(line); say({ name: item.name }); },
  }), [say]);
  useEffect(() => { setOrderOpen(false); setDish(null); }, [path]);

  // Production only: whether anything on the site is still one of the starter's AI pictures.
  const usesBundled = useMemo(() => !isSimulated && (path === '/' || path === '/the-pot' || SITE_IMAGES.some((id) => isBundledPicture(c.image(id)?.path)) || (m?.categories ?? []).some((x) => x.items.some((i) => isBundledPicture(itemImage(i))))), [c, m, path]);
  // Demo and preview: the demo back to its fixture, in this browser only. Production folds it away.
  const resetDemo = __RESTAURANT_MODE__ !== 'production' ? () => {
    if (!demo || !confirm('Reset the demo? Orders and changes made in this browser are removed.')) return;
    demo.reset(); cart.clear(); forgetMyOrders(); void menu.load(); navigate('/');
    document.getElementById('main')?.focus({ preventScroll: true }); say({ text: 'The demo is reset.' });
  } : undefined;
  const notice = MODE_NOTICES[__RESTAURANT_MODE__ === 'demo' ? 'demo' : 'preview'];
  const a = ordering?.business.address;
  const links = c.list('footer.links').map((x) => x.link as { href: string; label?: string } | null).filter((l): l is { href: string; label?: string } => !!l);
  return (
    <UiContext.Provider value={ui}>
      <div className="site" data-page={path === '/' ? 'home' : path.slice(1)}>
        <a className="skip" href="#main">Skip to content</a>
        {path !== '/' && <header><Bar /></header>}
        <main id="main" tabIndex={-1}>{children}</main>
        <footer className="foot">
          <div className="foot-line" aria-hidden="true">{FOOT.map((f) => <Figure key={f} name={f} sizes="240px" />)}</div>
          <div className="foot-in">
            <div>
              <p className="foot-name">{c.text('brand.name')}</p>
              {a && <address>{a.line1}{a.line2 ? `, ${a.line2}` : ''}<br />{[a.locality, a.region].filter(Boolean).join(', ')} {a.postcode}</address>}
            </div>
            <nav aria-label="Everything" className="foot-links"><PartLink>Menu</PartLink>{PAGES.map((p) => <Link key={p.to} to={p.to}>{p.label}</Link>)}</nav>
            <div className="foot-links">
              {ordering?.business.phone && <a href={`tel:${ordering.business.phone}`}>{phone(ordering.business.phone)}</a>}
              {links.map((l, i) => <a key={i} href={l.href} rel="noopener">{l.label || l.href.replace(/^(mailto|tel):/, '')}</a>)}
              <Link to="/admin">{__RESTAURANT_MODE__ === 'demo' ? 'Demo dashboard' : 'Restaurant dashboard'}</Link>
              {__RESTAURANT_MODE__ !== 'production' && <button type="button" onClick={resetDemo}>{MODE_NOTICES.demo.reset}</button>}
            </div>
            <div className="foot-notes">
              {c.text('footer.note') && <p>{c.text('footer.note')}</p>}
              {__RESTAURANT_MODE__ !== 'production' && <p><strong>{notice.title}.</strong> {notice.body}</p>}
              {/* The bundled pictures are AI illustrations: the demo and preview always say so; a live site only while it shows one. */}
              {isSimulated ? <p>The photographs and the painted figures are AI illustrations made for this demo.</p> : usesBundled && <p>Illustrative food pictures made with AI.</p>}
            </div>
          </div>
        </footer>
        <OrderDialog open={orderOpen} onClose={() => setOrderOpen(false)} />
        {dish && m && <DishWindow item={dish} currency={m.currency} onClose={(did) => { if (did) say({ name: dish.name }); setDish(null); }} />}
        <div className="toast-at" role="status" aria-live="polite">
          {toast && <div className="toast" key={toast.id}>{toast.name ? <><p><strong>{toast.name}</strong> is in your order.</p><button type="button" onClick={ui.openOrder}>See order</button></> : <p>{toast.text}</p>}</div>}
        </div>
      </div>
    </UiContext.Provider>
  );
}
