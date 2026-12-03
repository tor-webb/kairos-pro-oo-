import { countries as CL, continents as CONT } from "countries-list";
import isoCountries from "i18n-iso-countries";
import enLocale from "i18n-iso-countries/langs/en.json";

isoCountries.registerLocale(enLocale);

/** Continent slugs used in URLs → codes in countries-list. */
export const CONTINENTS: { slug: string; name: string; code: string }[] = Object.entries(CONT).map(([code, name]) => ({
  slug: name.toLowerCase().replace(/\s+/g, "-"),
  name,
  code,
}));

export function countryName(code: string): string {
  return isoCountries.getName(code, "en") ?? CL[code as keyof typeof CL]?.name ?? code;
}

export function continentBySlug(slug?: string) {
  return CONTINENTS.find((c) => c.slug === slug);
}

export function countriesInContinent(slug?: string): string[] {
  const c = continentBySlug(slug);
  if (!c) return [];
  return Object.entries(CL)
    .filter(([, v]) => v.continent === c.code)
    .map(([k]) => k);
}

export function isCountryCode(v?: string): v is string {
  return !!v && /^[A-Za-z]{2}$/.test(v) && v.toUpperCase() in CL;
}

export function numericToAlpha2(n: string): string | undefined {
  return isoCountries.numericToAlpha2(n);
}
