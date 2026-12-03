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
  foods: 'Foods',
  newFood: 'New Food',
  editFood: 'Edit Food',
  searchFoods: 'Search Foods',
  noFoodsFound: 'No Foods found.',
  name: 'Name',
  baseUnit: 'Base Unit',
  valuesPer100: 'Values per 100',
  unknownValue: 'unknown',
  servings: 'Servings',
  servingName: 'Serving name',
  amount: 'Amount',
  addServing: 'Add Serving',
  removeServing: 'Remove Serving',
  barcode: 'Barcode',
  save: 'Save',
  cancel: 'Cancel',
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
  foods: 'Lebensmittel',
  newFood: 'Neues Lebensmittel',
  editFood: 'Lebensmittel bearbeiten',
  searchFoods: 'Lebensmittel suchen',
  noFoodsFound: 'Keine Lebensmittel gefunden.',
  name: 'Name',
  baseUnit: 'Basiseinheit',
  valuesPer100: 'Werte pro 100',
  unknownValue: 'unbekannt',
  servings: 'Portionsgrößen',
  servingName: 'Name der Portionsgröße',
  amount: 'Menge',
  addServing: 'Portionsgröße hinzufügen',
  removeServing: 'Portionsgröße entfernen',
  barcode: 'Barcode',
  save: 'Speichern',
  cancel: 'Abbrechen',
};

export const messages: Record<Language, Record<MessageKey, string>> = { en, de };

export const languageNames: Record<Language, string> = { en: 'English', de: 'Deutsch' };
