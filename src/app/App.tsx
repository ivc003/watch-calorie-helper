import { lazy, Suspense } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router';
import { Onboarding } from '../features/onboarding/Onboarding';
import { PlanPage } from '../features/plan/PlanPage';
import { TodayPage } from '../features/today/TodayPage';
import { EditProfile } from '../features/profile/EditProfile';
import { ProfilePage } from '../features/profile/ProfilePage';
import { RetakeQuiz } from '../features/profile/RetakeQuiz';
import { Shell } from './Shell';
import { useStore } from './store';
import { useApplyTheme } from './useTheme';

// Recharts is the heaviest dependency; only the Progress tab needs it.
const ProgressPage = lazy(() =>
  import('../features/progress/ProgressPage').then((m) => ({ default: m.ProgressPage })),
);

function ChartsLoading() {
  return (
    <div aria-busy="true" aria-label="Loading charts" className="space-y-5">
      <div className="h-10 w-48 animate-pulse rounded-control bg-card" />
      <div className="h-80 animate-pulse rounded-card bg-card shadow-card" />
    </div>
  );
}

export default function App() {
  const onboarded = useStore((s) => s.onboarded);
  const theme = useStore((s) => s.theme);
  useApplyTheme(theme);

  return (
    <HashRouter>
      <Routes>
        <Route
          path="/welcome/*"
          element={onboarded ? <Navigate to="/today" replace /> : <Onboarding />}
        />
        <Route
          path="/profile/edit"
          element={onboarded ? <EditProfile /> : <Navigate to="/welcome" replace />}
        />
        <Route
          path="/profile/quiz"
          element={onboarded ? <RetakeQuiz /> : <Navigate to="/welcome" replace />}
        />
        <Route element={onboarded ? <Shell /> : <Navigate to="/welcome" replace />}>
          <Route path="/today" element={<TodayPage />} />
          <Route path="/plan" element={<PlanPage />} />
          <Route
            path="/progress"
            element={
              <Suspense fallback={<ChartsLoading />}>
                <ProgressPage />
              </Suspense>
            }
          />
          <Route path="/profile" element={<ProfilePage />} />
        </Route>
        <Route path="*" element={<Navigate to={onboarded ? '/today' : '/welcome'} replace />} />
      </Routes>
    </HashRouter>
  );
}
