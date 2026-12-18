# External Link Policy

All links that open in a new tab (`target="_blank"`) must also set
`rel="noopener noreferrer"`.

## Why

- `noopener` prevents the new page from accessing `window.opener`, which stops
  reverse tabnabbing attacks.
- `noreferrer` prevents leaking the current URL in the `Referer` header.
- Modern browsers imply `noopener` for `_blank`, but older browsers and
  embedded webviews do not. Set it explicitly.

## Rule

```tsx
// Correct
<a href="https://example.com" target="_blank" rel="noopener noreferrer">
  Learn more
</a>

// Incorrect: missing rel
<a href="https://example.com" target="_blank">Learn more</a>

// Incorrect: missing noopener
<a href="https://example.com" target="_blank" rel="noreferrer">Learn more</a>
```

Internal links must use `next/link` and must not use `target="_blank"` unless
they also include the safe `rel` value.

## Verification

Run the guard test:

```bash
npx jest src/__tests__/external-links.test.ts
```

The test scans all `.tsx` and `.mdx` files under `src/` for `target="_blank"`
and fails if any anchor tag lacks both `noopener` and `noreferrer`.
