/// <reference types="@profitstudio/restaurant-engine/vite-env" />
/// <reference types="vite/client" />
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// GFS Neohellenic, drawn in Greece after inscriptions, for everything that is cut: names, headings, prices.
// Alegreya Sans for what is read. Both have Latin and Greek, and both are OFL.
import '@fontsource/gfs-neohellenic/400.css';
import '@fontsource/gfs-neohellenic/700.css';
import '@fontsource/alegreya-sans/latin-400.css';
import '@fontsource/alegreya-sans/latin-700.css';
import '@fontsource/alegreya-sans/greek-400.css';
import { App } from './App';
import './styles.css';

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
