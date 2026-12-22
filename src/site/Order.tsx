// The order, carried by the donkey: a panel over any page, or the /cart page. Amounts here are the
// engine's own estimate; the price that counts is the quote on the checkout page.
import { useEffect, useRef } from 'react';
import { useReadable } from '@profitstudio/restaurant-engine/react';
import type { CartLine } from '@profitstudio/restaurant-engine/storefront';
import { useDishes } from '../lib/dishes';
import { money } from '../lib/format';
import { itemImage } from '../lib/images';
import { Link } from '../lib/router';
import { cart, menu } from '../lib/store';
import { Figure, Photo } from './Art';
import { Close, Stepper } from './DishWindow';
import { PartLink } from './ui';

export function OrderDialog({ open, onClose }: { open: boolean; onClose(): void }) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = box.current; if (!d) return; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  return (
    <dialog ref={box} className="load" aria-labelledby="load-h" onClose={onClose} onClick={(e) => { if (e.target === box.current) onClose(); }}>
      {open && <Load leave={onClose} />}
    </dialog>
  );
}
export const OrderPage = () => <div className="load-page"><Load /></div>;

function Load({ leave }: { leave?(): void }) {
  const { lines } = useReadable(cart); const { menu: m, ordering } = useReadable(menu);
  const sum = m && ordering && lines.length ? cart.estimate(m, ordering) : null;
  const Name = leave ? 'h2' : 'h1';
  return (
    <>
      <div className="load-top"><Name id="load-h" className="t-big">Your order</Name>{leave && <Close onClick={leave} />}<Figure name="rider" sizes="420px" /></div>
      {lines.length === 0
        ? <div className="load-none"><p className="lead">The donkey is ready. There is nothing on it.</p><PartLink className="btn" onClick={leave}><span>See the menu</span></PartLink></div>
        : <>
          <ul className="load-lines">{lines.map((l) => <Row key={l.key} line={l} currency={m?.currency} />)}</ul>
          <div className="load-foot">
            {sum?.ok && <p className="load-sum"><span>Before tax and delivery</span><strong>{money(sum.data.subtotal, sum.data.currency)}</strong></p>}
            {sum && !sum.ok && sum.error.code === 'BELOW_MINIMUM' && m && <p className="load-sum">The smallest order is {money(Number(sum.error.minimum), m.currency)}.</p>}
            <Link to="/checkout" className="btn btn--slip" onClick={leave}><span>Checkout</span></Link>
          </div>
        </>}
    </>
  );
}

function Row({ line, currency }: { line: CartLine; currency?: string }) {
  const { find, figureOf } = useDishes(); const { display: d } = line; const item = find(d.name); const path = item && itemImage(item);
  const chosen = [d.variantName, ...d.options].filter(Boolean).join(', ');
  return (
    <li>
      <span className="load-pic" aria-hidden="true">{path ? <Photo path={path} sizes="110px" /> : <Figure name={figureOf(d.name)} on="black" sizes="110px" />}</span>
      <div className="load-what"><strong>{d.name}</strong>{chosen && <p>{chosen}</p>}{line.instructions && <p>“{line.instructions}”</p>}</div>
      <Stepper value={line.quantity} max={item?.maxQuantity} label={`Quantity of ${d.name}`} of={d.name} onChange={(n) => cart.setQuantity(line.key, n)} onRemove={() => cart.remove(line.key)} />
      {currency && <span className="load-price">{money(d.unitEstimate * line.quantity, currency)}</span>}
    </li>
  );
}
