// Runs before every check. Lists the app's files in sw.js with a version made
// from their contents, so any change at all reaches the phone as an update.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const here = new URL('./', import.meta.url);
const read = (file) => readFileSync(new URL(file, here));
const files = readdirSync(here).filter((file) => /\.(html|css|js|png|webmanifest)$/.test(file) && !['sw.js', 'stamp.js'].includes(file)).sort();

const hash = createHash('sha256');
for (const file of files) hash.update(file).update(read(file));
hash.update(read('sw.js').toString().replace(/^const (VERSION|FILES) = .*$/gm, ''));

writeFileSync(new URL('sw.js', here), read('sw.js').toString()
  .replace(/^const VERSION = .*$/m, `const VERSION = '${hash.digest('hex').slice(0, 10)}';`)
  .replace(/^const FILES = .*$/m, `const FILES = ${JSON.stringify(files)};`));
