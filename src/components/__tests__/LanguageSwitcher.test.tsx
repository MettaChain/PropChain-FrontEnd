import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';

jest.mock('@/components/ui/button', () => ({
  Button: ({
    children,
    variant,
    size,
    ...props
  }: React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: string;
    size?: string;
  }) => (
    <button type="button" data-variant={variant} data-size={size} {...props}>
      {children}
    </button>
  ),
}));

jest.mock('@/components/ui/dropdown-menu', () => ({
  DropdownMenu: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  DropdownMenuTrigger: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  DropdownMenuContent: ({ children }: { children: React.ReactNode }) => (
    <div role="menu">{children}</div>
  ),
  DropdownMenuItem: ({
    children,
    onClick,
    className,
  }: {
    children: React.ReactNode;
    onClick?: () => void;
    className?: string;
  }) => (
    <button
      type="button"
      role="menuitem"
      data-testid="language-option"
      onClick={onClick}
      className={className}
    >
      {children}
    </button>
  ),
}));

jest.mock('@/utils/logger', () => ({
  logger: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
  },
}));

// Replace the localStorage stub from jest.setup.js so the i18n language
// detector can actually persist the selected locale during this test.
const storage = new Map<string, string>();
const localStorageShim: Storage = {
  getItem: (key) => storage.get(key) ?? null,
  setItem: (key, value) => {
    storage.set(key, String(value));
  },
  removeItem: (key) => {
    storage.delete(key);
  },
  clear: () => {
    storage.clear();
  },
  key: (index) => Array.from(storage.keys())[index] ?? null,
  get length() {
    return storage.size;
  },
};

Object.defineProperty(window, 'localStorage', {
  value: localStorageShim,
  writable: true,
  configurable: true,
});

const i18n = require('@/lib/i18n').default as typeof import('@/lib/i18n').default;
const { logger } = jest.requireMock('@/utils/logger') as {
  logger: { info: jest.Mock };
};

const languageOptions = [
  'English',
  'Español',
  'Français',
  'Deutsch',
  '中文',
  'العربية',
  'עברית',
];

const clearLocaleCookie = () => {
  document.cookie =
    'propchain_locale=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
};

describe('LanguageSwitcher', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    storage.clear();
    clearLocaleCookie();
    document.documentElement.lang = 'en';
    document.documentElement.dir = 'ltr';
    await i18n.changeLanguage('en');
    storage.clear();
  });

  it('shows the active language in the trigger', () => {
    render(<LanguageSwitcher />);

    expect(screen.getByText('🇺🇸 English')).toBeInTheDocument();
  });

  it('offers every supported language', () => {
    render(<LanguageSwitcher />);

    const options = screen.getAllByTestId('language-option');
    expect(options).toHaveLength(languageOptions.length);
    languageOptions.forEach((name) => {
      expect(
        options.some((option) => option.textContent?.includes(name))
      ).toBe(true);
    });
  });

  it('highlights only the active language', () => {
    render(<LanguageSwitcher />);

    const active = screen
      .getAllByTestId('language-option')
      .filter((option) => option.className.includes('bg-accent'));
    expect(active).toHaveLength(1);
    expect(active[0]).toHaveTextContent('English');
  });

  it('changes locale, persists it, and updates the UI language and direction', async () => {
    render(<LanguageSwitcher />);

    const spanishOption = screen
      .getAllByTestId('language-option')
      .find((option) => option.textContent?.includes('Español'))!;
    fireEvent.click(spanishOption);

    await waitFor(() => {
      expect(i18n.language).toBe('es');
    });

    expect(window.localStorage.getItem('i18nextLng')).toBe('es');
    expect(document.cookie).toContain('propchain_locale=es');
    expect(document.documentElement.lang).toBe('es');
    expect(document.documentElement.dir).toBe('ltr');
    expect(screen.getByText('🇪🇸 Español')).toBeInTheDocument();
    expect(logger.info).toHaveBeenCalledWith(
      'Component: LanguageSwitcher - changeLanguage',
      {
        component: 'LanguageSwitcher',
        action: 'changeLanguage',
        metadata: { languageCode: 'es', rtl: false },
      }
    );
  });

  it.each([
    ['العربية', 'ar'],
    ['עברית', 'he'],
  ])(
    'sets right-to-left direction and persistence for %s',
    async (label, code) => {
      render(<LanguageSwitcher />);

      const option = screen
        .getAllByTestId('language-option')
        .find((item) => item.textContent?.includes(label))!;
      fireEvent.click(option);

      await waitFor(() => {
        expect(i18n.language).toBe(code);
      });

      expect(window.localStorage.getItem('i18nextLng')).toBe(code);
      expect(document.cookie).toContain(`propchain_locale=${code}`);
      expect(document.documentElement.lang).toBe(code);
      expect(document.documentElement.dir).toBe('rtl');
      expect(logger.info).toHaveBeenCalledWith(
        'Component: LanguageSwitcher - changeLanguage',
        {
          component: 'LanguageSwitcher',
          action: 'changeLanguage',
          metadata: { languageCode: code, rtl: true },
        }
      );
    }
  );

  it('restores left-to-right direction when switching back to English', async () => {
    await i18n.changeLanguage('ar');
    render(<LanguageSwitcher />);

    const englishOption = screen
      .getAllByTestId('language-option')
      .find((option) => option.textContent?.includes('English'))!;
    fireEvent.click(englishOption);

    await waitFor(() => {
      expect(i18n.language).toBe('en');
    });

    expect(window.localStorage.getItem('i18nextLng')).toBe('en');
    expect(document.cookie).toContain('propchain_locale=en');
    expect(document.documentElement.lang).toBe('en');
    expect(document.documentElement.dir).toBe('ltr');
  });
});
