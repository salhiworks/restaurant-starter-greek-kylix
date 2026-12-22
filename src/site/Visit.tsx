// Visit: the room at noon, then the week cut into the clay like the menu, then where the donkey goes.
// Hours, closures, the address and delivery areas are the engine's.
import { closureOn, isoWeekday, weekSchedule, type DayWindow, type PublicHours } from '@profitstudio/restaurant-engine';
import { useHours, useReadable } from '@profitstudio/restaurant-engine/react';
import { site } from '../content/site';
import { useContent } from '../lib/content';
import { client, demo } from '../lib/engine';
import { money, phone } from '../lib/format';
import { menu } from '../lib/store';
import { Figure, Photo } from './Art';
import { StatusLine } from './StatusLine';
import { PartLink } from './ui';

const again = demo ? { subscribe: (l: () => void) => demo!.subscribe(l) } : undefined;
// A wall-clock time ("17:30") or a calendar date, written the way the restaurant's country writes it.
const utc = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(site.locale, { timeZone: 'UTC', ...o });
const wall = (hhmm: string) => utc({ hour: 'numeric', minute: '2-digit' }).format(new Date(`2024-01-01T${hhmm}:00Z`)).replace(/:00/, '').replace(/[ \u202f]/, '\u00a0');
const weekday = (n: number) => utc({ weekday: 'long' }).format(new Date(Date.UTC(2024, 0, n)));
const date = (d: string) => utc({ month: 'long', day: 'numeric' }).format(new Date(`${d}T12:00:00Z`));
const span = (w: DayWindow) => (w.allDay ? 'All day' : `${wall(w.opens)} to ${wall(w.closes)}`);

export function Visit() {
  const c = useContent(); const { ordering: s } = useReadable(menu); const { hours } = useHours(client, again);
  const room = c.image('visit.image'); const b = s?.business; const a = b?.address; const d = s?.methods.delivery;
  return (
    <div className="visit">
      {room && <Photo path={room.path} w={room.w} alt={room.alt} sizes="100vw" first className="visit-room" />}
      <div className="visit-say">
        <h1 className="t-huge">{c.text('visit.title')}</h1>
        <div>{c.text('visit.body').split(/\n\s*\n/).map((p, i) => <p key={i}>{p}</p>)}</div>
        <div className="visit-where">
          {a?.line1 && <address>{a.line1}<br />{a.locality}, {a.region} {a.postcode}</address>}
          {b?.phone && <a href={`tel:${b.phone}`}>{phone(b.phone)}</a>}
          {c.text('visit.parking') && <p>{c.text('visit.parking')}</p>}
        </div>
      </div>
      {hours && <Week hours={hours}>{s && <StatusLine status={s} />}</Week>}
      {d?.enabled && !!d.zones?.length && s && (
        <section className="visit-out on-black" aria-labelledby="out-h">
          <Figure name="rider" on="black" sizes="(max-width: 699px) 360px, 620px" />
          <div>
            <h2 id="out-h" className="t-big">How far the donkey goes</h2>
            <ul>{d.zones.map((z) => <li key={z.id}><strong>{z.name}</strong><span>{z.fee ? money(z.fee, s.currency) : 'Free'}{z.minimum > 0 && `, from ${money(z.minimum, s.currency)}`}{z.freeOver !== null && z.fee > 0 && `, free over ${money(z.freeOver, s.currency)}`}</span></li>)}</ul>
            <PartLink className="btn btn--clay"><span>See the menu</span></PartLink>
          </div>
        </section>
      )}
    </div>
  );
}

function Week({ hours, children }: { hours: PublicHours; children?: React.ReactNode }) {
  const today = isoWeekday(hours.today); const shut = closureOn(hours, hours.today);
  return (
    <section className="week" aria-labelledby="week-h">
      <div><h2 id="week-h" className="t-big">Hours</h2>{children}</div>
      <table><tbody>{weekSchedule(hours.opening).map((day) => (
        <tr key={day.weekday} aria-current={day.weekday === today ? 'date' : undefined}><th scope="row">{weekday(day.weekday)}</th><td>{day.weekday === today && shut ? 'Closed today' : day.windows.length ? day.windows.map(span).join(', ') : 'Closed'}</td></tr>
      ))}</tbody></table>
      {hours.closures.length > 0 && <p>Also closed {hours.closures.map((x) => (x.startsOn === x.endsOn ? date(x.startsOn) : `${date(x.startsOn)} to ${date(x.endsOn)}`)).join('; ')}.</p>}
    </section>
  );
}
