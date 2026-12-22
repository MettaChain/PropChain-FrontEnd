import {
  escapeHtml,
  stripHtmlToText,
  isSafeUrl,
  isSafeDocumentUrl,
  getSafeDocumentUrl,
} from '../richContent';

describe('rich content safety helpers', () => {
  it('escapes HTML special characters', () => {
    expect(escapeHtml('<img src=x onerror="alert(1)">')).toBe(
      '&lt;img src=x onerror=&quot;alert(1)&quot;&gt;',
    );
  });

  it('strips HTML tags to plain text', () => {
    expect(stripHtmlToText('<b>Hello</b> <script>alert(1)</script>world')).toBe(
      'Hello alert(1)world',
    );
  });

  it('accepts http(s) and same-origin relative URLs', () => {
    expect(isSafeUrl('https://example.com/doc.pdf')).toBe(true);
    expect(isSafeUrl('http://example.com/doc.pdf')).toBe(true);
    expect(isSafeUrl('/docs/title.pdf')).toBe(true);
  });

  it('rejects dangerous and protocol-relative URLs', () => {
    expect(isSafeUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
    expect(isSafeUrl('vbscript:msgbox(1)')).toBe(false);
    expect(isSafeUrl('//evil.example/doc.pdf')).toBe(false);
    expect(isSafeUrl('')).toBe(false);
  });

  it('returns a safe document URL or null', () => {
    expect(isSafeDocumentUrl('/docs/a.pdf')).toBe(true);
    expect(getSafeDocumentUrl('  https://example.com/a.pdf  ')).toBe(
      'https://example.com/a.pdf',
    );
    expect(getSafeDocumentUrl('javascript:alert(1)')).toBeNull();
  });
});
