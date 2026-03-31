/** Base URL for canonical links, OG tags, and JSON-LD (no trailing slash). Set VITE_PUBLIC_SITE_URL in production. */
export const SITE_URL = (import.meta.env.VITE_PUBLIC_SITE_URL || 'http://localhost:5173').replace(/\/$/, '');

export const SITE_NAME = 'Otodom Analytics — rynek mieszkań i domów';

export const DEFAULT_DESCRIPTION =
  'Analiza cen mieszkań i domów na sprzedaż i wynajem: mediana zł/m², przystępne widełki cenowe, porównanie miast (Poznań, Warszawa, Wrocław, Łódź, Katowice i inne) oraz lista korzystnych ofert z Otodom.';
