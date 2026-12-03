import { nutrientCatalog, type NutrientKey } from './nutrients';

export const languages = ['en', 'de'] as const;
export type Language = (typeof languages)[number];

export type Settings = { trackedNutrients: NutrientKey[]; language: Language };

export function defaultSettings(browserLanguages: readonly string[]): Settings {
  const primaryTags = browserLanguages.map((tag) => tag.split('-')[0]);
  const language = primaryTags.find(isLanguage) ?? 'en';
  return { trackedNutrients: ['energy', 'protein', 'fat', 'carbohydrates'], language };
}

export function setTracked(tracked: NutrientKey[], key: NutrientKey, isTracked: boolean): NutrientKey[] {
  const catalogKeys = Object.keys(nutrientCatalog) as NutrientKey[];
  return catalogKeys.filter((candidate) => (candidate === key ? isTracked : tracked.includes(candidate)));
}

function isLanguage(tag: string): tag is Language {
  return (languages as readonly string[]).includes(tag);
}
