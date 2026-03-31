export function formatPln(n: number | null | undefined) {
  if (n == null || !Number.isFinite(n)) return '—';
  return new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN', maximumFractionDigits: 0 }).format(n);
}

export function formatPlnM2(n: number | null | undefined) {
  if (n == null || !Number.isFinite(n)) return '—';
  return `${formatPln(n).replace(/\s/g, ' ')} / m²`;
}

export function formatEur(pln: number | null | undefined, eurRate: number | null | undefined) {
  if (pln == null || !eurRate) return null;
  const eur = pln / eurRate;
  return new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(eur);
}
