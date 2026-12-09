import { HashRouter, Navigate, Route, Routes } from 'react-router';
import { Card } from '../components/Card';
import { PageHeader } from '../components/PageHeader';
import { Onboarding } from '../features/onboarding/Onboarding';
import { PlanPage } from '../features/plan/PlanPage';
import { ProgressPage } from '../features/progress/ProgressPage';
import { TodayPage } from '../features/today/TodayPage';
import { Shell } from './Shell';
import { useStore } from './store';
import { useApplyTheme } from './useTheme';

function Placeholder({ title }: { title: string }) {
  return (
    <>
      <PageHeader title={title} />
      <Card>
        <p className="text-text-2">This tab is being built.</p>
      </Card>
    </>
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
        <Route element={onboarded ? <Shell /> : <Navigate to="/welcome" replace />}>
          <Route path="/today" element={<TodayPage />} />
          <Route path="/plan" element={<PlanPage />} />
          <Route path="/progress" element={<ProgressPage />} />
          <Route path="/profile" element={<Placeholder title="Profile" />} />
        </Route>
        <Route path="*" element={<Navigate to={onboarded ? '/today' : '/welcome'} replace />} />
      </Routes>
    </HashRouter>
  );
}
