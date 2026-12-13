import { readdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, relative, join } from 'node:path';
import { createHash } from 'node:crypto';
const root = resolve(import.meta.dirname, '..');
const dist = join(root, process.argv.includes('--pages')?'pages':'dist');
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
const html = await readFile(join(dist, 'index.html'));
const entry = html.toString().match(/<script[^>]*src="([^"]+\.js)"/)?.[1];
if (!entry || !files.includes(entry)) throw new Error('Cannot verify the game entry point');
const shell = ['./'];
for (const path of paths) {
  const contents = await readFile(path);
  hash.update(relative(dist, path));
  hash.update(contents);
  if (path.endsWith('.html') && contents.equals(html)) shell.push('./' + relative(dist, path).replaceAll('\\', '/'));
}
const template = await readFile(join(root, 'public/sw.js'), 'utf8');
const worker = template.replace('__BUILD_ID__', hash.update(template).digest('hex').slice(0, 16))
  .replace('__PRECACHE_FILES__', JSON.stringify(files))
  .replace('__SHELL_ROUTES__', JSON.stringify(shell))
  .replace('__ENTRY_SCRIPT__', JSON.stringify(entry));
await writeFile(join(dist, 'sw.js'), worker);
console.log(`Offline cache ready: ${files.length} files, including bundled fonts, art, and all production JS/CSS.`);
