// After the order. The frieze tells it: five figures on one line, one for each step. A step that has not
// happened is only scored into the clay, as a painter drew before filling in; when the restaurant reaches it,
// the figure is painted. The engine's status and times decide everything here.
import { useEffect, useRef, useState } from 'react';
import { MODE_NOTICES, readTrackingToken, trackingPath, type OrderReason, type OrderStatus, type TrackedOrder } from '@profitstudio/restaurant-engine';
import { useReadable, useTracking } from '@profitstudio/restaurant-engine/react';
import { client, isSimulated } from '../lib/engine';
import type { FigureKey } from '../lib/figures';
import { money, phone, timeIn } from '../lib/format';
import { Link, onNavigate } from '../lib/router';
import { menu, myOrders } from '../lib/store';
import { Figure } from './Art';
import { Sums, Written } from './Checkout';
import { calm, PartLink } from './ui';

type Step = { status: OrderStatus; figure: FigureKey; name: string; says: string };
const STEP = (delivery: boolean): Step[] => [
  { status: 'received', figure: 'scribe', name: 'Written down', says: 'We have your order. The kitchen is reading it.' },
  { status: 'accepted', figure: 'boy', name: 'Accepted', says: 'The kitchen said yes and is getting everything out.' },
  { status: 'preparing', figure: 'cook', name: 'Cooking', says: 'It is being made now.' },
  delivery ? { status: 'out_for_delivery', figure: 'rider', name: 'On its way', says: 'It has left the kitchen and is coming to you.' } : { status: 'ready', figure: 'parcel', name: 'Ready', says: 'It is packed. Come and get it.' },
  { status: 'completed', figure: 'diner', name: delivery ? 'Delivered' : 'Picked up', says: 'It is yours. Eat while it is hot.' },
];
const ENDED: Partial<Record<OrderStatus, string>> = { rejected: 'The kitchen could not take it', cancelled: 'This order was cancelled', expired: 'Nobody answered in time', no_show: 'This order was not picked up' };
const WHY: Record<OrderReason, string> = { sold_out: 'Something in it had sold out.', closing: 'The kitchen was closing.', too_busy: 'The grill was full.', outside_area: 'The address is outside the delivery area.', customer_request: 'You asked us to cancel it.', test: 'It was a test order.', other: '' };

/** The secret of an order is in the address after #t=, so it never reaches a server. */
function useToken() {
  const [t, setT] = useState(() => readTrackingToken(location.hash));
  // The website's own links change the address without a hashchange: listen to both.
  useEffect(() => { const on = () => setT(readTrackingToken(location.hash)); const off = onNavigate(on); window.addEventListener('hashchange', on); return () => { off(); window.removeEventListener('hashchange', on); }; }, []);
  return t;
}
export const OrderPlaced = () => <Follow placed />;
export const Track = () => <Follow />;

function Follow({ placed }: { placed?: boolean }) {
  const token = useToken();
  if (!token) return <Mine />;
  return <Order key={token} token={token} placed={placed} />;
}

function Mine() {
  const list = myOrders();
  return (
    <div className="plain">
      <h1 className="t-big">Track your order</h1>
      {list.length
        ? <><p className="lead">Orders from this browser:</p><ul className="mine">{list.map((o) => <li key={o.code}><a className="btn" href={trackingPath(o.token)}><span>{o.code}</span></a></li>)}</ul></>
        : <><p className="lead">Open the link you got when you ordered. Orders from this browser also show up here.</p><PartLink className="btn"><span>See the menu</span></PartLink></>}
    </div>
  );
}

