import { useTranslation } from 'react-i18next';

export default function LanguageSwitcher() {
  const { i18n, t } = useTranslation();
  const lng = i18n.language?.startsWith('pl') ? 'pl' : 'en';

  return (
    <div
      className="flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 p-0.5 text-xs font-medium"
      role="group"
      aria-label="Language"
    >
      <button
        type="button"
        onClick={() => void i18n.changeLanguage('en')}
        className={`rounded-md px-2 py-1 transition ${
          lng === 'en' ? 'bg-white text-indigo-700 shadow-sm' : 'text-zinc-600 hover:text-zinc-900'
        }`}
      >
        {t('layout.langEn')}
      </button>
      <button
        type="button"
        onClick={() => void i18n.changeLanguage('pl')}
        className={`rounded-md px-2 py-1 transition ${
          lng === 'pl' ? 'bg-white text-indigo-700 shadow-sm' : 'text-zinc-600 hover:text-zinc-900'
        }`}
      >
        {t('layout.langPl')}
      </button>
    </div>
  );
}
