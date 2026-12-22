// The restaurant dashboard: the engine's own screen, untouched. Only the two brand colours are ours.
import { lazy, Suspense, useEffect } from 'react';
import '@profitstudio/restaurant-engine/admin.css';
import { MODE_NOTICES } from '@profitstudio/restaurant-engine';
import { KYLIX_CONTENT } from '../content/schema';
import { site } from '../content/site';
import type { MediaAdapter } from '@profitstudio/restaurant-engine/admin';
import { runtime } from '../lib/engine';
import { Link } from '../lib/router';

// Loaded here and nowhere else, so that no visitor of the website downloads the sign-in code.
const Dashboard = lazy(async () => {
  const [{ RestaurantAdmin }, kit] = await Promise.all([import('@profitstudio/restaurant-engine/admin'), runtime.admin()]);
  return { default: () => <RestaurantAdmin supabase={kit.supabase} media={kit.media as MediaAdapter} locale={site.locale} accent="#a8431a" accentText="#ffffff" site={{ schema: KYLIX_CONTENT, previewUrl: '/' }} /> };
});

export function Admin() {
  useEffect(() => { document.title = 'Dashboard'; }, []);
  if (__RESTAURANT_MODE__ === 'preview') {
    return <main className="plain"><h1 className="t-big">No dashboard here</h1><p className="lead">The dashboard opens once this website is connected to its restaurant.</p><p><Link to="/" className="btn"><span>Back to the website</span></Link></p></main>;
  }
  return (
    <>
      {__RESTAURANT_MODE__ === 'demo' && <p className="admin-note">{MODE_NOTICES.demo.dashboard} <Link to="/">Back to the website</Link></p>}
      <Suspense fallback={<p className="admin-note" role="status">Opening the dashboard…</p>}><Dashboard /></Suspense>
    </>
  );
}
