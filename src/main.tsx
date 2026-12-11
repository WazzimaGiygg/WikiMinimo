import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';
import { bootTypeScriptEmulator } from './vm/tsEmulator.ts';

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