function Order({ token, placed }: { token: string; placed?: boolean }) {
  const { status, order: o } = useTracking(client, token, { pollMs: isSimulated ? 4000 : 15000 }); const { ordering } = useReadable(menu);
  if (!o) {
    if (status === 'loading') return <div className="plain"><h1 className="t-big">Your order</h1><p role="status">Looking for it…</p></div>;
    const gone = status === 'not_found';
    return <div className="plain"><h1 className="t-big">{gone ? 'No order at this link' : 'No connection'}</h1><p className="lead">{gone ? 'Check that the whole link was copied.' : 'We keep trying. Your order is safe with the restaurant.'}</p></div>;
  }
  const zone = ordering?.timeZone ?? 'UTC'; const steps = STEP(o.method === 'delivery');
  // "Ready" for a delivery is still the kitchen's step: the parcel waits for the rider.
  const at = Math.max(0, steps.findIndex((s) => s.status === (o.method === 'delivery' && o.status === 'ready' ? 'preparing' : o.status)));
  const ended = ENDED[o.status]; const said = ended ? (o.reason ? WHY[o.reason] : '') : o.method === 'delivery' && o.status === 'ready' ? 'It is packed and waiting for the rider.' : steps[at]!.says;
  const open = !ended && o.status !== 'completed';
  return (
    <div className="told">
      <div className="told-top" aria-live="polite">
        <h1 className="t-huge">{ended ?? (placed && o.status === 'received' ? 'Your order is in' : steps[at]!.name)}</h1>
        {said && <p className="lead">{said}</p>}
        {open && <p className="told-time">{o.requestedAt ? 'For' : o.method === 'delivery' ? 'With you around' : 'Ready around'} <strong>{timeIn(o.requestedAt ?? o.estimatedReadyAt, zone, !!o.requestedAt)}</strong></p>}
      </div>
      <Procession o={o} steps={steps} at={ended ? -1 : at} zone={zone} />
      <div className="told-more">
        <section className="tablet" aria-label="What you ordered">
          <h2 className="t-mid">Order {o.code}</h2>
          <ul>{o.lines.map((l, i) => <Written key={i} n={l.quantity} name={l.name} more={[l.variantName, ...l.options.map((x) => x.name)]} amount={money(l.lineTotal, o.currency)} />)}</ul>
          <Sums q={o} />
          {__RESTAURANT_MODE__ !== 'production' && <p className="tablet-demo"><strong>{__RESTAURANT_MODE__ === 'demo' ? MODE_NOTICES.demo.order : 'Preview: nobody receives this.'}</strong></p>}
        </section>
        <section className="told-help">
          {placed && <><h2 className="t-mid">Keep this link</h2><p>It opens this order again, on any phone. Only share it with whoever is eating.</p><a className="btn" href={trackingPath(token)}><span>Open the tracking page</span></a></>}
          {o.business.phone && <p>Something wrong? Call <a href={`tel:${o.business.phone}`}>{phone(o.business.phone)}</a> and say {o.code}.</p>}
          {__RESTAURANT_MODE__ === 'demo' && open && <p><Link to="/admin#/orders">View demo dashboard</Link> and move this order along: each step paints a figure here.</p>}
          {ended && <PartLink className="btn"><span>Back to the menu</span></PartLink>}
        </section>
      </div>
    </div>
  );
}

function Procession({ o, steps, at, zone }: { o: TrackedOrder; steps: Step[]; at: number; zone: string }) {
  const row = useRef<HTMLOListElement>(null);
  // On a phone one figure fills the line: the current one is brought to the middle.
  useEffect(() => { const box = row.current; const li = box?.children[Math.max(0, at)] as HTMLElement | undefined; if (box && li) box.scrollTo({ left: li.offsetLeft + li.offsetWidth / 2 - box.clientWidth / 2, behavior: calm() ? 'auto' : 'smooth' }); }, [at]);
  return (
    <ol ref={row} className="acts" aria-label="Steps" tabIndex={0}>
      {steps.map((s, i) => {
        const time = o.timeline.find((t) => t.status === s.status)?.at; const painted = !!time || i <= at;
        return (
          <li key={s.status} data-act={i === at ? 'now' : painted ? 'done' : 'later'} aria-current={i === at ? 'step' : undefined}>
            <Figure name={s.figure} sizes="(max-width: 699px) 480px, 440px" eager />
            <strong>{s.name}</strong>
            <span>{time ? timeIn(time, zone) : <span className="sr-only">not yet</span>}</span>
          </li>
        );
      })}
    </ol>
  );
}
