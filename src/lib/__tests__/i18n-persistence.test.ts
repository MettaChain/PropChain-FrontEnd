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

  it('stores the locale for one year and scopes it to the site', () => {
    let written: string | undefined;
    const originalDescriptor = Object.getOwnPropertyDescriptor(document, 'cookie');

    Object.defineProperty(document, 'cookie', {
      configurable: true,
      get: () => written ?? '',
      set: (value: string) => {
        written = value;
      },
    });

    try {
      persistLocale('he');
      expect(written).toBe(
        'propchain_locale=he; path=/; max-age=31536000; SameSite=Lax'
      );
    } finally {
      if (originalDescriptor) {
        Object.defineProperty(document, 'cookie', originalDescriptor);
      } else {
        Reflect.deleteProperty(document, 'cookie');
      }
    }
  });

  it('does nothing during server-side rendering when document is unavailable', () => {
    const originalDescriptor = Object.getOwnPropertyDescriptor(
      globalThis,
      'document'
    );

    Object.defineProperty(globalThis, 'document', {
      configurable: true,
      writable: true,
      value: undefined,
    });

    try {
      expect(() => persistLocale('en')).not.toThrow();
    } finally {
      if (originalDescriptor) {
        Object.defineProperty(globalThis, 'document', originalDescriptor);
      }
    }
  });

  it('extracts the locale from a multi-cookie header', () => {
    expect(readLocaleCookie('session=abc; propchain_locale=he; theme=dark')).toBe(
      'he'
    );
  });

  it('extracts the locale when it is the only cookie', () => {
    expect(readLocaleCookie('propchain_locale=ar')).toBe('ar');
  });

  it('returns null when the cookie is missing or empty', () => {
    expect(readLocaleCookie(null)).toBeNull();
    expect(readLocaleCookie(undefined)).toBeNull();
    expect(readLocaleCookie('')).toBeNull();
    expect(readLocaleCookie('session=abc; theme=dark')).toBeNull();
    expect(readLocaleCookie('propchain_locale=')).toBeNull();
  });

  it('returns null for malformed cookie headers', () => {
    expect(readLocaleCookie('propchain_locale')).toBeNull();
    expect(readLocaleCookie('propchain_locale=; session=abc')).toBeNull();
    expect(readLocaleCookie('propchain_locale=unsupported')).toBeNull();
    expect(readLocaleCookie('not_propchain_locale=ar')).toBeNull();
  });

  it('identifies right-to-left locales', () => {
    expect(rtlLocales).toEqual(['ar', 'he']);
  });
});
