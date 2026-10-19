// bookmarklet/spider.js  ->  bookmarklet.txt (javascript: URL) + index.html (install page)
//   node tools/build-bookmarklet.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { minify } from 'terser';

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'bookmarklet');
const source = readFileSync(join(dir, 'spider.js'), 'utf8');

const { code, error } = await minify(source, { compress: { passes: 2 }, mangle: true, format: { comments: false, ascii_only: true } });
if (error) throw error;

// encodeURIComponent is safe but bloated: keep a few characters that are harmless inside a URL/HTML attribute
const keep = { '%20': ' ', '%2C': ',', '%3B': ';', '%3D': '=', '%2F': '/', '%3A': ':', '%3F': '?' };
const url = 'javascript:' + encodeURIComponent(code).replace(/%(20|2C|3B|3D|2F|3A|3F)/g, (m) => keep[m]);
writeFileSync(join(dir, 'bookmarklet.txt'), url);

const page = readFileSync(join(dir, 'page.tpl.html'), 'utf8').replace('{{BOOKMARKLET}}', url);
writeFileSync(join(dir, 'index.html'), page);

console.log(`spider.js ${source.length} B -> minified ${code.length} B, bookmarklet URL ${url.length} B`);
