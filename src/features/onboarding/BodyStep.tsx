import { useStore } from '../../app/store';
import { Banner } from '../../components/Banner';
import { NumberField } from '../../components/NumberField';
import { SegmentedControl } from '../../components/SegmentedControl';
import { bmi, bmiCategory, BMI_LABEL, BMI_NOTE, type Sex } from '../../lib/calc/bmr';
import { goalBlockers } from '../../lib/calc/targets';
import {
  cmToFtIn,
  fromDisplayWeight,
  ftInToCm,
  toDisplayWeight,
  weightUnit,
  type Units,
} from '../../lib/calc/units';

export const BODY_LIMITS = { minCm: 120, maxCm: 230, minKg: 35, maxKg: 300 };

export function bodyErrors(p: { heightCm: number; weightKg: number; age: number }) {
  return {
    height:
      p.heightCm < BODY_LIMITS.minCm || p.heightCm > BODY_LIMITS.maxCm
        ? 'Enter a height between 4′0″ and 7′6″ (120–230 cm).'
        : undefined,
    weight:
      p.weightKg < BODY_LIMITS.minKg || p.weightKg > BODY_LIMITS.maxKg
        ? 'Enter a weight between 77 and 660 lb (35–300 kg).'
        : undefined,
    age:
      !Number.isFinite(p.age) || p.age < 1 || p.age > 120 ? 'Enter your age in years.' : undefined,
  };
}

const SEX_OPTIONS = [
  { value: 'female' as Sex, label: 'Female' },
  { value: 'male' as Sex, label: 'Male' },
  { value: 'unspecified' as Sex, label: 'Prefer not to say' },
];

export function BodyStep() {
  const profile = useStore((s) => s.profile);
  const goal = useStore((s) => s.goal);
  const units = useStore((s) => s.units);
  const setProfile = useStore((s) => s.setProfile);
  const setUnits = useStore((s) => s.setUnits);
  const errors = bodyErrors(profile);
  const ageRail = goalBlockers(profile, { ...goal, type: 'maintain' }).find(
    (r) => r.id === 'under18' || r.id === 'over80',
  );
  const { ft, in: inches } = cmToFtIn(profile.heightCm);
  const b = bmi(profile.weightKg, profile.heightCm);

  return (
    <div className="space-y-6">
      <SegmentedControl<Units>
        label="Units"
        block
        value={units}
        onChange={setUnits}
        options={[
          { value: 'imperial', label: 'lb · ft/in' },
          { value: 'metric', label: 'kg · cm' },
        ]}
      />

      <div>
        <p className="mb-1.5 text-[15px] font-medium text-text-2" id="sex-label">
          Sex (used by the BMR formula)
        </p>
        <SegmentedControl<Sex>
          label="Sex"
          block
          value={profile.sex}
          onChange={(sex) => setProfile({ sex })}
          options={SEX_OPTIONS}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <NumberField
          label="Age"
          suffix="years"
          value={profile.age}
          min={1}
          max={120}
          onChange={(v) => v !== undefined && setProfile({ age: Math.round(v) })}
          error={errors.age}
        />
        <NumberField
          label="Weight"
          suffix={weightUnit(units)}
          step={0.1}
          value={toDisplayWeight(profile.weightKg, units)}
          onChange={(v) => v !== undefined && setProfile({ weightKg: fromDisplayWeight(v, units) })}
          error={errors.weight}
        />
      </div>

      {units === 'imperial' ? (
        <fieldset className="grid grid-cols-2 gap-4">
          <legend className="sr-only">Height</legend>
          <NumberField
            label="Height (feet)"
            suffix="ft"
            value={ft}
            onChange={(v) => v !== undefined && setProfile({ heightCm: ftInToCm(v, inches) })}
            error={errors.height}
          />
          <NumberField
            label="Height (inches)"
            suffix="in"
            value={inches}
            min={0}
            max={11}
            onChange={(v) => v !== undefined && setProfile({ heightCm: ftInToCm(ft, v) })}
          />
        </fieldset>
      ) : (
        <NumberField
          label="Height"
          suffix="cm"
          value={Math.round(profile.heightCm)}
          onChange={(v) => v !== undefined && setProfile({ heightCm: v })}
          error={errors.height}
        />
      )}

      {ageRail ? (
        <Banner tone="block">{ageRail.message}</Banner>
      ) : (
        !errors.height &&
        !errors.weight && (
          <div className="rounded-card bg-card p-4 shadow-card">
            <p>
              BMI <span className="tabular font-semibold">{b.toFixed(1)}</span> ·{' '}
              {BMI_LABEL[bmiCategory(b)]}
            </p>
            <p className="mt-1 text-[13px] text-text-2">{BMI_NOTE}</p>
          </div>
        )
      )}
    </div>
  );
}

export function bodyValid(p: { heightCm: number; weightKg: number; age: number }) {
  const e = bodyErrors(p);
  return !e.age && !e.height && !e.weight && p.age >= 18 && p.age <= 80;
}
