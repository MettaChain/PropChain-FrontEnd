# Safe Rendering Rules for Property Descriptions and Documents

Property descriptions, developer profiles, transaction text and document metadata
can come from user input or external APIs. Treat all of it as untrusted.

## Rules

1. **Render as React text by default.**
   Place values in JSX children (`<p>{property.description}</p>`). React escapes
   `<`, `>`, `&`, `"` and `'` automatically.
2. **Do not use `dangerouslySetInnerHTML` for user content.**
   If HTML rendering is truly required, pass the value through DOMPurify with a
   strict allowlist first (see `src/components/ui/chart.tsx`). Never pass raw
   strings to `dangerouslySetInnerHTML`.
3. **Use plain text for rich fields.**
   If a field may contain HTML markup, strip tags with `stripHtmlToText()` from
   `src/utils/security/richContent.ts` before rendering.
4. **Escape in non-React HTML contexts.**
   Use `escapeHtml()` from `src/utils/security/richContent.ts` if a string must be
   inserted into an HTML string (for example, generated markup or email HTML).
5. **Validate document and link URLs.**
   Use `getSafeDocumentUrl()` or `isSafeUrl()` before putting a URL in `href`,
   `src` or `download`. Only `http:` and `https:` URLs and same-origin relative
   paths are allowed. `javascript:`, `data:`, `vbscript:` and protocol-relative
   URLs are rejected.
6. **Keep document names as text.**
   Render file names and verification badges as text nodes. Do not build HTML
   from document metadata.

## Manual verification

- Add a property description such as `<img src=x onerror=alert(1)>` and confirm
  it appears as text, not as an image or alert.
- Add a document with `url: "javascript:alert(1)"` and confirm the download link
  is not rendered.
- Run `npx jest src/utils/security/__tests__/richContent.test.ts` and
  `npx jest src/components/property/__tests__/DocumentSection.test.tsx`.

## Automated checks

`src/utils/security/__tests__/richContent.test.ts` covers HTML escaping, tag
stripping and URL scheme validation.
