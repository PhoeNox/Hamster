import type { Language } from '../domain/settings';

const en = {
  appTitle: 'Food Tracker',
  previousDay: 'Previous day',
  nextDay: 'Next day',
  today: 'Today',
  noEntries: 'Nothing logged yet.',
  settings: 'Settings',
  back: 'Back',
  language: 'Language',
};

export type MessageKey = keyof typeof en;

const de: Record<MessageKey, string> = {
  appTitle: 'Food Tracker',
  previousDay: 'Vorheriger Tag',
  nextDay: 'Nächster Tag',
  today: 'Heute',
  noEntries: 'Noch nichts eingetragen.',
  settings: 'Einstellungen',
  back: 'Zurück',
  language: 'Sprache',
};

export const messages: Record<Language, Record<MessageKey, string>> = { en, de };

export const languageNames: Record<Language, string> = { en: 'English', de: 'Deutsch' };
