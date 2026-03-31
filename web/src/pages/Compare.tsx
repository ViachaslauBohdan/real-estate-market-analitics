import { useCallback, useEffect, useMemo, useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CITIES, cityLabel } from '../cities';
import { formatPln, formatPlnM2 } from '../format';
import PageSeo from '../seo/PageSeo';

const DEFAULT_KEYS = ['warszawa', 'wroclaw', 'lodz', 'katowice'];

type SegSlice = {
  missing?: boolean;
  affordableCount?: number;
  validCount?: number;
  medianPrice?: number | null;
  medianPriceM2?: number | null;
};

type CityRow = {
  cityKey: string;
  yieldFlats: { pct: number | null; note?: string };
  yieldHouses: { pct: number | null; note?: string };
  segments: Record<string, SegSlice>;
};

type CompareResponse = {
  generatedAt: string;
  cities: CityRow[];
  invalidCityKeys?: string[];
  affordableNote?: string;
};

export default function Compare() {
  const { t, i18n } = useTranslation();
  const [selected, setSelected] = useState<Set<string>>(() => new Set(DEFAULT_KEYS));
  const [maxPrice, setMaxPrice] = useState('');
  const [bottomQ, setBottomQ] = useState(false);
  const [data, setData] = useState<CompareResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const toggle = (key: string) => {
    setSelected((prev) => {
      const n = new Set(prev);
      if (n.has(key)) n.delete(key);
      else n.add(key);
      return n;
    });
  };

  const load = useCallback(async () => {
    const keys = [...selected];
    if (!keys.length) {
      setData(null);
      setErr(t('compare.selectOneCity'));
      return;
    }
    setLoading(true);
    setErr(null);
    const q = new URLSearchParams({ cities: keys.join(',') });
    if (maxPrice.trim()) q.set('maxPrice', maxPrice.trim());
    if (bottomQ) q.set('bottomQuartile', 'true');
    try {
      const r = await fetch(`/api/compare?${q.toString()}`);
      if (!r.ok) throw new Error(await r.text());
      setData((await r.json()) as CompareResponse);
    } catch (e) {
      setErr(String(e));
    } finally {
      setLoading(false);
    }
  }, [selected, maxPrice, bottomQ, t]);

  useEffect(() => {
    if (selected.size === 0) {
      setData(null);
      setErr(t('compare.selectOneCity'));
      setLoading(false);
      return;
    }
    void load();
  }, [load, selected.size, t]);

  const chartFlatM2 = useMemo(() => {
    if (!data?.cities) return [];
    return data.cities.map((c) => ({
      name: cityLabel(c.cityKey),
      m2: c.segments['flat-sale']?.missing ? null : c.segments['flat-sale']?.medianPriceM2,
      count: c.segments['flat-sale']?.affordableCount,
    }));
  }, [data]);

  const chartHouseM2 = useMemo(() => {
    if (!data?.cities) return [];
    return data.cities.map((c) => ({
      name: cityLabel(c.cityKey),
      m2: c.segments['house-sale']?.missing ? null : c.segments['house-sale']?.medianPriceM2,
      count: c.segments['house-sale']?.affordableCount,
    }));
  }, [data]);

  const chartYield = useMemo(() => {
    if (!data?.cities) return [];
    return data.cities.map((c) => ({
      name: cityLabel(c.cityKey),
      flats: c.yieldFlats?.pct ?? null,
      houses: c.yieldHouses?.pct ?? null,
    }));
  }, [data]);

  return (
    <div className="min-h-screen text-zinc-900">
      <PageSeo
        title={t('seo.compareTitle')}
        description={t('seo.compareDesc')}
        path="/compare"
      />
      <header className="border-b border-zinc-200/80 bg-white/80 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 py-8">
          <p className="text-sm font-medium uppercase tracking-widest text-teal-700">{t('compare.tagline')}</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-zinc-900 md:text-4xl">{t('compare.heroTitle')}</h1>
          <p className="mt-2 max-w-2xl text-sm text-zinc-600">
            <Trans
              i18nKey="compare.heroSubtitle"
              components={{ code: <code className="rounded bg-zinc-100 px-1" /> }}
            />
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <div className="flex flex-wrap gap-2">
              {CITIES.map((c) => (
                <label
                  key={c.key}
                  className={`flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm ${
                    selected.has(c.key)
                      ? 'border-teal-600 bg-teal-50 text-teal-900'
                      : 'border-zinc-200 bg-white text-zinc-600'
                  }`}
                >
                  <input type="checkbox" checked={selected.has(c.key)} onChange={() => toggle(c.key)} className="rounded" />
                  {c.label}
                </label>
              ))}
            </div>
            <label className="flex flex-col text-xs font-medium text-zinc-500">
              {t('common.maxPrice')}
              <input
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder={t('common.maxPricePlaceholder')}
                className="mt-1 w-36 rounded-lg border border-zinc-200 px-2 py-1.5 text-sm"
              />
            </label>
            <label className="flex items-center gap-2 pt-5 text-sm">
              <input type="checkbox" checked={bottomQ} onChange={(e) => setBottomQ(e.target.checked)} />
              {t('common.bottomQuartile')}
            </label>
            <button
              type="button"
              onClick={() => void load()}
              className="mt-5 rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-600"
            >
              {t('common.refresh')}
            </button>
          </div>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="mx-auto max-w-6xl space-y-10 px-4 py-10 outline-none">
        {loading && <p className="text-sm text-zinc-500">{t('common.loading')}</p>}
        {err && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{err}</div>}
        {data?.invalidCityKeys?.length ? (
          <p className="text-sm text-amber-800">
            {t('compare.ignoredKeys')} {data.invalidCityKeys.join(', ')}
          </p>
        ) : null}
        {data?.affordableNote && <p className="text-xs text-zinc-500">{data.affordableNote}</p>}

        {data && (
          <>
            <section className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
                <h2 className="text-sm font-semibold text-zinc-800">{t('compare.chartFlatM2')}</h2>
                <div className="mt-4 h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartFlatM2}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(v: number) => (v != null ? formatPlnM2(v) : '—')} />
                      <Bar dataKey="m2" fill="#0d9488" name={t('compare.legendM2')} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
                <h2 className="text-sm font-semibold text-zinc-800">{t('compare.chartHouseM2')}</h2>
                <div className="mt-4 h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartHouseM2}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(v: number) => (v != null ? formatPlnM2(v) : '—')} />
                      <Bar dataKey="m2" fill="#6366f1" name={t('compare.legendM2')} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
              <h2 className="text-sm font-semibold text-zinc-800">{t('compare.chartYield')}</h2>
              <p className="mt-1 text-xs text-zinc-500">{t('compare.chartYieldHint')}</p>
              <div className="mt-4 h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartYield}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="flats" fill="#0d9488" name={t('compare.legendFlats')} radius={[4, 4, 0, 0]} />
                    <Bar dataKey="houses" fill="#6366f1" name={t('compare.legendHouses')} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white shadow-sm">
              <table className="w-full min-w-[800px] text-left text-sm">
                <thead>
                  <tr className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase text-zinc-600">
                    <th className="px-4 py-3">{t('compare.tableCity')}</th>
                    <th className="px-4 py-3">{t('compare.tableFlatSale')}</th>
                    <th className="px-4 py-3">{t('compare.tableFlatRent')}</th>
                    <th className="px-4 py-3">{t('compare.tableHouseSale')}</th>
                    <th className="px-4 py-3">{t('compare.tableHouseRent')}</th>
                    <th className="px-4 py-3">{t('compare.tableYieldFlats')}</th>
                    <th className="px-4 py-3">{t('compare.tableYieldHouses')}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.cities.map((row) => (
                    <tr key={row.cityKey} className="border-b border-zinc-100">
                      <td className="px-4 py-3 font-medium">{cityLabel(row.cityKey)}</td>
                      <td className="px-4 py-3">
                        {row.segments['flat-sale']?.missing ? '—' : formatPlnM2(row.segments['flat-sale']?.medianPriceM2)}
                      </td>
                      <td className="px-4 py-3">
                        {row.segments['flat-rent']?.missing ? '—' : formatPln(row.segments['flat-rent']?.medianPrice)}
                      </td>
                      <td className="px-4 py-3">
                        {row.segments['house-sale']?.missing
                          ? '—'
                          : formatPlnM2(row.segments['house-sale']?.medianPriceM2)}
                      </td>
                      <td className="px-4 py-3">
                        {row.segments['house-rent']?.missing ? '—' : formatPln(row.segments['house-rent']?.medianPrice)}
                      </td>
                      <td className="px-4 py-3">
                        {row.yieldFlats?.pct != null ? `${row.yieldFlats.pct}%` : '—'}
                      </td>
                      <td className="px-4 py-3">
                        {row.yieldHouses?.pct != null ? `${row.yieldHouses.pct}%` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <p className="text-center text-xs text-zinc-500">
              {t('compare.generated', {
                date: new Date(data.generatedAt).toLocaleString(i18n.language.startsWith('pl') ? 'pl-PL' : 'en-GB'),
              })}
            </p>
          </>
        )}
      </main>

      <footer className="border-t border-zinc-200 py-8 text-center text-xs text-zinc-500">{t('compare.footer')}</footer>
    </div>
  );
}
