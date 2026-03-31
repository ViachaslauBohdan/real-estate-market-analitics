import { Helmet } from 'react-helmet-async';
import { useTranslation } from 'react-i18next';
import { NavLink, Outlet } from 'react-router-dom';
import LanguageSwitcher from './LanguageSwitcher';
import SiteJsonLd from './seo/SiteJsonLd';

export default function Layout() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language.startsWith('pl') ? 'pl' : 'en';

  return (
    <div className="min-h-screen text-zinc-900">
      <Helmet htmlAttributes={{ lang }} defaultTitle={t('seo.siteName')} />
      <SiteJsonLd />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-indigo-600 focus:px-4 focus:py-2 focus:text-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
      >
        {t('layout.skipToContent')}
      </a>
      <div className="border-b border-zinc-200 bg-white/90">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <span className="text-sm font-semibold text-zinc-800">{t('layout.brand')}</span>
          <div className="flex flex-wrap items-center gap-2">
            <LanguageSwitcher />
            <nav className="flex gap-1" aria-label={t('layout.navAria')}>
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm font-medium transition ${
                    isActive ? 'bg-indigo-600 text-white' : 'text-zinc-600 hover:bg-zinc-100'
                  }`
                }
              >
                {t('layout.navReport')}
              </NavLink>
              <NavLink
                to="/compare"
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm font-medium transition ${
                    isActive ? 'bg-indigo-600 text-white' : 'text-zinc-600 hover:bg-zinc-100'
                  }`
                }
              >
                {t('layout.navCompare')}
              </NavLink>
            </nav>
          </div>
        </div>
      </div>
      <Outlet />
    </div>
  );
}
