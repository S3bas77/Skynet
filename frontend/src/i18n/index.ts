import { es } from './es';

export const translations = {
  es,
};

export type Lang = keyof typeof translations;

export const defaultLang: Lang = 'es';

export function t(path: string, lang: Lang = defaultLang): string {
  const keys = path.split('.');
  let value: any = translations[lang];

  for (const key of keys) {
    value = value?.[key];
  }

  return value || path;
}