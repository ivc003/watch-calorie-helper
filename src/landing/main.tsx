import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

function Landing() {
  return (
    <main>
      <h1>WATCH: Weight, Activity Tracker &amp; Calorie Helper</h1>
      <p>Plans your meals and your timeline from your body, goal and tastes.</p>
      <a href="./app/">Launch the app</a>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Landing />
  </StrictMode>,
);
