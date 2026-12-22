#!/usr/bin/env node
import { readdirSync, statSync } from "node:fs";
import { extname, join, relative, resolve } from "node:path";

const PUBLIC_DIR = resolve(process.cwd(), "public");
const MAX_FILE_BYTES = 250 * 1024;
const MAX_TOTAL_BYTES = 500 * 1024;
const IMAGE_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".webp", ".avif", ".gif", ".svg", ".ico"]);

function walk(dir) {
  const entries = [];
  for (const name of readdirSync(dir)) {
    const fullPath = join(dir, name);
    const stat = statSync(fullPath);
    if (stat.isDirectory()) {
      entries.push(...walk(fullPath));
    } else {
      entries.push({ path: fullPath, size: stat.size });
    }
  }
  return entries;
}

const files = walk(PUBLIC_DIR).sort((a, b) => b.size - a.size);
const total = files.reduce((sum, file) => sum + file.size, 0);
const failures = files.filter((file) => file.size > MAX_FILE_BYTES);

console.log(`Static asset audit for public/ (${files.length} files, ${(total / 1024).toFixed(1)} KiB)`);
for (const file of files.slice(0, 10)) {
  const kind = IMAGE_EXTENSIONS.has(extname(file.path).toLowerCase()) ? "image" : "other";
  console.log(`  ${(file.size / 1024).toFixed(1).padStart(7)} KiB  ${kind.padEnd(5)}  ${relative(process.cwd(), file.path)}`);
}

if (total > MAX_TOTAL_BYTES) {
  console.error(`\nFAIL: public/ total ${(total / 1024).toFixed(1)} KiB exceeds ${MAX_TOTAL_BYTES / 1024} KiB budget.`);
}
for (const file of failures) {
  console.error(`FAIL: ${relative(process.cwd(), file.path)} is ${(file.size / 1024).toFixed(1)} KiB (max ${MAX_FILE_BYTES / 1024} KiB).`);
}

if (failures.length > 0 || total > MAX_TOTAL_BYTES) {
  process.exit(1);
}

console.log("\nPASS: public/ stays within static asset budgets.");
