import {
  persistLocale,
  readLocaleCookie,
  rtlLocales,
} from '@/lib/i18n-persistence';

const clearLocaleCookie = () => {
  document.cookie =
    'propchain_locale=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
};

describe('i18n persistence', () => {
  beforeEach(() => {
    clearLocaleCookie();
  });

  afterAll(() => {
    clearLocaleCookie();
  });

  it('persists a locale in the propchain_locale cookie', () => {
    persistLocale('ar');

    expect(document.cookie).toContain('propchain_locale=ar');
    expect(readLocaleCookie(document.cookie)).toBe('ar');
  });

  it('overwrites a previously stored locale', () => {
    persistLocale('en');
    persistLocale('fr');

    expect(readLocaleCookie(document.cookie)).toBe('fr');
  });

  it('extracts the locale from a multi-cookie header', () => {
    expect(readLocaleCookie('session=abc; propchain_locale=he; theme=dark')).toBe(
      'he'
    );
  });

  it('returns null when the cookie is missing or empty', () => {
    expect(readLocaleCookie(null)).toBeNull();
    expect(readLocaleCookie(undefined)).toBeNull();
    expect(readLocaleCookie('')).toBeNull();
    expect(readLocaleCookie('session=abc; theme=dark')).toBeNull();
    expect(readLocaleCookie('propchain_locale=')).toBeNull();
  });

  it('identifies right-to-left locales', () => {
    expect(rtlLocales).toEqual(['ar', 'he']);
  });
});
