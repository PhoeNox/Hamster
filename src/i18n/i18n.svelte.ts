import type { Language } from '../domain/settings';
import type { NutrientGroup, NutrientKey } from '../domain/nutrients';
import { messages, type MessageKey } from './messages';
import { nutrientGroupNames, nutrientNames } from './nutrientNames';

let current = $state<Language>('en');

export function setLanguage(language: Language): void {
  current = language;
  document.documentElement.lang = language;
}

export function t(key: MessageKey): string {
  return messages[current][key];
}

export function tCount(one: MessageKey, other: MessageKey, count: number): string {
  if (count === 1) return t(one);
  const digits = String(count);
  return t(other).replace('{count}', digits);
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
