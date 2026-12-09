export type Sex = 'male' | 'female' | 'unspecified';

export interface Body {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
}

export function bmi(weightKg: number, heightCm: number): number {
  const m = heightCm / 100;
  return weightKg / (m * m);
}

export type BmiCategory = 'underweight' | 'healthy' | 'overweight' | 'obese';

export function bmiCategory(value: number): BmiCategory {
  if (value < 18.5) return 'underweight';
  if (value < 25) return 'healthy';
  if (value < 30) return 'overweight';
  return 'obese';
}

export const BMI_LABEL: Record<BmiCategory, string> = {
  underweight: 'Underweight',
  healthy: 'Healthy range',
  overweight: 'Overweight',
  obese: 'Obese',
};

export const BMI_NOTE =
  'BMI is a rough screening number: it ignores muscle, bone and body composition.';

/** Lowest weight (kg) that keeps BMI ≥ 18.5 at this height. */
export const minHealthyWeightKg = (heightCm: number): number => 18.5 * (heightCm / 100) ** 2;

const SEX_OFFSET: Record<Sex, number> = { male: 5, female: -161, unspecified: -78 };

/** Mifflin-St Jeor resting energy, kcal/day. */
export function bmr({ sex, age, heightCm, weightKg }: Body): number {
  return 10 * weightKg + 6.25 * heightCm - 5 * age + SEX_OFFSET[sex];
}
