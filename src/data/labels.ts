import type { Allergen, Cuisine, Diet, Meal } from './types';
import type { Dislike } from '../lib/planner/types';

export const CUISINE_LABEL: Record<Cuisine, string> = {
  chinese: 'Chinese',
  thai: 'Thai',
  indian: 'Indian',
  japanese: 'Japanese',
  korean: 'Korean',
  vietnamese: 'Vietnamese',
  mediterranean: 'Mediterranean',
  mexican: 'Mexican',
  american: 'American',
};

/** Badge colors per cuisine (used as background tint + text). */
export const CUISINE_COLOR: Record<Cuisine, string> = {
  chinese: '#E8453C',
  thai: '#2FA84F',
  indian: '#F08A00',
  japanese: '#D6336C',
  korean: '#3B5BDB',
  vietnamese: '#0CA678',
  mediterranean: '#1C7ED6',
  mexican: '#C2255C',
  american: '#6741D9',
};

export const ALLERGEN_LABEL: Record<Allergen, string> = {
  peanut: 'Peanut',
  tree_nut: 'Tree nut',
  dairy: 'Dairy',
  gluten: 'Gluten',
  egg: 'Egg',
  soy: 'Soy',
  shellfish: 'Shellfish',
  fish: 'Fish',
  sesame: 'Sesame',
};

export const DIET_LABEL: Record<Diet, string> = {
  omnivore: 'Omnivore',
  pescatarian: 'Pescatarian',
  vegetarian: 'Vegetarian',
  vegan: 'Vegan',
};

export const DISLIKE_LABEL: Record<Dislike, string> = {
  cilantro: 'Cilantro',
  mushroom: 'Mushrooms',
  tofu: 'Tofu',
  eggplant: 'Eggplant',
  coconut: 'Coconut',
  pork: 'Pork',
  beef: 'Beef',
  spicy: 'Very spicy',
  seafood: 'Seafood',
};

export const MEAL_LABEL: Record<Meal, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  snack: 'Snack',
};
