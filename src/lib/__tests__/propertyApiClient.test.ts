const fetchMock = jest.fn();

jest.mock('@/types/api', () => {
  const actual = jest.requireActual('@/types/api');
  return actual;
});

describe('fetchPropertiesFromApi', () => {
  const originalApiUrl = process.env.NEXT_PUBLIC_PROPERTY_API_URL;

  beforeEach(() => {
    jest.resetModules();
    fetchMock.mockReset();
    global.fetch = fetchMock;
    process.env.NEXT_PUBLIC_PROPERTY_API_URL = 'https://properties.example.test';
  });

  afterAll(() => {
    if (originalApiUrl === undefined) {
      delete process.env.NEXT_PUBLIC_PROPERTY_API_URL;
    } else {
      process.env.NEXT_PUBLIC_PROPERTY_API_URL = originalApiUrl;
    }
  });

  it('rejects malformed property payloads instead of trusting a type cast', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => [{ id: 42, name: 'Missing required fields' }],
    });

    const { fetchPropertiesFromApi } = await import('../propertyApiClient');
    await expect(fetchPropertiesFromApi()).rejects.toThrow();
  });

  it('returns a validated property array', async () => {
    const { MOCK_PROPERTIES } = await import('../mockData');
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => [MOCK_PROPERTIES[0]],
    });

    const { fetchPropertiesFromApi } = await import('../propertyApiClient');
    await expect(fetchPropertiesFromApi()).resolves.toEqual([MOCK_PROPERTIES[0]]);
  });
});
