/**
 * Safe rendering helpers for property descriptions and documents.
 *
 * Rules (see docs/rich-content-security.md):
 * - Render user content as React text children so React escapes it.
 * - Escape any string that must be placed in an HTML context.
 * - Only allow http(s) or same-origin relative URLs for documents and links.
 */

const HTML_ESCAPE_MAP: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/** Escapes text for safe use inside an HTML string. */
export function escapeHtml(input: string): string {
  return input.replace(/[&<>"']/g, (char) => HTML_ESCAPE_MAP[char]);
}

/** Removes HTML tags and returns plain text for display. */
export function stripHtmlToText(input: string): string {
  return input.replace(/<[^>]*>/g, "").trim();
}

export interface SafeUrlOptions {
  allowRelative?: boolean;
}

/**
 * Returns true when a URL is safe to place in an href/src attribute.
 * Allows http(s) URLs and same-origin relative paths by default.
 */
export function isSafeUrl(url: string, options: SafeUrlOptions = {}): boolean {
  const { allowRelative = true } = options;
  const trimmed = url.trim();
  if (trimmed === "") return false;

  // Protocol-relative URLs ("//evil.example") are not same-origin.
  if (trimmed.startsWith("//")) return false;

  if (trimmed.startsWith("/")) {
    return allowRelative;
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/** Returns true when a document URL is safe to download or preview. */
export function isSafeDocumentUrl(url: string): boolean {
  return isSafeUrl(url, { allowRelative: true });
}

/**
 * Returns the URL when it is safe, or null so callers can hide the link.
 */
export function getSafeDocumentUrl(url: string): string | null {
  return isSafeDocumentUrl(url) ? url.trim() : null;
}
