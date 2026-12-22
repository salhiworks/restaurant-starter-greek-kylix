// The painted figures: thirteen cut-outs drawn by one hand, all standing on the same ground line.
// src/figures.json is written by the starter's own drawing pass (see PHOTOS.md): the size of each
// cut-out as a share of the frieze's height, and how far its lowest point is from the ground.
import cuts from '../figures.json';

export type FigureKey = 'cook' | 'boy' | 'octopus' | 'fish' | 'bread' | 'oven' | 'goat' | 'oil' | 'scribe' | 'dough' | 'parcel' | 'rider' | 'diner';
export interface Cut { path: string; mask: string; w: number; h: number; foot: number }
export const FIGURES = cuts as Record<FigureKey, Cut>;
export const isFigure = (k: unknown): k is FigureKey => typeof k === 'string' && k in FIGURES;

/** What each drawing shows, for people who cannot see it. */
export const SHOWS: Record<FigureKey, string> = {
  cook: 'a bearded cook turning skewers over a long charcoal grill',
  boy: 'a boy running up with an armful of skewers',
  octopus: 'a fisherman swinging an octopus over his head',
  fish: 'a man with a basket of fish on each end of a pole',
  bread: 'a woman carrying a tall stack of flat breads on her head',
  oven: 'a baker sliding a pan into a domed oven',
  goat: 'a goat stretching its neck toward a bowl of salad',
  oil: 'a man pouring oil from a jug held high',
  scribe: 'a seated man writing an order on a tablet',
  dough: 'a woman dropping dough into a cauldron while a boy steals one behind her back',
  parcel: 'a woman holding out a tied parcel',
  rider: 'a rider on a galloping donkey, parcels flying',
  diner: 'a man on a couch lifting a wide cup beside a full table',
};
