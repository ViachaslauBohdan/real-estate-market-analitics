import { useCallback, useEffect, useMemo, useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CITIES, cityLabel } from '../cities';
import { formatEur, formatPln, formatPlnM2 } from '../format';
import PageSeo from '../seo/PageSeo';

const SEGMENT_KEYS = ['flat-sale', 'flat-rent', 'house-sale', 'house-rent'] as const;

type SegmentData = {
  missing?: boolean;
  segment?: string;
  scrapedAt?: string;
  counts?: { raw?: number; valid?: number; affordable?: number; goodDeals?: number };
  medians?: {
    price?: number | null;
    priceM2?: number | null;
    affordablePrice?: number | null;
    affordablePriceM2?: number | null;
  };
  histogram?: { label: string; from: number; to: number; count: number }[];
  neighborhoods?: { name: string; count: number; medianPriceM2: number; medianPrice: number }[];
  propertyTypes?: { rooms: Record<string, number>; mieszkanieVsDom: Record<string, number> };
  goodDeals?: Array<{
    title: string;
    offerUrl: string;
    price: number;
    priceM2: number;
    area?: number | null;
    dealReason?: string;
  }>;
};

type Report = {
  cityKey: string;
  affordableDefinition: { maxPriceBySegment: string; bottomQuartile: boolean };
  yieldProxy: {
    flats: { pct: number | null; disclaimer?: string; formula?: string; note?: string };
    houses: { pct: number | null; disclaimer?: string; formula?: string; note?: string };
  };
  segments: Record<string, SegmentData>;
  trends: Record<string, { medianPriceM2: { date: string; value: number }[] }>;
  limitations: string[];
  externals?: {
    eurPln: number | null;
    incomeMedianMonthly?: number | null;
    incomeSource?: string;
    macro?: { inflationNote?: string; ratesNote?: string };
  };
};

function roomTypeLabel(k: string, t: TFunction) {
  if (k === 'studio') return t('dashboard.studio');
  if (k === '1') return t('dashboard.oneRoom');
  return t('dashboard.nRooms', { n: k });
}

