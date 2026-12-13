import type { Occasion } from '../domain/diary';
import type { Language } from '../domain/settings';
import type { NutrientGroup, NutrientKey } from '../domain/nutrients';
import { countedMessage, plainMessage, type CountedKey, type PlainKey } from './messages';
import { nutrientGroupNames, nutrientNames } from './nutrientNames';

let current = $state<Language>('en');

export function setLanguage(language: Language): void {
  current = language;
  document.documentElement.lang = language;
}

export function t(key: PlainKey): string {
  return plainMessage(current, key);
}

export function tCount(one: CountedKey, other: CountedKey, count: number): string {
  return countedMessage(current, one, other, count);
}

const logLabels: Record<Occasion, PlainKey> = {
  breakfast: 'logToBreakfast',
  lunch: 'logToLunch',
  dinner: 'logToDinner',
  snacks: 'logToSnacks',
};

export function logLabel(occasion: Occasion): string {
  return plainMessage(current, logLabels[occasion]);
}

export function nutrientName(key: NutrientKey): string {
  return nutrientNames[current][key];
}

export function nutrientGroupName(group: NutrientGroup): string {
  return nutrientGroupNames[current][group];
}

export function formatDay(day: string, parts: Intl.DateTimeFormatOptions): string {
  const localMidnight = Date.parse(`${day}T00:00`);
  const format = new Intl.DateTimeFormat(current, parts);
  return format.format(localMidnight);
}

export function formatNumber(value: number): string {
  const format = new Intl.NumberFormat(current, { maximumFractionDigits: 1 });
  return format.format(value);
}

export function formatNutrient(nutrient: NutrientKey, value: number): string {
  const maximumFractionDigits = nutrient === 'energy' ? 0 : 1;
  const format = new Intl.NumberFormat(current, { maximumFractionDigits });
  return format.format(value);
}
