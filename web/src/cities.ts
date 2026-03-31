/** City keys must match shared/urls.js CITY_PRESETS */
export const CITIES: { key: string; label: string }[] = [
  { key: 'gdansk', label: 'Gdańsk' },
  { key: 'katowice', label: 'Katowice' },
  { key: 'krakow', label: 'Kraków' },
  { key: 'lodz', label: 'Łódź' },
  { key: 'poznan', label: 'Poznań' },
  { key: 'warszawa', label: 'Warszawa' },
  { key: 'wroclaw', label: 'Wrocław' },
];

export function cityLabel(key: string): string {
  return CITIES.find((c) => c.key === key)?.label ?? key;
}
