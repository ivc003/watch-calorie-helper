import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../styles/base.css';

function App() {
  return (
    <main className="mx-auto max-w-[1100px] p-6">
      <h1 className="title-1">WATCH</h1>
      <p className="text-text-2">App coming soon.</p>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
