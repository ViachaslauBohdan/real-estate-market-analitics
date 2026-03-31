import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import pl from './locales/pl.json';

const STORAGE_KEY = 'i18nextLng';

function storedLng(): string | undefined {
  try {
    return localStorage.getItem(STORAGE_KEY) || undefined;
  } catch {
    return undefined;
  }
}

function syncHtmlLang() {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = i18n.language.startsWith('pl') ? 'pl' : 'en';
}

void i18n
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      pl: { translation: pl },
    },
    lng: storedLng() || 'en',
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
  })
  .then(() => {
    syncHtmlLang();
  });

i18n.on('languageChanged', (lng) => {
  try {
    localStorage.setItem(STORAGE_KEY, lng);
  } catch {
    /* ignore */
  }
  syncHtmlLang();
});

export default i18n;
