import { HashRouter, Navigate, Route, Routes } from 'react-router';
import { Onboarding } from '../features/onboarding/Onboarding';
import { PlanPage } from '../features/plan/PlanPage';
import { ProgressPage } from '../features/progress/ProgressPage';
import { TodayPage } from '../features/today/TodayPage';
import { EditProfile } from '../features/profile/EditProfile';
import { ProfilePage } from '../features/profile/ProfilePage';
import { RetakeQuiz } from '../features/profile/RetakeQuiz';
import { Shell } from './Shell';
import { useStore } from './store';
import { useApplyTheme } from './useTheme';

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
          <Route path="/progress" element={<ProgressPage />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Route>
        <Route path="*" element={<Navigate to={onboarded ? '/today' : '/welcome'} replace />} />
      </Routes>
    </HashRouter>
  );
}
