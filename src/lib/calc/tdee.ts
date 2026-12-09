import { bmr, type Body } from './bmr';

export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'very' | 'athlete';

export interface ActivityOption {
  id: ActivityLevel;
  factor: number;
  label: string;
  description: string;
  examples: string;
}

export const ACTIVITY_LEVELS: readonly ActivityOption[] = [
  {
    id: 'sedentary',
    factor: 1.2,
    label: 'Sedentary',
    description: 'Mostly sitting, little intentional exercise.',
    examples: 'Desk job, driving to work, under ~5,000 steps a day.',
  },
  {
    id: 'light',
    factor: 1.375,
    label: 'Lightly active',
    description: 'Light exercise 1–3 days a week or on your feet some of the day.',
    examples: 'Walking to class, casual cycling, yoga a couple of times a week.',
  },
  {
    id: 'moderate',
    factor: 1.55,
    label: 'Moderately active',
    description: 'Moderate exercise 3–5 days a week.',
    examples: 'Gym sessions, running 3×/week, 8,000–10,000 steps a day.',
  },
  {
    id: 'very',
    factor: 1.725,
    label: 'Very active',
    description: 'Hard exercise 6–7 days a week or a physical job.',
    examples: 'Daily training, construction or warehouse work, team sports.',
  },
  {
    id: 'athlete',
    factor: 1.9,
    label: 'Athlete',
    description: 'Twice-a-day training or very demanding physical work.',
    examples: 'Competitive endurance training, two-a-day practices.',
  },
] as const;

export const activityFactor = (level: ActivityLevel): number =>
  ACTIVITY_LEVELS.find((a) => a.id === level)!.factor;

/** Total daily energy expenditure, kcal/day. */
export const tdee = (body: Body, level: ActivityLevel): number => bmr(body) * activityFactor(level);
