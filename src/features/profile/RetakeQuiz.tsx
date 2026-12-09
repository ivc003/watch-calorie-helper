import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useStore } from '../../app/store';
import { usePlanActions } from '../../app/usePlanActions';
import { Button } from '../../components/Button';
import { Sheet } from '../../components/Sheet';
import { QuizFlow } from '../quiz/QuizFlow';

/** Retake the quiz; re-score the plan, asking first if the user edited it by hand. */
export function RetakeQuiz() {
  const navigate = useNavigate();
  const planEdited = useStore((s) => s.planEdited);
  const { regenerate } = usePlanActions();
  const [snapshot] = useState(() => useStore.getState().prefs);
  const [ask, setAsk] = useState(false);

  const finish = () => {
    regenerate();
    navigate('/plan');
  };

  return (
    <>
      <QuizFlow
        onExit={() => {
          useStore.setState({ prefs: snapshot });
          navigate('/profile');
        }}
        onDone={() => (planEdited ? setAsk(true) : finish())}
      />
      <Sheet
        open={ask}
        onClose={() => setAsk(false)}
        title="Replace your edited plan?"
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                setAsk(false);
                navigate('/profile');
              }}
            >
              Keep my plan
            </Button>
            <Button onClick={finish}>Build a new week</Button>
          </div>
        }
      >
        <p>
          You rearranged this week by hand. Your new answers are saved either way; building a new
          week re-scores every meal against them and replaces your manual changes.
        </p>
      </Sheet>
    </>
  );
}
