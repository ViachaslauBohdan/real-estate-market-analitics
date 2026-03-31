import { Helmet } from 'react-helmet-async';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { SITE_URL } from '../config/site';

/** WebSite + SoftwareApplication JSON-LD for rich results */
export default function SiteJsonLd() {
  const { t, i18n } = useTranslation();
  const name = t('seo.siteName');
  const description = t('seo.jsonLdDescription');

  const jsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebSite',
          '@id': `${SITE_URL}/#website`,
          url: SITE_URL,
          name,
          description,
          inLanguage: i18n.language.startsWith('pl') ? 'pl-PL' : 'en',
          publisher: { '@id': `${SITE_URL}/#organization` },
        },
        {
          '@type': 'Organization',
          '@id': `${SITE_URL}/#organization`,
          name,
          url: SITE_URL,
        },
        {
          '@type': 'SoftwareApplication',
          name,
          applicationCategory: 'BusinessApplication',
          operatingSystem: 'Web',
          offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'PLN',
          },
          description,
          url: SITE_URL,
        },
      ],
    }),
    [name, description, i18n.language]
  );

  return (
    <Helmet>
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
    </Helmet>
  );
}
