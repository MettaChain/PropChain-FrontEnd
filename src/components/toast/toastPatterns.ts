import { toast } from "sonner";

/**
 * Shared toast feedback patterns for user actions.
 *
 * Use these helpers instead of calling `toast.*` directly so success and error
 * feedback have the same duration, wording and accessibility behavior across
 * the app.
 */

export const TOAST_DURATIONS = {
  success: 3000,
  error: 5000,
  warning: 4000,
  info: 3000,
} as const;

export interface ToastPatternOptions {
  description?: string;
  id?: string | number;
  duration?: number;
}

function cleanMessage(message: string, fallback: string): string {
  const trimmed = message.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

function friendlyError(error: unknown, fallback: string): string {
  if (typeof error === "string" && error.trim().length > 0) {
    return error.trim();
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message.trim();
  }
  return fallback;
}

export function showSuccessToast(
  message: string,
  options: ToastPatternOptions = {},
): string | number {
  return toast.success(cleanMessage(message, "Action completed."), {
    duration: TOAST_DURATIONS.success,
    ...options,
  });
}

export function showErrorToastPattern(
  message: string,
  options: ToastPatternOptions = {},
): string | number {
  return toast.error(cleanMessage(message, "Something went wrong. Please try again."), {
    duration: TOAST_DURATIONS.error,
    ...options,
  });
}

export function showWarningToast(
  message: string,
  options: ToastPatternOptions = {},
): string | number {
  return toast.warning(cleanMessage(message, "Please check your input."), {
    duration: TOAST_DURATIONS.warning,
    ...options,
  });
}

export function showInfoToast(
  message: string,
  options: ToastPatternOptions = {},
): string | number {
  return toast.info(cleanMessage(message, "For your information."), {
    duration: TOAST_DURATIONS.info,
    ...options,
  });
}

export interface ActionFeedbackMessages<T> {
  success: string | ((result: T) => string);
  error?: string | ((error: unknown) => string);
}

/**
 * Runs an async action and reports one consistent success or error toast.
 * Returns the action result, or undefined when the action throws.
 */
export async function runWithToastFeedback<T>(
  action: () => Promise<T>,
  messages: ActionFeedbackMessages<T>,
): Promise<T | undefined> {
  try {
    const result = await action();
    const successMessage =
      typeof messages.success === "function"
        ? messages.success(result)
        : messages.success;
    showSuccessToast(successMessage);
    return result;
  } catch (error) {
    const fallback = "Something went wrong. Please try again.";
    const errorMessage =
      typeof messages.error === "function"
        ? messages.error(error)
        : messages.error ?? fallback;
    showErrorToastPattern(friendlyError(error, errorMessage));
    return undefined;
  }
}