export default function Dashboard() {
  const { t } = useTranslation();
  const [city, setCity] = useState('poznan');
  const [maxPrice, setMaxPrice] = useState('');
  const [bottomQ, setBottomQ] = useState(false);
  const [tab, setTab] = useState('flat-sale');
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setErr(null);
    const q = new URLSearchParams({ city });
    if (maxPrice.trim()) q.set('maxPrice', maxPrice.trim());
    if (bottomQ) q.set('bottomQuartile', 'true');
    try {
      const r = await fetch(`/api/report?${q.toString()}`);
      if (!r.ok) throw new Error(await r.text());
      const j = (await r.json()) as Report;
      setReport(j);
    } catch (e) {
      setErr(String(e));
    } finally {
      setLoading(false);
    }
  }, [city, maxPrice, bottomQ]);

  useEffect(() => {
    void load();
  }, [load]);

  const seg = report?.segments?.[tab];
  const eur = report?.externals?.eurPln;

  const incomeVsPrice = useMemo(() => {
    const inc = report?.externals?.incomeMedianMonthly;
    const sale = report?.segments?.['flat-sale']?.medians?.affordablePrice;
    if (!inc || !sale) return null;
    const annualIncome = inc * 12;
    const years = sale / annualIncome;
    return { years, inc, sale };
  }, [report]);

  const trendData = report?.trends?.[tab]?.medianPriceM2 ?? [];

  return (
    <div className="min-h-screen text-zinc-900">
      <PageSeo
        title={t('seo.dashboardTitle', { city: cityLabel(city) })}
        description={t('seo.dashboardDesc', { city: cityLabel(city) })}
        path="/"
      />
      <header className="border-b border-zinc-200/80 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-widest text-indigo-600">{t('dashboard.tagline')}</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight text-zinc-900 md:text-4xl">
              {t('dashboard.heroTitle')}
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-zinc-600">{t('dashboard.heroSubtitle')}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <label className="flex flex-col text-xs font-medium text-zinc-500">
              {t('common.city')}
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="mt-1 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm outline-none ring-indigo-500/0 transition focus:ring-2"
              >
                {CITIES.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col text-xs font-medium text-zinc-500">
              {t('common.maxPrice')}
              <input
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder={t('common.maxPricePlaceholder')}
                className="mt-1 w-40 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm shadow-sm outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </label>
            <label className="flex items-center gap-2 pt-5 text-sm text-zinc-700">
              <input type="checkbox" checked={bottomQ} onChange={(e) => setBottomQ(e.target.checked)} />
              {t('common.bottomQuartile')}
            </label>
            <button
              type="button"
              onClick={() => void load()}
              className="mt-5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-500"
            >
              {t('common.refresh')}
            </button>
          </div>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="mx-auto max-w-6xl space-y-10 px-4 py-10 outline-none">
        {loading && <p className="text-sm text-zinc-500">{t('common.loading')}</p>}
        {err && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {err}
          </div>
        )}

        {report && (
          <>
            <section className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-zinc-900">{t('dashboard.executiveSummary')}</h2>
              <p className="mt-2 text-sm text-zinc-600">
                {t('dashboard.summaryCity')}{' '}
                <strong className="text-zinc-800">{report.cityKey}</strong>.{' '}
                {report.affordableDefinition.bottomQuartile
                  ? t('dashboard.affordableBandQ1')
                  : t('dashboard.affordableBandDefault')}{' '}
                {t('dashboard.eurNote')}
              </p>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl bg-zinc-50 p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">{t('dashboard.eurPln')}</p>
                  <p className="mt-1 text-2xl font-semibold">{report.externals?.eurPln?.toFixed(4) ?? '—'}</p>
                </div>
                <div className="rounded-xl bg-zinc-50 p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">{t('dashboard.dataCaveat')}</p>
                  <p className="mt-1 text-sm text-zinc-600">
                    <Trans
                      i18nKey="dashboard.dataCaveatText"
                      components={{ code: <code className="rounded bg-zinc-200/60 px-1" /> }}
                    />
                  </p>
                </div>
                <div className="rounded-xl bg-zinc-50 p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">{t('dashboard.yieldProxy')}</p>
                  <p className="mt-1 text-sm text-zinc-600">{t('dashboard.yieldProxyHelp')}</p>
                </div>
              </div>
            </section>

            <section className="flex flex-wrap gap-2 border-b border-zinc-200 pb-2">
              {SEGMENT_KEYS.map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setTab(k)}
                  className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                    tab === k ? 'bg-indigo-600 text-white shadow' : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                  }`}
                >
                  {t(`segments.${k}`)}
                </button>
              ))}
            </section>

            {seg?.missing && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                {t('dashboard.scrapeMissing')}{' '}
                <code className="rounded bg-amber-100 px-1">
                  npm run scrape -- --city={city} --segment={tab}
                </code>
              </div>
            )}

            {!seg?.missing && seg && (
              <>
                <section className="grid gap-4 md:grid-cols-4">
                  <Kpi label={t('dashboard.kpiMedianPrice')} value={formatPln(seg.medians?.affordablePrice)} sub={formatEur(seg.medians?.affordablePrice ?? null, eur ?? null) ?? undefined} />
                  <Kpi label={t('dashboard.kpiMedianM2')} value={formatPlnM2(seg.medians?.affordablePriceM2)} />
                  <Kpi label={t('dashboard.kpiListings')} value={`${seg.counts?.valid ?? 0} / ${seg.counts?.affordable ?? 0}`} />
                  <Kpi label={t('dashboard.kpiGoodDeals')} value={String(seg.counts?.goodDeals ?? 0)} sub={t('dashboard.kpiGoodDealsSub')} />
                </section>

                <section className="grid gap-6 lg:grid-cols-2">
                  <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
                    <h3 className="text-sm font-semibold text-zinc-800">{t('dashboard.priceDistribution')}</h3>
                    <div className="mt-4 h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={seg.histogram ?? []}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
                          <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                          <YAxis tick={{ fontSize: 11 }} />
                          <Tooltip />
                          <Bar dataKey="count" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
                    <h3 className="text-sm font-semibold text-zinc-800">{t('dashboard.medianOverTime')}</h3>
                    <p className="mt-1 text-xs text-zinc-500">{t('dashboard.trendsHint')}</p>
                    <div className="mt-4 h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={trendData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
                          <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                          <YAxis tick={{ fontSize: 11 }} />
                          <Tooltip />
                          <Line type="monotone" dataKey="value" stroke="#0d9488" strokeWidth={2} dot={false} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </section>

                <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
                  <h3 className="text-lg font-semibold">{t('dashboard.propertyMix')}</h3>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2 md:grid-cols-3">
                    {seg.propertyTypes?.rooms &&
                      Object.entries(seg.propertyTypes.rooms).map(([k, v]) => (
                        <div key={k} className="rounded-xl bg-zinc-50 px-4 py-3">
                          <p className="text-xs uppercase text-zinc-500">{roomTypeLabel(k, t)}</p>
                          <p className="text-xl font-semibold">{v}</p>
                        </div>
                      ))}
                  </div>
                </section>

                <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
                  <h3 className="text-lg font-semibold">{t('dashboard.neighborhoods')}</h3>
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-zinc-200 text-xs uppercase text-zinc-500">
                          <th className="py-2 pr-4">{t('dashboard.colArea')}</th>
                          <th className="py-2 pr-4">{t('dashboard.colListings')}</th>
                          <th className="py-2 pr-4">{t('dashboard.colMedianM2')}</th>
                          <th className="py-2">{t('dashboard.colMedianPrice')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(seg.neighborhoods ?? []).map((n) => (
                          <tr key={n.name} className="border-b border-zinc-100">
                            <td className="py-2 pr-4 font-medium">{n.name}</td>
                            <td className="py-2 pr-4">{n.count}</td>
                            <td className="py-2 pr-4">{formatPlnM2(n.medianPriceM2)}</td>
                            <td className="py-2">{formatPln(n.medianPrice)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section className="grid gap-6 lg:grid-cols-2">
                  <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
                    <h3 className="text-lg font-semibold">{t('dashboard.rentalYieldFlats')}</h3>
                    <YieldBlock y={report.yieldProxy.flats} />
                  </div>
                  <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
                    <h3 className="text-lg font-semibold">{t('dashboard.rentalYieldHouses')}</h3>
                    <YieldBlock y={report.yieldProxy.houses} />
                  </div>
                </section>

                <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
                  <h3 className="text-lg font-semibold">{t('dashboard.cheapRentals')}</h3>
                  <p className="mt-1 text-sm text-zinc-600">
                    {t('dashboard.cheapRentalsFlat')}{' '}
                    <strong>{formatPln(report.segments['flat-rent']?.medians?.affordablePrice)}</strong>
                  </p>
                  <p className="mt-2 text-sm text-zinc-600">
                    {t('dashboard.cheapRentalsHouse')}{' '}
                    <strong>{formatPln(report.segments['house-rent']?.medians?.affordablePrice)}</strong>
                  </p>
                </section>

                <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
                  <h3 className="text-lg font-semibold">{t('dashboard.incomeVsPrice')}</h3>
                  {incomeVsPrice ? (
                    <p className="mt-2 text-sm text-zinc-700">
                      {t('dashboard.incomeVsPriceText', {
                        inc: formatPln(incomeVsPrice.inc),
                        sale: formatPln(incomeVsPrice.sale),
                        years: incomeVsPrice.years.toFixed(1),
                      })}
                    </p>
                  ) : (
                    <p className="mt-2 text-sm text-zinc-600">
                      <Trans
                        i18nKey="dashboard.incomeVsPriceHint"
                        values={{ source: report.externals?.incomeSource ?? '—' }}
                        components={{
                          file: <code className="rounded bg-zinc-100 px-1" />,
                          key: <code className="rounded bg-zinc-100 px-1" />,
                        }}
                      />
                    </p>
                  )}
                </section>

                <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
                  <h3 className="text-lg font-semibold">{t('dashboard.macroExternal')}</h3>
                  <p className="mt-2 text-sm text-zinc-600">{report.externals?.macro?.inflationNote}</p>
                  <p className="mt-2 text-sm text-zinc-600">{report.externals?.macro?.ratesNote}</p>
                </section>

                <section className="rounded-2xl border border-amber-100 bg-amber-50/50 p-6">
                  <h3 className="text-lg font-semibold text-amber-950">{t('dashboard.notAvailable')}</h3>
                  <ul className="mt-3 list-inside list-disc text-sm text-amber-900">
                    {(report.limitations ?? []).map((l) => (
                      <li key={l}>{l}</li>
                    ))}
                  </ul>
                </section>

                <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
                  <h3 className="text-lg font-semibold">
                    {t('dashboard.goodDealsSegment', { segment: t(`segments.${tab}`) })}
                  </h3>
                  <div className="mt-4 grid gap-4 md:grid-cols-2">
                    {(seg.goodDeals ?? []).slice(0, 12).map((d) => (
                      <a
                        key={d.offerUrl}
                        href={d.offerUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="group rounded-xl border border-zinc-200 p-4 transition hover:border-indigo-300 hover:shadow-md"
                      >
                        <p className="text-sm font-medium text-zinc-900 group-hover:text-indigo-700">{d.title}</p>
                        <p className="mt-2 text-lg font-semibold">{formatPln(d.price)}</p>
                        <p className="text-sm text-zinc-600">{formatPlnM2(d.priceM2)}</p>
                        {d.dealReason && <p className="mt-2 text-xs text-emerald-700">{d.dealReason}</p>}
                      </a>
                    ))}
                  </div>
                </section>
              </>
            )}
          </>
        )}
      </main>

      <footer className="border-t border-zinc-200 py-8 text-center text-xs text-zinc-500">{t('common.footer')}</footer>
    </div>
  );
}

function Kpi({ label, value, sub }: { label: string; value: string; sub?: string | null }) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">{label}</p>
      <p className="mt-1 text-xl font-semibold text-zinc-900">{value}</p>
      {sub && <p className="mt-1 text-xs text-zinc-500">{sub}</p>}
    </div>
  );
}

function YieldBlock({
  y,
}: {
  y: { pct: number | null; disclaimer?: string; formula?: string; note?: string };
}) {
  if (y.note) {
    return <p className="mt-2 text-sm text-amber-800">{y.note}</p>;
  }
  return (
    <>
      <p className="mt-2 text-3xl font-semibold text-zinc-900">{y.pct != null ? `${y.pct}%` : '—'}</p>
      <p className="mt-2 text-xs text-zinc-500">{y.formula}</p>
      <p className="mt-2 text-sm text-zinc-600">{y.disclaimer}</p>
    </>
  );
}
