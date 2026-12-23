#!/usr/bin/env node
/**
 * Emoji detector for benzene-donjara.
 * Fails (exit code 1) if any Unicode emoji / pictograph / variation selector / ZWJ
 * is found in app source files (index.html, js/, css/).
 *
 * Usage:
 *   node scripts/check-no-emoji.mjs
 *   node scripts/check-no-emoji.mjs index.html js/ui-modals.js
 */
import fs from 'node:fs';
import path from 'node:path';

const TARGET_EXTS = new Set(['.html', '.js', '.mjs', '.css']);
const IGNORE_DIRS = new Set(['.git', 'vendor', 'node_modules', '.vscode', '.claude']);
const EMOJI_RE = /[\p{Extended_Pictographic}\uFE0F\u200D]/gu;

function collectFiles(entry, out) {
  if (!fs.existsSync(entry)) return;
  const stat = fs.statSync(entry);
  if (stat.isFile()) {
    if (TARGET_EXTS.has(path.extname(entry))) out.push(entry);
    return;
  }
  for (const d of fs.readdirSync(entry, { withFileTypes: true })) {
    if (IGNORE_DIRS.has(d.name)) continue;
    const full = path.join(entry, d.name);
    if (d.isDirectory()) collectFiles(full, out);
    else if (TARGET_EXTS.has(path.extname(d.name))) out.push(full);
  }
}

const args = process.argv.slice(2);
const roots = args.length > 0 ? args : ['index.html', 'js', 'css'];
const files = [];
roots.forEach(r => collectFiles(r, files));

let violations = 0;
for (const file of files) {
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  lines.forEach((line, idx) => {
    const matches = line.match(EMOJI_RE);
    if (!matches) return;
    violations += matches.length;
    const uniq = [...new Set(matches)].map(ch => {
      const cp = 'U+' + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0');
      return `${ch}(${cp})`;
    }).join(', ');
    console.error(`${file}:${idx + 1}  forbidden emoji/pictograph: ${uniq}`);
    console.error(`  ${line.trim()}`);
  });
}

if (violations > 0) {
  console.error(`\nFAILED: Found ${violations} emoji/pictograph occurrence(s). Use unified Lucide SVG icons or plain text instead.`);
  process.exit(1);
} else {
  console.log(`OK: Checked ${files.length} file(s). No emojis found.`);
}
