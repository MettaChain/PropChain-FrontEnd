import {
  ApiError,
  apiErrorFromResponse,
  getApiUserMessage,
  normalizeApiError,
} from '../apiErrors';

describe('global API error handling (#1612)', () => {
  it('maps HTTP 401 to a session message', () => {
    const err = apiErrorFromResponse(401, 'Unauthorized');
    expect(err).toBeInstanceOf(ApiError);
    expect(err.code).toBe('UNAUTHORIZED');
    expect(err.userMessage).toMatch(/session/i);
  });

  it('prefers server-provided message body when present', () => {
    const err = apiErrorFromResponse(400, 'Bad Request', {
      message: 'Price must be positive',
    });
    expect(err.code).toBe('VALIDATION');
    expect(err.userMessage).toBe('Price must be positive');
  });

  it('normalizes network TypeErrors', () => {
    const err = normalizeApiError(new TypeError('Failed to fetch'));
    expect(err.code).toBe('NETWORK');
    expect(err.userMessage).toMatch(/connection/i);
  });

  it('passes through existing ApiError instances', () => {
    const original = new ApiError('x', { code: 'NOT_FOUND', userMessage: 'Missing' });
    expect(normalizeApiError(original)).toBe(original);
  });

  it('getApiUserMessage returns the safe string', () => {
    expect(getApiUserMessage(new TypeError('Failed to fetch'))).toMatch(/connection/i);
  });
});
