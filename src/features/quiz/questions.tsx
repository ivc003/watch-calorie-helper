import type { ReactNode } from 'react';
import { Beef, Carrot, ChefHat, Clock, Fish, Leaf, Sprout } from 'lucide-react';
import { ALLERGEN_LABEL, CUISINE_LABEL, DIET_LABEL, DISLIKE_LABEL } from '../../data/labels';
import { ALLERGENS, CUISINES, DIETS, type Diet } from '../../data/types';
import { DISLIKES, type Prefs } from '../../lib/planner/types';

export interface QuizOption {
  value: string;
  label: string;
  description?: string;
  icon?: ReactNode;
}

interface Base {
  id: keyof Prefs;
  title: string;
  subtitle: string;
  options: QuizOption[];
}

export interface SingleQuestion extends Base {
  kind: 'single';
  get: (p: Prefs) => string;
  set: (value: string) => Partial<Prefs>;
}

export interface MultiQuestion extends Base {
  kind: 'multi';
  get: (p: Prefs) => string[];
  set: (values: string[]) => Partial<Prefs>;
}

export type Question = SingleQuestion | MultiQuestion;

const DIET_ICON: Record<Diet, ReactNode> = {
  omnivore: <Beef size={18} />,
  pescatarian: <Fish size={18} />,
  vegetarian: <Carrot size={18} />,
  vegan: <Leaf size={18} />,
};
const DIET_DESC: Record<Diet, string> = {
  omnivore: 'Everything, including meat and poultry.',
  pescatarian: 'Fish and seafood, but no meat or poultry.',
  vegetarian: 'No meat or fish. Eggs and dairy are fine.',
  vegan: 'Plants only: no meat, fish, eggs, dairy or honey.',
};

export const QUESTIONS: Question[] = [
  {
    id: 'diet',
    kind: 'single',
    title: 'How do you eat?',
    subtitle: 'We will never suggest anything outside this.',
    options: DIETS.map((d) => ({
      value: d,
      label: DIET_LABEL[d],
      description: DIET_DESC[d],
      icon: DIET_ICON[d],
    })),
    get: (p) => p.diet,
    set: (v) => ({ diet: v as Prefs['diet'] }),
  },
  {
    id: 'allergens',
    kind: 'multi',
    title: 'Any allergies or foods to avoid?',
    subtitle: 'Pick all that apply. These are hard filters.',
    options: ALLERGENS.map((a) => ({ value: a, label: ALLERGEN_LABEL[a] })),
    get: (p) => p.allergens,
    set: (v) => ({ allergens: v as Prefs['allergens'] }),
  },
  {
    id: 'dislikes',
    kind: 'multi',
    title: 'Anything you dislike?',
    subtitle: "We'll mostly steer clear, but it isn't a strict filter.",
    options: DISLIKES.map((d) => ({ value: d, label: DISLIKE_LABEL[d] })),
    get: (p) => p.dislikes,
    set: (v) => ({ dislikes: v as Prefs['dislikes'] }),
  },
  {
    id: 'cuisines',
    kind: 'multi',
    title: 'Cuisines you love',
    subtitle: 'We will show these more often.',
    options: CUISINES.map((c) => ({ value: c, label: CUISINE_LABEL[c] })),
    get: (p) => p.cuisines,
    set: (v) => ({ cuisines: v as Prefs['cuisines'] }),
  },
  {
    id: 'spice',
    kind: 'single',
    title: 'How much heat?',
    subtitle: 'Spice tolerance',
    options: [
      { value: 'mild', label: 'Mild', description: 'Little to no chili.' },
      { value: 'medium', label: 'Medium', description: 'A pleasant kick.' },
      { value: 'hot', label: 'Hot', description: 'Bring on the bird’s eye chilies.' },
    ],
    get: (p) => p.spice,
    set: (v) => ({ spice: v as Prefs['spice'] }),
  },
  {
    id: 'maxTime',
    kind: 'single',
    title: 'Weeknight cooking time',
    subtitle: 'How long can dinner take on a busy night?',
    options: [
      { value: '15', label: '15 minutes or less', icon: <Clock size={18} /> },
      { value: '30', label: '30 minutes or less', icon: <Clock size={18} /> },
      { value: '45', label: '45 minutes or less', icon: <Clock size={18} /> },
      { value: 'none', label: 'No limit', icon: <Clock size={18} /> },
    ],
    get: (p) => (p.maxTime === null ? 'none' : String(p.maxTime)),
    set: (v) => ({ maxTime: v === 'none' ? null : (Number(v) as 15 | 30 | 45) }),
  },
  {
    id: 'skill',
    kind: 'single',
    title: 'Cooking skill',
    subtitle: 'We match recipe difficulty to you.',
    options: [
      {
        value: 'beginner',
        label: 'Beginner',
        description: 'Simple steps, few techniques.',
        icon: <Sprout size={18} />,
      },
      {
        value: 'comfortable',
        label: 'Comfortable',
        description: 'Happy to follow most recipes.',
        icon: <ChefHat size={18} />,
      },
      {
        value: 'adventurous',
        label: 'Adventurous',
        description: 'Fermenting, grinding, multi-step: bring it.',
        icon: <ChefHat size={18} />,
      },
    ],
    get: (p) => p.skill,
    set: (v) => ({ skill: v as Prefs['skill'] }),
  },
  {
    id: 'budget',
    kind: 'single',
    title: 'Grocery budget',
    subtitle: 'Per meal, roughly.',
    options: [
      { value: '1', label: '$', description: 'Keep it cheap: beans, eggs, rice, tofu.' },
      { value: '2', label: '$$', description: 'Everyday: chicken, some fish.' },
      { value: '3', label: '$$$', description: 'Treat yourself: salmon, steak.' },
    ],
    get: (p) => String(p.budget),
    set: (v) => ({ budget: Number(v) as Prefs['budget'] }),
  },
  {
    id: 'snacks',
    kind: 'single',
    title: 'Snacks per day',
    subtitle: 'Snacks get about 10% of your calories.',
    options: [
      { value: '0', label: 'No snacks' },
      { value: '1', label: 'One snack' },
      { value: '2', label: 'Two snacks' },
    ],
    get: (p) => String(p.snacks),
    set: (v) => ({ snacks: Number(v) as Prefs['snacks'] }),
  },
  {
    id: 'mealPrep',
    kind: 'single',
    title: 'Meal prep?',
    subtitle: 'Cook dinner once, eat it again for lunch the next day.',
    options: [
      {
        value: 'yes',
        label: 'Yes, leftovers are great',
        description: 'Fewer recipes to cook each week.',
      },
      { value: 'no', label: 'No, keep it fresh', description: 'A different lunch every day.' },
    ],
    get: (p) => (p.mealPrep ? 'yes' : 'no'),
    set: (v) => ({ mealPrep: v === 'yes' }),
  },
];
