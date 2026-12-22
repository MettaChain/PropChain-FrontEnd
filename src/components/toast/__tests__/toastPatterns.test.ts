import {
  TOAST_DURATIONS,
  showSuccessToast,
  showErrorToastPattern,
  showWarningToast,
  showInfoToast,
  runWithToastFeedback,
} from '../toastPatterns';

jest.mock('sonner', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
    warning: jest.fn(),
    info: jest.fn(),
  },
}));

import { toast } from 'sonner';

describe('toast patterns', () => {
  beforeEach(() => jest.clearAllMocks());

  it('uses consistent success duration and trims messages', () => {
    showSuccessToast('  Saved  ');
    expect(toast.success).toHaveBeenCalledWith('Saved', {
      duration: TOAST_DURATIONS.success,
    });
  });

  it('uses fallback text for blank messages', () => {
    showErrorToastPattern('   ');
    expect(toast.error).toHaveBeenCalledWith(
      'Something went wrong. Please try again.',
      { duration: TOAST_DURATIONS.error },
    );
  });

  it('supports warning and info helpers', () => {
    showWarningToast('Low balance');
    showInfoToast('Network changed');
    expect(toast.warning).toHaveBeenCalledWith('Low balance', {
      duration: TOAST_DURATIONS.warning,
    });
    expect(toast.info).toHaveBeenCalledWith('Network changed', {
      duration: TOAST_DURATIONS.info,
    });
  });

  it('runs an async action and shows a success toast', async () => {
    const result = await runWithToastFeedback(async () => 42, {
      success: (value) => `Saved ${value}`,
    });

    expect(result).toBe(42);
    expect(toast.success).toHaveBeenCalledWith('Saved 42', {
      duration: TOAST_DURATIONS.success,
    });
  });

  it('shows an error toast and returns undefined when the action fails', async () => {
    const result = await runWithToastFeedback(
      async () => {
        throw new Error('Network down');
      },
      {
        success: 'Saved',
        error: 'Could not save',
      },
    );

    expect(result).toBeUndefined();
    expect(toast.error).toHaveBeenCalledWith('Network down', {
      duration: TOAST_DURATIONS.error,
    });
  });
});
