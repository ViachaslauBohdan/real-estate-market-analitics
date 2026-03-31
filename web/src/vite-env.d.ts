/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Public site URL (no trailing slash) for canonical, OG, JSON-LD */
  readonly VITE_PUBLIC_SITE_URL?: string;
  /** Google Analytics 4 Measurement ID (G-XXXXXXXX) */
  readonly VITE_GA_MEASUREMENT_ID?: string;
  /** Set to "true" to emit noindex (staging) */
  readonly VITE_NOINDEX?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
