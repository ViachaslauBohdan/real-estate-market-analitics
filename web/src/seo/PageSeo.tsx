import { Helmet } from 'react-helmet-async';
import { useTranslation } from 'react-i18next';
import { SITE_URL } from '../config/site';

type Props = {
  title: string;
  description?: string;
  path: string;
  /** When true, ask crawlers not to index (e.g. staging). VITE_NOINDEX=true */
  noindex?: boolean;
  /** Optional OG image (absolute URL recommended) */
  ogImage?: string;
};

export default function PageSeo({ title, description, path, noindex, ogImage }: Props) {
  const { t, i18n } = useTranslation();
  const siteName = t('seo.siteName');
  const metaDesc = description ?? t('seo.jsonLdDescription');
  const fullTitle = title.includes(siteName) ? title : `${title} | ${siteName}`;
  const canonical = `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
  const envNoindex = import.meta.env.VITE_NOINDEX === 'true';
  const shouldNoindex = noindex || envNoindex;
  const ogLocale = i18n.language.startsWith('pl') ? 'pl_PL' : 'en_US';
  const ogLocaleAlt = i18n.language.startsWith('pl') ? 'en_US' : 'pl_PL';

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={metaDesc} />
      <meta name="keywords" content={t('seo.keywords')} />
      <link rel="canonical" href={canonical} />

      <meta property="og:type" content="website" />
      <meta property="og:site_name" content={siteName} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={metaDesc} />
      <meta property="og:url" content={canonical} />
      <meta property="og:locale" content={ogLocale} />
      <meta property="og:locale:alternate" content={ogLocaleAlt} />
      {ogImage && <meta property="og:image" content={ogImage} />}

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={metaDesc} />

      <meta
        name="robots"
        content={
          shouldNoindex
            ? 'noindex, nofollow'
            : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
        }
      />
      <meta name="googlebot" content={shouldNoindex ? 'noindex, nofollow' : 'index, follow'} />

      <meta name="theme-color" content="#4f46e5" />
      <meta name="format-detection" content="telephone=no" />
    </Helmet>
  );
}
