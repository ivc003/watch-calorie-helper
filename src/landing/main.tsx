import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../styles/base.css';

function Landing() {
  return (
    <main className="mx-auto max-w-[1100px] p-6">
      <h1 className="title-1">WATCH: Weight, Activity Tracker &amp; Calorie Helper</h1>
      <p className="mt-2 text-text-2">
        Plans your meals and your timeline from your body, goal and tastes.
      </p>
      <a
        className="press mt-6 inline-block rounded-full bg-blue px-5 py-3 font-semibold text-white"
        href="./app/"
      >
        Launch the app
      </a>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Landing />
  </StrictMode>,
);
