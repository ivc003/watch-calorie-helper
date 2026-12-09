import { HashRouter, Navigate, NavLink, Route, Routes } from 'react-router';

const TABS = ['today', 'plan', 'progress', 'profile'] as const;

function Placeholder({ name }: { name: string }) {
  return (
    <section className="rounded-card bg-card p-6 shadow-card">
      <h2 className="title-2 capitalize">{name}</h2>
      <p className="mt-2 text-text-2">Coming soon.</p>
    </section>
  );
}

export default function App() {
  return (
    <HashRouter>
      <main className="mx-auto max-w-[1100px] space-y-6 p-6">
        <h1 className="title-1">WATCH</h1>
        <nav className="flex gap-2" aria-label="Main">
          {TABS.map((t) => (
            <NavLink
              key={t}
              to={`/${t}`}
              className={({ isActive }) =>
                `press rounded-full px-4 py-2 capitalize ${isActive ? 'bg-blue text-white' : 'bg-fill'}`
              }
            >
              {t}
            </NavLink>
          ))}
        </nav>
        <Routes>
          {TABS.map((t) => (
            <Route key={t} path={`/${t}`} element={<Placeholder name={t} />} />
          ))}
          <Route path="*" element={<Navigate to="/today" replace />} />
        </Routes>
      </main>
    </HashRouter>
  );
}
