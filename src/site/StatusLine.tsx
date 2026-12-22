// Whether the kitchen is taking orders, in one sentence. The engine decides; these are only the words.
import type { OrderingStatus } from '@profitstudio/restaurant-engine';
import { timeIn } from '../lib/format';

export function statusWords(s: OrderingStatus): string {
  const opens = s.nextOpenAt ? timeIn(s.nextOpenAt, s.timeZone, true) : '';
  if (s.refusal === 'ORDERING_PAUSED') return s.pauseMessage || (s.pauseUntil ? `No new orders until ${timeIn(s.pauseUntil, s.timeZone)}` : 'No new orders for the moment');
  if (s.refusal) return 'Not taking orders online';
  if (!s.openNow) return opens ? `Closed now, open ${opens}` : 'Closed now';
  const { pickup, delivery } = s.methods;
  const soon = [pickup.enabled && pickup.asap ? `pickup in ${pickup.prepMinutes} minutes` : '', delivery.enabled && delivery.asap ? `delivery in ${delivery.prepMinutes}` : ''].filter(Boolean).join(', ');
  return soon ? `Taking orders: ${soon}` : 'Taking orders';
}
export const StatusLine = ({ status }: { status: OrderingStatus }) => <p className="status" data-open={(status.accepting && status.openNow) || undefined}>{statusWords(status)}</p>;
