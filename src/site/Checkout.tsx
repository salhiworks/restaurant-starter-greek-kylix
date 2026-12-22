// Checkout. The scribe writes the order on a tablet: the form is the clay, the tablet is what it says so far.
// Every price, time and refusal comes from the engine; the order is placed against its quote.
import { useEffect, useId, useRef, useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from 'react';
import { MODE_NOTICES, trackingPath, type FulfillmentMethod, type OrderingStatus, type OrderReceipt, type PaymentMethodCode, type Quote, type Slot } from '@profitstudio/restaurant-engine';
import { useReadable } from '@profitstudio/restaurant-engine/react';
import { client, isSimulated } from '../lib/engine';
import { dayLabel, money, timeIn } from '../lib/format';
import { navigate } from '../lib/router';
import { cart, checkout, menu, rememberOrder } from '../lib/store';
import { Figure } from './Art';
import { statusWords } from './StatusLine';
import { PartLink } from './ui';

const PAY: Record<PaymentMethodCode, string> = { cash: 'Cash', card_in_person: 'Card, in person' };
const HOW: Record<FulfillmentMethod, { name: string; figure: 'parcel' | 'rider' }> = { pickup: { name: 'Pick it up', figure: 'parcel' }, delivery: { name: 'Have it brought', figure: 'rider' } };
const plusDays = (date: string, n: number) => new Date(Date.parse(`${date}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const EMPTY = { name: '', phone: '', email: '', line1: '', line2: '', notes: '', note: '' };
const SAMPLE = { ...EMPTY, name: 'Dana Whitlock', phone: '+1 410 555 0186', email: 'dana@guest.example', line1: '41 Ropewalk Lane', line2: 'Second floor' };

function done(r: OrderReceipt) { rememberOrder(r.code, r.trackingToken); navigate(trackingPath(r.trackingToken, '/order-placed'), true); }

/** The times of one day, for the chosen way of getting the food. */
function useSlots(status: OrderingStatus | null, method: FulfillmentMethod, day: string | null) {
  const [got, setGot] = useState<{ day: string; slots: Record<FulfillmentMethod, Slot[]> } | null>(null);
  useEffect(() => {
    if (!day || !status || day === status.date) return;
    let on = true; void client.getOrderingStatus(day).then((r) => { if (on) setGot({ day, slots: r.ok ? { pickup: r.data.methods.pickup.slots, delivery: r.data.methods.delivery.slots } : { pickup: [], delivery: [] } }); });
    return () => { on = false; };
  }, [day, status]);
  if (!day || !status) return [];
  return day === status.date ? status.methods[method].slots : got?.day === day ? got.slots[method] : null;
}

export function Checkout() {
  const { lines, fulfillment } = useReadable(cart); const { ordering: s } = useReadable(menu); const co = useReadable(checkout);
  const [f, setF] = useState(EMPTY); const [pay, setPay] = useState<PaymentMethodCode | null>(null);
  const [day, setDay] = useState<string | null>(null); const [trap, setTrap] = useState('');
  const alertBox = useRef<HTMLDivElement>(null); const form = useRef<HTMLFormElement>(null);
  const method = fulfillment.method; const now = s?.methods[method]; const slots = useSlots(s, method, day);
  const set = (k: keyof typeof EMPTY) => (v: string) => setF((o) => ({ ...o, [k]: v }));
  const change = (patch: Partial<typeof fulfillment>) => cart.setFulfillment({ ...fulfillment, ...patch });

  // An order whose answer was lost before a reload is asked for again, never placed twice.
  useEffect(() => { void checkout.recover().then((r) => { if (r) done(r); }); }, []);
  // The restaurant may offer only one of the two ways.
  useEffect(() => { if (s && !s.methods[method].enabled) { const other = method === 'pickup' ? 'delivery' : 'pickup'; if (s.methods[other].enabled) cart.setFulfillment({ method: other }); } }, [s, method]);
  // "As soon as possible" is not on offer: open today's times.
  useEffect(() => { if (s && now && !now.asap && !day) setDay(s.date); }, [s, now, day]);
  const kinds = s?.paymentMethods.filter((p) => p[method]).map((p) => p.code) ?? []; const only = kinds.join();
  useEffect(() => { const list = only.split(',').filter(Boolean) as PaymentMethodCode[]; setPay((p) => (p && list.includes(p) ? p : list[0] ?? null)); }, [only]);

  const zones = now?.zones ?? []; const zone = zones.find((z) => z.id === fulfillment.zoneId);
  const unready = method === 'delivery' && (!fulfillment.zoneId || (zone?.postcodeRequired && !fulfillment.postcode?.trim())) ? (fulfillment.zoneId ? 'Add your ZIP code to see the price.' : 'Choose your area to see the price.') : day && !fulfillment.requestedAt ? 'Choose a time to see the price.' : '';
  const asked = JSON.stringify([lines.map((l) => [l.key, l.quantity]), fulfillment]);
  useEffect(() => { if (!lines.length || !s || unready) return; const t = window.setTimeout(() => void checkout.refreshQuote(), 250); return () => window.clearTimeout(t); // eslint-disable-next-line
  }, [asked, s, unready]);

  const send = async (e: FormEvent) => {
    e.preventDefault(); if (co.phase === 'placing') return;
    const r = await checkout.submit({ customer: { name: f.name, phone: f.phone, email: f.email || null }, deliveryAddress: method === 'delivery' ? { line1: f.line1, line2: f.line2 || null, notes: f.notes || null } : null, note: f.note, paymentMethod: pay }, trap);
    if (r) { done(r); return; }
    setTrap('');
    requestAnimationFrame(() => (form.current?.querySelector<HTMLElement>('[aria-invalid="true"]') ?? alertBox.current)?.focus());
  };

  if (!lines.length && co.phase !== 'placing') return <div className="plain"><h1 className="t-big">Checkout</h1><p className="lead">There is nothing in your order yet.</p><PartLink className="btn"><span>See the menu</span></PartLink></div>;
  if (!s) return <div className="plain"><h1 className="t-big">Checkout</h1><p role="status">One moment…</p></div>;
  const days = [...Array(s.scheduling.daysAhead + 1).keys()].map((n) => plusDays(s.date, n)).slice(s.scheduling.laterToday ? 0 : 1);
  const q = unready ? null : co.quote; const wrong = co.fields; const field = (id: string) => wrong[id];
  return (
    <form ref={form} className="till" onSubmit={send} noValidate>
      <div className="till-clay">
        <div className="till-top"><h1 className="t-big">Checkout</h1><Figure name="scribe" sizes="460px" eager /></div>
        {!s.accepting && <p className="till-stop" role="status">{statusWords(s)}</p>}

        <fieldset className="till-how"><legend className="t-mid">How</legend>
          {(['pickup', 'delivery'] as const).filter((k) => s.methods[k].enabled).map((k) => (
            <label key={k}><input type="radio" name="how" checked={method === k} onChange={() => { setDay(null); cart.setFulfillment({ method: k }); }} /><Figure name={HOW[k].figure} on={method === k ? 'black' : 'clay'} sizes="300px" /><span>{HOW[k].name}</span></label>
          ))}
        </fieldset>
        {method === 'pickup' && s.business.address.line1 && <p className="till-at">{s.business.address.line1}, {s.business.address.locality}</p>}
        {method === 'delivery' && (
          <div className="till-grid">
            <Field label="Area" problem={field('fulfillment.zoneId')} wide>{(p) => <select {...p} value={fulfillment.zoneId ?? ''} onChange={(e) => change({ zoneId: e.target.value || null })}><option value="">Choose your area</option>{zones.map((z) => <option key={z.id} value={z.id}>{z.name}, {z.fee ? money(z.fee, s.currency) : 'free'}</option>)}</select>}</Field>
            <Text label="Street address" value={f.line1} set={set('line1')} problem={field('deliveryAddress.line1') ?? field('deliveryAddress')} autoComplete="address-line1" wide />
            <Text label="Apartment or floor" optional value={f.line2} set={set('line2')} autoComplete="address-line2" />
            <Text label="ZIP code" optional={!zone?.postcodeRequired} value={fulfillment.postcode ?? ''} set={(v) => change({ postcode: v || null })} problem={field('fulfillment.postcode')} autoComplete="postal-code" inputMode="numeric" />
            <Text label="At the door" optional value={f.notes} set={set('notes')} problem={field('deliveryAddress.notes')} wide />
          </div>
        )}

        <fieldset className="till-when"><legend className="t-mid">When</legend>
          <div className="chips">
            {now?.asap && <label><input type="radio" name="when" checked={!day} onChange={() => { setDay(null); change({ requestedAt: null }); }} /><span>As soon as it is ready, about {now.prepMinutes} minutes</span></label>}
            {days.length > 0 && <label><input type="radio" name="when" checked={!!day} onChange={() => setDay(days[0]!)} /><span>At a time I choose</span></label>}
          </div>
          {day && (
            <div className="till-grid">
              <Field label="Day">{(p) => <select {...p} value={day} onChange={(e) => { setDay(e.target.value); change({ requestedAt: null }); }}>{days.map((d) => <option key={d} value={d}>{dayLabel(d, s.timeZone, s.date)}</option>)}</select>}</Field>
              <Field label="Time" problem={field('fulfillment.requestedAt')}>{(p) => <select {...p} value={fulfillment.requestedAt ?? ''} disabled={!slots?.length} onChange={(e) => change({ requestedAt: e.target.value || null })}><option value="">{slots === null ? 'Looking…' : slots.length ? 'Choose a time' : 'No times this day'}</option>{slots?.map((x) => <option key={x.at} value={x.at} disabled={x.remaining === 0}>{timeIn(x.at, s.timeZone)}{x.remaining === 0 ? ', full' : ''}</option>)}</select>}</Field>
            </div>
          )}
        </fieldset>

        <fieldset className="till-who"><legend className="t-mid">Who</legend>
          {isSimulated && <button type="button" className="till-sample" onClick={() => setF((o) => ({ ...SAMPLE, note: o.note }))}>Fill in sample details</button>}
          <div className="till-grid">
            <Text label="Name" value={f.name} set={set('name')} problem={field('customer.name')} autoComplete="name" />
            <Text label="Phone" value={f.phone} set={set('phone')} problem={field('customer.phone')} autoComplete="tel" type="tel" />
            <Text label="Email" optional={!s.customer.emailRequired} value={f.email} set={set('email')} problem={field('customer.email')} autoComplete="email" type="email" wide />
            <Text label="Anything the kitchen should know" optional value={f.note} set={set('note')} problem={field('note')} wide />
          </div>
          {checkout.honeypot && <input {...checkout.honeypot} type="text" className="sr-only" value={trap} onChange={(e) => setTrap(e.target.value)} />}
        </fieldset>

        <fieldset className="till-pay" aria-invalid={field('paymentMethod') ? true : undefined}><legend className="t-mid">Pay when you get it</legend>
          <div className="chips">{kinds.map((k) => <label key={k}><input type="radio" name="pay" checked={pay === k} onChange={() => setPay(k)} /><span>{PAY[k]}</span></label>)}</div>
          {field('paymentMethod') && <p className="problem">{field('paymentMethod')}</p>}
        </fieldset>
      </div>

      <aside className="tablet" aria-label="Your order"><div className="tablet-in">
        <h2 className="t-mid">Your order</h2>
        <ul>{q
          ? q.lines.map((l, i) => <Written key={i} n={l.quantity} name={l.name} more={[l.variantName, ...l.options.map((o) => o.name)]} amount={money(l.lineTotal, q.currency)} />)
          : lines.map((l) => <Written key={l.key} n={l.quantity} name={l.display.name} more={[l.display.variantName, ...l.display.options]} amount={money(l.display.unitEstimate * l.quantity, s.currency)} />)}</ul>
        <PartLink className="tablet-more">Add something</PartLink>
        <div aria-live="polite">{q ? <Sums q={q} /> : <p className="tablet-wait">{unready || (co.error ? '' : 'Working out the price…')}</p>}</div>
        <div ref={alertBox} tabIndex={-1} role="alert" className="tablet-alert">
          {co.priceChanged && <p>The price changed while you were ordering. Check the new total, then place the order again.</p>}
          {co.error && !co.priceChanged && <p>{co.error.message}</p>}
        </div>
        {isSimulated && <p id="co-demo" className="tablet-demo">{__RESTAURANT_MODE__ === 'demo' ? <><strong>{MODE_NOTICES.demo.order}</strong> Nothing is charged. It lives in this browser only.</> : <><strong>{MODE_NOTICES.preview.title}.</strong> {MODE_NOTICES.preview.body}</>}</p>}
        <button type="submit" className="btn btn--clay" disabled={!q || co.phase === 'placing' || co.phase === 'quoting'} aria-describedby={isSimulated ? 'co-demo' : undefined}><span>{co.phase === 'placing' ? 'Placing…' : 'Place order'}</span>{q && <span>{money(q.total, q.currency)}</span>}</button>
      </div></aside>
    </form>
  );
}

export function Written({ n, name, more, amount }: { n: number; name: string; more: (string | null)[]; amount: string }) {
  const rest = more.filter(Boolean).join(', ');
  return <li><span className="w-n">{n}</span><span className="w-name">{name}{rest && <small>{rest}</small>}</span><span className="w-sum">{amount}</span></li>;
}
/** The amounts of a quote, or of an order already placed. */
export function Sums({ q }: { q: Pick<Quote, 'currency' | 'method' | 'subtotal' | 'deliveryFee' | 'total'> & { tax: { label: string; amount: number; included: boolean } } }) {
  const rows: [string, string][] = [['Food and drinks', money(q.subtotal, q.currency)]];
  if (q.method === 'delivery') rows.push(['Delivery', q.deliveryFee ? money(q.deliveryFee, q.currency) : 'Free']);
  if (q.tax.amount) rows.push([q.tax.included ? `${q.tax.label}, included` : q.tax.label, money(q.tax.amount, q.currency)]);
  return <dl className="sums">{[...rows, ['Total', money(q.total, q.currency)] as [string, string]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
}

type Wire = { id: string; 'aria-invalid'?: true; 'aria-describedby'?: string };
function Field({ label, optional, problem, wide, children }: { label: string; optional?: boolean; problem?: string; wide?: boolean; children(p: Wire): ReactNode }) {
  const id = useId();
  return (
    <div className={`field${wide ? ' field--wide' : ''}`}>
      <label htmlFor={id}>{label}{optional && <span className="field-opt"> (optional)</span>}</label>
      {children({ id, ...(problem ? { 'aria-invalid': true as const, 'aria-describedby': `${id}p` } : {}) })}
      {problem && <p id={`${id}p`} className="problem">{problem}</p>}
    </div>
  );
}
function Text({ label, optional, problem, wide, set, ...rest }: { label: string; optional?: boolean; problem?: string; wide?: boolean; set(v: string): void } & InputHTMLAttributes<HTMLInputElement>) {
  return <Field label={label} optional={optional} problem={problem} wide={wide}>{(p) => <input type="text" {...rest} {...p} required={!optional} onChange={(e) => set(e.target.value)} />}</Field>;
}
