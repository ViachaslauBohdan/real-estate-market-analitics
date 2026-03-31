import { onCLS, onFCP, onINP, onLCP, onTTFB } from 'web-vitals';
import type { Metric } from 'web-vitals';

type GaWindow = Window & { gtag?: (...args: unknown[]) => void; dataLayer?: unknown[] };

function gaId(): string | undefined {
  return import.meta.env.VITE_GA_MEASUREMENT_ID;
}

function registerVitals(report: (m: Metric) => void) {
  onCLS(report);
  onINP(report);
  onLCP(report);
  onFCP(report);
  onTTFB(report);
}

/**
 * Core Web Vitals → optional GA4 (VITE_GA_MEASUREMENT_ID) + console in dev.
 * Helps Search Console / CrUX when GA is linked.
 */
export function initWebVitalsAndAnalytics(): void {
  const id = gaId();
  const w = window as GaWindow;

  const report = (metric: Metric) => {
    if (id && typeof w.gtag === 'function') {
      w.gtag('event', metric.name, {
        value: Math.round(metric.name === 'CLS' ? metric.value * 1000 : metric.value),
        metric_id: metric.id,
        metric_value: metric.value,
        non_interaction: true,
      });
    }
    if (import.meta.env.DEV) {
      // eslint-disable-next-line no-console
      console.debug('[web-vitals]', metric.name, metric.value);
    }
  };

  if (id) {
    w.dataLayer = w.dataLayer || [];
    w.gtag = function gtag(...args: unknown[]) {
      w.dataLayer!.push(args);
    };
    w.gtag('js', new Date());
    w.gtag('config', id, { send_page_view: true, anonymize_ip: true });

    const s = document.createElement('script');
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
    s.onload = () => registerVitals(report);
    document.head.appendChild(s);
  } else {
    registerVitals(report);
  }
}
