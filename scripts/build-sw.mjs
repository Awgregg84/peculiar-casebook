import { readdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, relative, join } from 'node:path';
import { createHash } from 'node:crypto';
const root = resolve(import.meta.dirname, '..');
const dist = join(root, 'dist');
const paths = [];
async function scan(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    // Keep parent comparisons, archived tours and retired art out of the game download.
    if (directory === dist && /^(?:watch[^/]*\.html|(?:tide|changes|review|update)\.html|scene-hut\.png|Field-Guide\.pdf)$/.test(entry.name)) continue;
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await scan(path);
    else if (entry.isFile() && /\.(?:html|js|css|png|svg|jpg|jpeg|webp|woff2?|ttf|otf|webmanifest|md|pdf|txt)$/i.test(entry.name) && entry.name !== 'sw.js') paths.push(path);
  }
}
await scan(dist);
paths.sort();
const files = ['./', ...paths.map(path => './' + relative(dist, path).replaceAll('\\', '/'))];
const hash = createHash('sha256');
for (const path of paths) { hash.update(relative(dist, path)); hash.update(await readFile(path)); }
const template = await readFile(join(root, 'public/sw.js'), 'utf8');
const worker = template.replace('__BUILD_ID__', hash.digest('hex').slice(0, 16)).replace('__PRECACHE_FILES__', JSON.stringify(files));
await writeFile(join(dist, 'sw.js'), worker);
console.log(`Offline cache ready: ${files.length} files, including bundled fonts, art, and all production JS/CSS.`);
