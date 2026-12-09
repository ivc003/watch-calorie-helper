import { describe, expect, it } from 'vitest';
import { bmi, bmiCategory, bmr, minHealthyWeightKg } from './bmr';
import { ACTIVITY_LEVELS, activityFactor, tdee } from './tdee';
import {
  cmToFtIn,
  formatHeight,
  formatWeight,
  ftInToCm,
  kgToLb,
  lbToKg,
  milestoneStepKg,
  toDisplayWeight,
} from './units';

describe('units', () => {
  it('round-trips pounds and kilograms', () => {
    expect(lbToKg(1)).toBeCloseTo(0.45359237, 8);
    expect(kgToLb(lbToKg(187.4))).toBeCloseTo(187.4, 8);
  });
  it('converts feet/inches to cm and back', () => {
    expect(ftInToCm(5, 10)).toBeCloseTo(177.8, 6);
    expect(cmToFtIn(177.8)).toEqual({ ft: 5, in: 10 });
    expect(cmToFtIn(182.88)).toEqual({ ft: 6, in: 0 });
  });
  it('formats for display', () => {
    expect(toDisplayWeight(80, 'imperial')).toBe(176.4);
    expect(toDisplayWeight(80, 'metric')).toBe(80);
    expect(formatWeight(80, 'metric')).toBe('80.0 kg');
    expect(formatHeight(177.8, 'imperial')).toBe('5′10″');
    expect(formatHeight(177.8, 'metric')).toBe('178 cm');
  });
  it('uses 5 lb or 2.5 kg milestone steps', () => {
    expect(milestoneStepKg('imperial')).toBeCloseTo(2.268, 3);
    expect(milestoneStepKg('metric')).toBe(2.5);
  });
});

describe('BMI', () => {
  it('is kg / m²', () => {
    expect(bmi(80, 180)).toBeCloseTo(24.69, 2);
  });
  it('categorises at the WHO cut-offs', () => {
    expect(bmiCategory(18.4)).toBe('underweight');
    expect(bmiCategory(18.5)).toBe('healthy');
    expect(bmiCategory(24.99)).toBe('healthy');
    expect(bmiCategory(25)).toBe('overweight');
    expect(bmiCategory(30)).toBe('obese');
  });
  it('gives the lowest healthy weight for a height', () => {
    expect(bmi(minHealthyWeightKg(165), 165)).toBeCloseTo(18.5, 10);
  });
});

describe('Mifflin-St Jeor BMR', () => {
  const base = { age: 30, heightCm: 180, weightKg: 80 };
  it('male, 80 kg, 180 cm, 30 y → 1780', () => {
    expect(bmr({ ...base, sex: 'male' })).toBe(1780);
  });
  it('female is 166 lower than male', () => {
    expect(bmr({ ...base, sex: 'female' })).toBe(1614);
  });
  it('"prefer not to say" uses the average offset (−78)', () => {
    expect(bmr({ ...base, sex: 'unspecified' })).toBe(1697);
  });
});

describe('TDEE', () => {
  it('has the five standard activity factors with descriptions', () => {
    expect(ACTIVITY_LEVELS.map((a) => a.factor)).toEqual([1.2, 1.375, 1.55, 1.725, 1.9]);
    for (const a of ACTIVITY_LEVELS) {
      expect(a.description.length).toBeGreaterThan(10);
      expect(a.examples.length).toBeGreaterThan(10);
    }
  });
  it('multiplies BMR by the factor', () => {
    expect(activityFactor('moderate')).toBe(1.55);
    expect(tdee({ sex: 'male', age: 30, heightCm: 180, weightKg: 80 }, 'moderate')).toBeCloseTo(
      2759,
      6,
    );
  });
});
