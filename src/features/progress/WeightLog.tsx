import { useState } from 'react';
import { Check, Pencil, Plus, Scale, Trash2, X } from 'lucide-react';
import { useStore } from '../../app/store';
import { Button } from '../../components/Button';
import { NumberField } from '../../components/NumberField';
import { fromDisplayWeight, toDisplayWeight, weightUnit } from '../../lib/calc/units';
import { formatShortDate, todayIso, weekdayShort } from '../../lib/dates';
import type { WeightLog as Entry } from '../../lib/storage/schema';

const VALID = (kg: number | undefined) => kg !== undefined && kg >= 30 && kg <= 320;

function Row({ entry, prev }: { entry: Entry; prev?: Entry }) {
  const units = useStore((s) => s.units);
  const updateWeight = useStore((s) => s.updateWeight);
  const deleteWeight = useStore((s) => s.deleteWeight);
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState<number | undefined>(toDisplayWeight(entry.kg, units));
  const [date, setDate] = useState(entry.date);
  const unit = weightUnit(units);
  const delta = prev
    ? toDisplayWeight(entry.kg, units) - toDisplayWeight(prev.kg, units)
    : undefined;

  if (editing) {
    const kg = value === undefined ? undefined : fromDisplayWeight(value, units);
    return (
      <li className="flex flex-wrap items-end gap-2 py-3">
        <NumberField
          label="Weight"
          hideLabel
          suffix={unit}
          step={0.1}
          value={value}
          onChange={setValue}
          className="w-36"
        />
        <label className="sr-only" htmlFor={`d-${entry.id}`}>
          Date
        </label>
        <input
          id={`d-${entry.id}`}
          type="date"
          value={date}
          max={todayIso()}
          onChange={(e) => setDate(e.target.value)}
          className="min-h-12 rounded-control border border-separator bg-card px-3"
        />
        <Button
          size="sm"
          className="min-h-11"
          disabled={!VALID(kg) || !date}
          icon={<Check size={16} />}
          onClick={() => {
            updateWeight(entry.id, { kg: kg!, date });
            setEditing(false);
          }}
        >
          Save
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="min-h-11"
          icon={<X size={16} />}
          onClick={() => setEditing(false)}
        >
          Cancel
        </Button>
      </li>
    );
  }

  return (
    <li className="flex items-center gap-3 py-2.5">
      <div className="min-w-0 flex-1">
        <p className="tabular font-semibold">
          {toDisplayWeight(entry.kg, units).toFixed(1)} {unit}
          {delta !== undefined && Math.abs(delta) >= 0.05 && (
            <span
              className={`ml-2 text-[13px] font-medium ${delta < 0 ? 'text-green-text' : 'text-text-2'}`}
            >
              {delta > 0 ? '+' : '−'}
              {Math.abs(delta).toFixed(1)}
            </span>
          )}
        </p>
        <p className="text-[13px] text-text-2">
          {weekdayShort(entry.date)}, {formatShortDate(entry.date, new Date().getFullYear())}
        </p>
      </div>
      <button
        type="button"
        onClick={() => {
          setValue(toDisplayWeight(entry.kg, units));
          setDate(entry.date);
          setEditing(true);
        }}
        aria-label={`Edit ${formatShortDate(entry.date)} entry`}
        className="press flex size-11 items-center justify-center rounded-full text-text-2 hover:bg-fill"
      >
        <Pencil size={18} />
      </button>
      <button
        type="button"
        onClick={() => deleteWeight(entry.id)}
        aria-label={`Delete ${formatShortDate(entry.date)} entry`}
        className="press flex size-11 items-center justify-center rounded-full text-red-text hover:bg-red/10"
      >
        <Trash2 size={18} />
      </button>
    </li>
  );
}

/** Quick-add weigh-in (defaults to today) plus an editable list, newest first. */
export function WeightLog() {
  const weights = useStore((s) => s.weights);
  const units = useStore((s) => s.units);
  const addWeight = useStore((s) => s.addWeight);
  const profileKg = useStore((s) => s.profile.weightKg);
  const sorted = [...weights].sort((a, b) => (a.date < b.date ? 1 : -1));
  const last = sorted[0]?.kg ?? profileKg;
  const [value, setValue] = useState<number | undefined>(toDisplayWeight(last, units));
  const [date, setDate] = useState(todayIso());
  const [showAll, setShowAll] = useState(false);
  const kg = value === undefined ? undefined : fromDisplayWeight(value, units);
  const shown = showAll ? sorted : sorted.slice(0, 7);
  const replacing = weights.some((w) => w.date === date);

  return (
    <div>
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (VALID(kg) && date) addWeight(date, kg!);
        }}
      >
        <NumberField
          label={`Weight (${weightUnit(units)})`}
          suffix={weightUnit(units)}
          step={0.1}
          value={value}
          onChange={setValue}
          className="w-40"
          error={value !== undefined && !VALID(kg) ? 'Check this weight.' : undefined}
        />
        <div>
          <label htmlFor="log-date" className="mb-1.5 block text-[15px] font-medium text-text-2">
            Date
          </label>
          <input
            id="log-date"
            type="date"
            value={date}
            max={todayIso()}
            onChange={(e) => setDate(e.target.value)}
            className="min-h-12 rounded-control border border-separator bg-card px-3"
          />
        </div>
        <Button
          type="submit"
          className="min-h-12"
          icon={<Plus size={18} />}
          disabled={!VALID(kg) || !date}
        >
          {replacing ? 'Update' : 'Log weight'}
        </Button>
      </form>

      {sorted.length === 0 ? (
        <div className="mt-5 flex items-center gap-3 rounded-control bg-fill/60 p-4 text-text-2">
          <Scale size={22} aria-hidden />
          <p>No weigh-ins yet. Log one a few mornings a week and your trend line appears here.</p>
        </div>
      ) : (
        <>
          <ul className="mt-4 divide-y divide-separator">
            {shown.map((e, i) => (
              <Row key={e.id} entry={e} prev={sorted[i + 1]} />
            ))}
          </ul>
          {sorted.length > 7 && (
            <Button
              variant="ghost"
              size="sm"
              className="mt-1"
              onClick={() => setShowAll((s) => !s)}
            >
              {showAll ? 'Show fewer' : `Show all ${sorted.length} entries`}
            </Button>
          )}
        </>
      )}
    </div>
  );
}
