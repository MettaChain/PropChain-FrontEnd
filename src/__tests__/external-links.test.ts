import fs from 'fs';
import path from 'path';

const SRC_DIR = path.join(__dirname, '..');

function collectFiles(dir: string, exts: string[]): string[] {
  const files: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__tests__' || entry.name === 'node_modules') continue;
      files.push(...collectFiles(full, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      files.push(full);
    }
  }
  return files;
}

describe('external link safety', () => {
  it('every target="_blank" link has rel="noopener noreferrer"', () => {
    const files = collectFiles(SRC_DIR, ['.tsx', '.mdx']);
    const violations: string[] = [];

    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      const anchorPattern = /<a\b[\s\S]*?>/g;
      const anchors = content.match(anchorPattern) ?? [];

      for (const anchor of anchors) {
        if (!/target\s*=\s*["']_blank["']/.test(anchor)) continue;
        const hasNoopener = /noopener/.test(anchor);
        const hasNoreferrer = /noreferrer/.test(anchor);
        if (!hasNoopener || !hasNoreferrer) {
          violations.push(`${path.relative(SRC_DIR, file)}: ${anchor.trim()}`);
        }
      }
    }

    expect(violations).toEqual([]);
  });
});
