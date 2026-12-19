const MAX_REDIRECT_LENGTH = 2048;
const REDIRECT_PROBE_ORIGIN = "https://propchain.invalid";

/**
 * Returns a safe, same-origin path for post-login or callback navigation.
 *
 * Only single-slash relative paths are accepted. Protocol-relative URLs
 * (`//evil.com`), absolute URLs, backslash variants and control characters
 * fall back to the provided default path.
 */
export function sanitizeInternalRedirect(
  value: string | null | undefined,
  fallback = "/",
): string {
  if (typeof value !== "string") return fallback;

  const candidate = value.trim();
  if (
    !candidate ||
    candidate.length > MAX_REDIRECT_LENGTH ||
    !candidate.startsWith("/") ||
    candidate.startsWith("//") ||
    /[\u0000-\u001F\u007F\\]/.test(candidate)
  ) {
    return fallback;
  }

  let decoded: string;
  try {
    decoded = decodeURIComponent(candidate);
  } catch {
    return fallback;
  }
  if (/[\u0000-\u001F\u007F\\]/.test(decoded) || decoded.startsWith("//")) {
    return fallback;
  }

  try {
    const parsed = new URL(candidate, REDIRECT_PROBE_ORIGIN);
    if (parsed.origin !== REDIRECT_PROBE_ORIGIN) return fallback;
    if (!parsed.pathname.startsWith("/") || parsed.pathname.startsWith("//")) {
      return fallback;
    }

    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

/**
 * Reads a callback/return target from query parameters and validates it.
 */
export function getSafeCallbackUrl(
  searchParams: Pick<URLSearchParams, "get"> | null | undefined,
  fallback = "/",
): string {
  return sanitizeInternalRedirect(searchParams?.get("callbackUrl"), fallback);
}

/**
 * Builds the login URL that remembers a safe internal return path.
 */
export function buildLoginUrl(callbackUrl: string | null | undefined): string {
  const safePath = sanitizeInternalRedirect(callbackUrl, "/");
  return `/?callbackUrl=${encodeURIComponent(safePath)}`;
}

/**
 * Resolves the post-login target from a query string. Returns null when there
 * is no safe target or when the target is the page already being viewed.
 */
export function resolvePostLoginRedirectTarget(
  search: string,
  currentPath: string,
): string | null {
  const target = getSafeCallbackUrl(new URLSearchParams(search));
  if (target === "/" || target === currentPath) return null;
  return target;
}
