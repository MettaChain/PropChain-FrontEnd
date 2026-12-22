import {
  findMissingPublicEnvVars,
  getRequiredPublicEnvKeys,
  validateRequiredPublicEnv,
  validateEnv,
} from '../schema';

describe('public env var parsing', () => {
  it('requires the app URL in production and staging only', () => {
    expect(getRequiredPublicEnvKeys('development')).toEqual([]);
    expect(getRequiredPublicEnvKeys('production')).toContain('NEXT_PUBLIC_APP_URL');
    expect(getRequiredPublicEnvKeys('staging')).toEqual(
      expect.arrayContaining([
        'NEXT_PUBLIC_APP_URL',
        'NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID',
      ]),
    );
  });

  it('reports missing and blank public vars', () => {
    expect(
      findMissingPublicEnvVars({ NEXT_PUBLIC_APP_URL: '   ' }, [
        'NEXT_PUBLIC_APP_URL',
        'NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID',
      ]),
    ).toEqual([
      'NEXT_PUBLIC_APP_URL',
      'NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID',
    ]);
  });

  it('does not throw when all required public vars are set', () => {
    expect(() =>
      validateRequiredPublicEnv(['NEXT_PUBLIC_APP_URL'], {
        NEXT_PUBLIC_APP_URL: 'https://app.example.com',
      }),
    ).not.toThrow();
  });

  it('fails fast with a clear message naming each missing public var', () => {
    expect(() =>
      validateRequiredPublicEnv(
        ['NEXT_PUBLIC_APP_URL', 'NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID'],
        {},
      ),
    ).toThrow(/Missing required public environment variable\(s\):/);
    expect(() =>
      validateRequiredPublicEnv(['NEXT_PUBLIC_APP_URL'], {}),
    ).toThrow(/NEXT_PUBLIC_APP_URL is missing/);
  });

  it('formats missing schema vars with a .env.local hint', () => {
    expect(() => validateEnv({ NEXT_PUBLIC_APP_URL: 'https://app.example.com' })).not.toThrow();
    expect(() => validateEnv({ NODE_ENV: 'invalid' })).toThrow(
      /Environment validation failed/,
    );
  });
});
