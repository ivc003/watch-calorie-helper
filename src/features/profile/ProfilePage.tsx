import { useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { Download, Pencil, RotateCcw, Trash2, Upload } from 'lucide-react';
import { useTargets } from '../../app/derived';
import { useStore } from '../../app/store';
import { Banner } from '../../components/Banner';
import { Button } from '../../components/Button';
import { Card, SectionTitle } from '../../components/Card';
import { PageHeader } from '../../components/PageHeader';
import { SegmentedControl } from '../../components/SegmentedControl';
import { Sheet } from '../../components/Sheet';
import { ALLERGEN_LABEL, CUISINE_LABEL, DIET_LABEL, DISLIKE_LABEL } from '../../data/labels';
import { ACTIVITY_LEVELS } from '../../lib/calc/tdee';
import { formatHeight, formatWeight, type Units } from '../../lib/calc/units';
import { todayIso } from '../../lib/dates';
import { backupFilename, downloadBackup, makeBackup, parseBackup } from '../../lib/storage/backup';
import type { PersistedData, Theme } from '../../lib/storage/schema';
import { AboutMath } from './AboutMath';

const SEX_LABEL = { female: 'Female', male: 'Male', unspecified: 'Prefer not to say' };
const GOAL_LABEL = { lose: 'Lose weight', maintain: 'Maintain', gain: 'Gain weight' };
const TIME_LABEL = (t: number | null) => (t === null ? 'No limit' : `≤ ${t} min`);

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2">
      <dt className="text-text-2">{label}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  );
}

const list = (xs: string[]) => (xs.length ? xs.join(', ') : 'None');

