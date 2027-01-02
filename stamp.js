// Runs before every check. Gives the app a version made from its contents, and
// writes it into index.html and sw.js, so any change at all reaches the phone.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const here = new URL('./', import.meta.url);
const read = (file) => readFileSync(new URL(file, here));
const files = readdirSync(here).filter((file) => /\.(html|css|js|png|webmanifest|woff2)$/.test(file) && !['sw.js', 'stamp.js'].includes(file)).sort();

const unstamped = (file) => read(file).toString()
  .replace(/\?v=\w*/g, '?v=')
  .replace(/(<script type="importmap">).*(<\/script>)/, '$1{}$2')
  .replace(/^const (VERSION|FILES) = .*$/gm, 'const $1 = 0;');

const stamped = ['index.html', 'sw.js'];
const hash = createHash('sha256');
for (const file of [...files, 'sw.js']) hash.update(file).update(stamped.includes(file) ? unstamped(file) : read(file));
const version = hash.digest('hex').slice(0, 10);

// The import map gives every module its version too.
const imports = Object.fromEntries(files.filter((file) => file.endsWith('.js')).map((file) => [`./${file}`, `./${file}?v=${version}`]));
writeFileSync(new URL('index.html', here), unstamped('index.html')
  .replaceAll('?v=', `?v=${version}`)
  .replace('importmap">{}', () => `importmap">${JSON.stringify({ imports })}`));
writeFileSync(new URL('sw.js', here), unstamped('sw.js')
  .replace('const VERSION = 0;', `const VERSION = '${version}';`)
  .replace('const FILES = 0;', `const FILES = ${JSON.stringify(files)};`));
