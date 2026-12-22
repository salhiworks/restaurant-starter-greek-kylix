import { useEffect, type ReactNode } from 'react';
import { ContentProvider, useContent } from './lib/content';
import { demo } from './lib/engine';
import { usePath } from './lib/router';
import { menu } from './lib/store';
import { Admin } from './site/Admin';
import { Checkout } from './site/Checkout';
import { Frame } from './site/Frame';
import { Home } from './site/Home';
import { OrderPage } from './site/Order';
import { Story } from './site/Story';
import { OrderPlaced, Track } from './site/Track';
import { PartLink } from './site/ui';
import { Visit } from './site/Visit';

const Lost = () => <div className="plain"><h1 className="t-big">This side is unpainted</h1><p className="lead">There is no page at this address.</p><PartLink className="btn"><span>See the menu</span></PartLink></div>;
const PAGES: Record<string, { title: string; page: ReactNode }> = {
  '/the-pot': { title: 'The pot', page: <Story /> },
  '/visit': { title: 'Visit', page: <Visit /> },
  '/cart': { title: 'Your order', page: <OrderPage /> },
  '/checkout': { title: 'Checkout', page: <Checkout /> },
  '/order-placed': { title: 'Order placed', page: <OrderPlaced /> },
  '/track': { title: 'Track your order', page: <Track /> },
};

// index.html carries the home page's title, for search engines; it comes back when a visitor returns home.
const HOME_TITLE = document.title;
function Title({ of }: { of: string | null }) {
  const name = useContent().text('brand.name');
  useEffect(() => { document.title = of === null ? HOME_TITLE : `${of} · ${name}`; }, [of, name]);
  return null;
}

export function App() {
  const path = usePath().replace(/\/+$/, '') || '/';
  useEffect(() => { void menu.load(); }, [path]);
  useEffect(() => demo?.subscribe(() => void menu.load()), []);
  if (path === '/admin') return <Admin />;
  const home = path === '/'; const at = PAGES[path];
  return <ContentProvider><Title of={home ? null : at?.title ?? 'Not found'} /><Frame>{home ? <Home /> : at?.page ?? <Lost />}</Frame></ContentProvider>;
}
