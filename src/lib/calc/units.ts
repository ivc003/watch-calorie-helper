// All state is metric. These helpers convert only at the UI boundary.

export type Units = 'imperial' | 'metric';

export const KG_PER_LB = 0.45359237;
export const CM_PER_IN = 2.54;

export const lbToKg = (lb: number): number => lb * KG_PER_LB;
export const kgToLb = (kg: number): number => kg / KG_PER_LB;

export const ftInToCm = (ft: number, inches: number): number => (ft * 12 + inches) * CM_PER_IN;

export function cmToFtIn(cm: number): { ft: number; in: number } {
  const totalIn = Math.round(cm / CM_PER_IN);
  return { ft: Math.floor(totalIn / 12), in: totalIn % 12 };
}

/** Weight in the display unit, rounded to 0.1. */
export function toDisplayWeight(kg: number, units: Units): number {
  const v = units === 'imperial' ? kgToLb(kg) : kg;
  return Math.round(v * 10) / 10;
}

export function fromDisplayWeight(value: number, units: Units): number {
  return units === 'imperial' ? lbToKg(value) : value;
}

export const weightUnit = (units: Units): string => (units === 'imperial' ? 'lb' : 'kg');

export function formatWeight(kg: number, units: Units, digits = 1): string {
  const v = units === 'imperial' ? kgToLb(kg) : kg;
  return `${v.toFixed(digits)} ${weightUnit(units)}`;
}

export function formatHeight(cm: number, units: Units): string {
  if (units === 'metric') return `${Math.round(cm)} cm`;
  const { ft, in: inches } = cmToFtIn(cm);
  return `${ft}′${inches}″`;
}

/** Milestone step for weight: 5 lb or 2.5 kg, expressed in kg. */
export const milestoneStepKg = (units: Units): number => (units === 'imperial' ? lbToKg(5) : 2.5);
