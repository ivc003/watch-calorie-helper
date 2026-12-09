import { Armchair, Bike, Dumbbell, Footprints, Trophy } from 'lucide-react';
import { useStore } from '../../app/store';
import { ChoiceCard } from '../../components/ChoiceCard';
import { ACTIVITY_LEVELS, type ActivityLevel } from '../../lib/calc/tdee';

const ICON: Record<ActivityLevel, React.ReactNode> = {
  sedentary: <Armchair size={18} />,
  light: <Footprints size={18} />,
  moderate: <Bike size={18} />,
  very: <Dumbbell size={18} />,
  athlete: <Trophy size={18} />,
};

export function ActivityStep() {
  const activity = useStore((s) => s.profile.activity);
  const setProfile = useStore((s) => s.setProfile);
  return (
    <div role="radiogroup" aria-label="Activity level" className="space-y-3">
      {ACTIVITY_LEVELS.map((a) => (
        <ChoiceCard
          key={a.id}
          selected={activity === a.id}
          onSelect={() => setProfile({ activity: a.id })}
          icon={ICON[a.id]}
          title={
            <>
              {a.label} <span className="tabular font-normal text-text-2">× {a.factor}</span>
            </>
          }
          description={
            <>
              {a.description}
              <span className="mt-0.5 block text-[13px]">e.g. {a.examples}</span>
            </>
          }
        />
      ))}
    </div>
  );
}