export function ProfilePage() {
  const s = useStore();
  const targets = useTargets();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [pending, setPending] = useState<PersistedData | null>(null);
  const [importError, setImportError] = useState('');
  const [note, setNote] = useState('');

  const exportData = () => {
    const {
      onboarded,
      profile,
      goal,
      prefs,
      units,
      theme,
      startDate,
      weights,
      plan,
      planEdited,
      isSample,
    } = s;
    downloadBackup(
      makeBackup({
        onboarded,
        profile,
        goal,
        prefs,
        units,
        theme,
        startDate,
        weights,
        plan,
        planEdited,
        isSample,
      }),
      backupFilename(todayIso()),
    );
    setNote('Backup downloaded.');
  };

  const onFile = async (file: File | undefined) => {
    setImportError('');
    if (!file) return;
    const r = parseBackup(await file.text(), todayIso());
    if (r.ok) setPending(r.data);
    else setImportError(r.error);
    if (fileRef.current) fileRef.current.value = '';
  };

  const activity = ACTIVITY_LEVELS.find((a) => a.id === s.profile.activity)!;
  const p = s.prefs;

  return (
    <>
      <PageHeader title="Profile" subtitle="Your stats, goal, food preferences and settings." />

      {s.isSample && (
        <Banner tone="info" className="mb-5">
          You are exploring sample data. When you are ready, reset below to set up your own plan.
        </Banner>
      )}

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between">
            <SectionTitle className="mb-0">Stats &amp; goal</SectionTitle>
            <Button
              size="sm"
              variant="secondary"
              icon={<Pencil size={15} />}
              onClick={() => navigate('/profile/edit')}
            >
              Edit
            </Button>
          </div>
          <dl className="mt-2 divide-y divide-separator text-[15px]">
            <Row label="Sex">{SEX_LABEL[s.profile.sex]}</Row>
            <Row label="Age">{s.profile.age}</Row>
            <Row label="Height">{formatHeight(s.profile.heightCm, s.units)}</Row>
            <Row label="Start weight">{formatWeight(s.profile.weightKg, s.units)}</Row>
            <Row label="Activity">{activity.label}</Row>
            <Row label="Goal">
              {GOAL_LABEL[s.goal.type]}
              {s.goal.type !== 'maintain' &&
                ` → ${formatWeight(s.goal.targetKg, s.units)}, ${s.goal.pace}`}
            </Row>
            <Row label="Daily target">
              {targets.kcal.toLocaleString()} kcal · P {targets.macros.protein} · C{' '}
              {targets.macros.carbs} · F {targets.macros.fat}
            </Row>
          </dl>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <SectionTitle className="mb-0">Food preferences</SectionTitle>
            <Button
              size="sm"
              variant="secondary"
              icon={<RotateCcw size={15} />}
              onClick={() => navigate('/profile/quiz')}
            >
              Retake quiz
            </Button>
          </div>
          <dl className="mt-2 divide-y divide-separator text-[15px]">
            <Row label="Diet">{DIET_LABEL[p.diet]}</Row>
            <Row label="Avoid">{list(p.allergens.map((a) => ALLERGEN_LABEL[a]))}</Row>
            <Row label="Dislikes">{list(p.dislikes.map((d) => DISLIKE_LABEL[d]))}</Row>
            <Row label="Favourite cuisines">{list(p.cuisines.map((c) => CUISINE_LABEL[c]))}</Row>
            <Row label="Spice">{p.spice[0].toUpperCase() + p.spice.slice(1)}</Row>
            <Row label="Weeknight time">{TIME_LABEL(p.maxTime)}</Row>
            <Row label="Skill · budget">
              {p.skill[0].toUpperCase() + p.skill.slice(1)} · {'$'.repeat(p.budget)}
            </Row>
            <Row label="Snacks · meal prep">
              {p.snacks} a day · {p.mealPrep ? 'Yes' : 'No'}
            </Row>
          </dl>
        </Card>

        <Card className="space-y-5">
          <SectionTitle className="mb-0">Settings</SectionTitle>
          <div>
            <p className="mb-1.5 text-[15px] font-medium text-text-2">Units</p>
            <SegmentedControl<Units>
              label="Units"
              block
              value={s.units}
              onChange={s.setUnits}
              options={[
                { value: 'imperial', label: 'lb · ft/in' },
                { value: 'metric', label: 'kg · cm' },
              ]}
            />
          </div>
          <div>
            <p className="mb-1.5 text-[15px] font-medium text-text-2">Appearance</p>
            <SegmentedControl<Theme>
              label="Appearance"
              block
              value={s.theme}
              onChange={s.setTheme}
              options={[
                { value: 'system', label: 'System' },
                { value: 'light', label: 'Light' },
                { value: 'dark', label: 'Dark' },
              ]}
            />
          </div>
        </Card>

        <Card className="space-y-3">
          <SectionTitle className="mb-0">Your data</SectionTitle>
          <p className="text-[15px] text-text-2">
            Everything is stored only in this browser. Export a backup to move it to another device.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon={<Download size={16} />} onClick={exportData}>
              Export JSON
            </Button>
            <Button
              variant="secondary"
              icon={<Upload size={16} />}
              onClick={() => fileRef.current?.click()}
            >
              Import JSON
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              tabIndex={-1}
              aria-hidden
              onChange={(e) => onFile(e.target.files?.[0])}
            />
            <Button
              variant="destructive"
              icon={<Trash2 size={16} />}
              onClick={() => setConfirmReset(true)}
            >
              Reset all data
            </Button>
          </div>
          {importError && <Banner tone="block">{importError}</Banner>}
          {note && (
            <p role="status" className="text-[15px] text-green-text">
              {note}
            </p>
          )}
        </Card>
      </div>

      <Card className="mt-5">
        <SectionTitle>About the math</SectionTitle>
        <AboutMath />
      </Card>

      <Sheet
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Reset all data?"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setConfirmReset(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                s.reset();
                navigate('/welcome', { replace: true });
              }}
            >
              Reset everything
            </Button>
          </div>
        }
      >
        <p>
          This deletes your stats, goal, quiz answers, meal plan and weight log from this browser.
          It can’t be undone unless you exported a backup.
        </p>
      </Sheet>

      <Sheet
        open={pending !== null}
        onClose={() => setPending(null)}
        title="Import this backup?"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setPending(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                s.replaceAll(pending!);
                setPending(null);
                setNote('Backup imported.');
              }}
            >
              Replace my data
            </Button>
          </div>
        }
      >
        {pending && (
          <p>
            The backup has {pending.weights.length} weigh-ins
            {pending.plan ? ' and a meal plan' : ''}. Importing replaces everything currently in
            this browser.
          </p>
        )}
      </Sheet>
    </>
  );
}
