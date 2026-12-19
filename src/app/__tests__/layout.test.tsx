import React from 'react';
import { persistLocale } from '@/lib/i18n-persistence';

// Use the Node server renderer explicitly so jsdom's missing MessageChannel
// does not break rendering of the async server component.
const { renderToStaticMarkup } = require('react-dom/server.node') as typeof import('react-dom/server');

let mockRequestHeaders: Headers = new Headers();

jest.mock('next/headers', () => ({
  headers: async () => mockRequestHeaders,
}));

jest.mock('next/font/google', () => ({
  Geist: () => ({ variable: '--font-geist-sans' }),
  Geist_Mono: () => ({ variable: '--font-geist-mono' }),
}));

jest.mock('@/components/ClientProviders', () => ({
  ClientProviders: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="client-providers">{children}</div>
  ),
}));

jest.mock('@/components/GasPriceBanner', () => ({
  GasPriceBanner: () => <div data-testid="gas-price-banner" />,
}));

jest.mock('@/utils/earlyErrorSuppression', () => ({}));

jest.mock('../globals.css', () => ({}));

const ORIGIN_ENV_KEYS = [
  'ETHEREUM_MAINNET_RPC_URL',
  'POLYGON_MAINNET_RPC_URL',
  'BSC_MAINNET_RPC_URL',
  'NEXT_PUBLIC_IPFS_GATEWAY',
] as const;

async function renderRootLayout(options: {
  headers?: Record<string, string>;
  env?: Partial<Record<(typeof ORIGIN_ENV_KEYS)[number], string>>;
  children?: React.ReactNode;
} = {}) {
  const {
    headers = {},
    env = {},
    children = <main data-testid="page-content">Page content</main>,
  } = options;

  mockRequestHeaders = new Headers(headers);

  for (const key of ORIGIN_ENV_KEYS) {
    const value = env[key];
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }

  jest.resetModules();

  const layoutModule = await import('@/app/layout');
  const element = await layoutModule.default({ children });

  return {
    html: renderToStaticMarkup(element),
    metadata: layoutModule.metadata,
  };
}

describe('RootLayout', () => {
  beforeEach(() => {
    document.cookie =
      'propchain_locale=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
  });

  it('defaults to English left-to-right when no locale headers are present', async () => {
    const { html, metadata } = await renderRootLayout();

    expect(html).toContain('<html lang="en" dir="ltr"');
    expect(metadata.title).toBe('PropChain - Multi-Chain Real Estate Platform');
    expect(metadata.description).toBe(
      'Seamless multi-chain wallet connectivity for real estate tokenization on Ethereum, Polygon, and BSC'
    );
  });

  it('falls back to Accept-Language when no locale cookie is set', async () => {
    const { html } = await renderRootLayout({
      headers: { 'accept-language': 'fr-FR,fr;q=0.9,en;q=0.8' },
    });

    expect(html).toContain('<html lang="fr" dir="ltr"');
  });

  it('sets right-to-left direction for right-to-left languages', async () => {
    const hebrew = await renderRootLayout({
      headers: { 'accept-language': 'he-IL,he;q=0.9' },
    });
    expect(hebrew.html).toContain('<html lang="he" dir="rtl"');

    const arabic = await renderRootLayout({
      headers: { cookie: 'session=abc; propchain_locale=ar' },
    });
    expect(arabic.html).toContain('<html lang="ar" dir="rtl"');
  });

  it('prefers the persisted locale cookie over Accept-Language', async () => {
    const englishWithArabicHeader = await renderRootLayout({
      headers: {
        cookie: 'propchain_locale=en',
        'accept-language': 'ar-SA,ar;q=0.9',
      },
    });

    expect(englishWithArabicHeader.html).toContain(
      '<html lang="en" dir="ltr"'
    );
  });

  it('uses the persisted locale for server rendering after a client locale change', async () => {
    persistLocale('he');

    const { html } = await renderRootLayout({
      headers: {
        cookie: document.cookie,
        'accept-language': 'en-US,en;q=0.9',
      },
    });

    expect(html).toContain('<html lang="he" dir="rtl"');
  });

  it('renders providers and nonce without preconnecting to on-demand origins', async () => {
    const { html } = await renderRootLayout({
      headers: { 'x-nonce': 'nonce-123' },
      env: {
        ETHEREUM_MAINNET_RPC_URL: 'https://rpc.example.com/v3/key',
        NEXT_PUBLIC_IPFS_GATEWAY: 'https://ipfs.example.com/ipfs/',
        POLYGON_MAINNET_RPC_URL: 'http://insecure.example.com',
        BSC_MAINNET_RPC_URL: 'not-a-url',
      },
    });

    expect(html).toContain('nonce="nonce-123"');
    expect(html).toContain('data-testid="gas-price-banner"');
    expect(html).toContain('data-testid="client-providers"');
    expect(html).toContain('data-testid="page-content"');
    expect(html).not.toContain('rel="preconnect"');
  });

  it('runs the theme bootstrap script before hydration for each theme state', async () => {
    const { html } = await renderRootLayout();
    const scriptMatch = html.match(/<script[^>]*>([\s\S]*?)<\/script>/);

    expect(scriptMatch).not.toBeNull();
    const script = scriptMatch?.[1] ?? '';

    const runBootstrap = (theme: string | null, prefersDark: boolean) => {
      const classes = new Set<string>();
      const documentElement = {
        classList: {
          remove: (...names: string[]) => {
            names.forEach((name) => classes.delete(name));
          },
          add: (name: string) => {
            classes.add(name);
          },
        },
        style: { colorScheme: '' },
      };
      const localStorage = {
        getItem: jest.fn(() => theme),
      };
      const fakeWindow = {
        matchMedia: jest.fn(() => ({ matches: prefersDark })),
      };

      new Function('localStorage', 'window', 'document', script)(
        localStorage,
        fakeWindow,
        { documentElement }
      );

      return { classes, colorScheme: documentElement.style.colorScheme };
    };

    const dark = runBootstrap('dark', false);
    expect(dark.classes.has('dark')).toBe(true);
    expect(dark.colorScheme).toBe('dark');

    const light = runBootstrap('light', true);
    expect(light.classes.has('light')).toBe(true);
    expect(light.classes.has('dark')).toBe(false);
    expect(light.colorScheme).toBe('light');

    const systemDark = runBootstrap('system', true);
    expect(systemDark.classes.has('dark')).toBe(true);
    expect(systemDark.colorScheme).toBe('dark');

    const systemLight = runBootstrap(null, false);
    expect(systemLight.classes.size).toBe(0);
    expect(systemLight.colorScheme).toBe('light');
  });
});
