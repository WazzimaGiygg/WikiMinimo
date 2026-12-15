import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';
import { bootTypeScriptEmulator } from './vm/tsEmulator.ts';

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  try {
    registerSW({ immediate: true });
  } catch {
    // Ignore service worker registration errors in restricted contexts
  }
}

void bootTypeScriptEmulator()
  .then(({ mountElement }) => {
    createRoot(mountElement).render(
      <StrictMode>
        <ErrorBoundary>
          <App />
        </ErrorBoundary>
      </StrictMode>
    );
  })
  .catch(() => {
    // Blocked by anti-tracker gate or invalid MWML specification
  });
