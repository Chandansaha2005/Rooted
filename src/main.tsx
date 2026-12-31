import { useGarden } from './store/useGarden.ts';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/archivo-black/400.css';
import './styles/global.css';
import { App } from './App.tsx';

const rootEl = document.getElementById('root');
if (!rootEl) {
  throw new Error('Root element #root not found');
}

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Keep the initial username screen light. Prime offline assets only after entering a garden.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const stop = useGarden.subscribe(({ garden }) => {
    if (!garden) return;
    stop();
    void navigator.serviceWorker.register('/sw.js').catch(() => {
      // Storage may be restricted. IndexedDB and online rendering remain independent.
    });
  });
}
