/**
 * Persist the user's explicit locale choice in a cookie so the server
 * can read it on the next request and match SSR lang/dir to the
 * client-selected locale instead of always falling back to
 * Accept-Language detection. See issue #1042.
 */
import { locales, type Locale } from '@/lib/i18n-config';

const COOKIE_NAME = 'propchain_locale';
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

export const rtlLocales: Locale[] = ['ar', 'he'];

/**
 * Stores the chosen locale so it survives navigation and reload.
 */
export function persistLocale(locale: Locale) {
  if (typeof document === 'undefined') return;
  document.cookie = `${COOKIE_NAME}=${locale}; path=/; max-age=${ONE_YEAR_SECONDS}; SameSite=Lax`;
}

/**
 * Extracts the persisted locale from a Cookie header, or null when absent or
 * unrecognised.
 */
export function readLocaleCookie(cookieHeader: string | null | undefined): Locale | null {
  if (!cookieHeader) return null;
  const value = cookieHeader
    .split(';')
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith(`${COOKIE_NAME}=`))
    ?.slice(COOKIE_NAME.length + 1);

  return locales.find((locale) => locale === value) ?? null;
}
