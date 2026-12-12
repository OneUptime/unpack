import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import type { SiteSlug } from './data/sites';
import './index.css';

const root = ReactDOM.createRoot(document.getElementById('root')!);

function start() {
  // Development only: /?og=<site> renders that site's social share card.
  if (import.meta.env.DEV) {
    const og = new URLSearchParams(window.location.search).get('og');
    if (og) {
      void import('./og/OgCard').then(({ default: OgCard }) => root.render(<OgCard slug={og as SiteSlug} />));
      return;
    }
  }
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
}

start();
