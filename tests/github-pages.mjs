// Exercise a Pages project site with a sibling game on the same origin.
// No real browser profile, GitHub connection or public server is needed.
import { chromium, expect } from '@playwright/test';
import { createServer } from 'node:http';
import { access, mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { once } from 'node:events';

const root = resolve('pages');
const mount = '/peculiar-casebook/';
const output = 'artifacts/pages';
const report = {checks: [], errors: []};
const pass = name => { report.checks.push(name); console.log('PASS',name); };
const mime = {
  '.html':'text/html; charset=utf-8', '.js':'text/javascript', '.css':'text/css',
  '.webmanifest':'application/manifest+json', '.json':'application/json',
  '.svg':'image/svg+xml', '.png':'image/png', '.ttf':'font/ttf', '.woff2':'font/woff2'
};
await access(resolve(root,'install/index.html'));
await mkdir(output,{recursive:true});

const server = createServer(async (req,res) => {
  const {pathname,search} = new URL(req.url,'http://localhost');
  if (!pathname.startsWith(mount) && pathname !== mount.slice(0,-1)) {
    report.errors.push('Request outside project path: '+pathname);
    return res.writeHead(404).end();
  }
  try {
    let file = resolve(root,decodeURIComponent(pathname.slice(mount.length)));
    if (file !== root && !file.startsWith(root+sep)) return res.writeHead(403).end();
    if ((await stat(file)).isDirectory()) {
      if (!pathname.endsWith('/')) return res.writeHead(301,{Location:pathname+'/'+search}).end();
      file = resolve(file,'index.html');
    }
    const data = await readFile(file);
    res.writeHead(200,{'Content-Type':mime[extname(file)] || 'text/plain'}).end(data);
  } catch {
    report.errors.push('Missing file: '+pathname);
    res.writeHead(404).end();
  }
});
server.listen(0,'127.0.0.1');
await once(server,'listening');
const origin = 'http://127.0.0.1:'+server.address().port;
const base = origin+mount;
let browser, page;
try {
  const executablePath = process.env.CHROMIUM_PATH || await access('/usr/bin/chromium').then(()=>'/usr/bin/chromium',()=>undefined);
  browser = await chromium.launch({executablePath,args:['--enable-unsafe-swiftshader']});
  const context = await browser.newContext({viewport:{width:1024,height:768},hasTouch:true});
  context.on('request', request => {
    const url = request.url();
    if (/^https?:/.test(url) && !url.startsWith(base) && url !== base.slice(0,-1))
      report.errors.push('Off-project URL: '+url);
  });
  page = await context.newPage();
  page.on('pageerror',e=>report.errors.push(e.message));
  const button = name => page.getByRole('button',{name,exact:true});
  const snap = name => page.screenshot({path:output+'/'+name+'.png'});
  const fits = async () => expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
  const redirect = await context.request.get(base.slice(0,-1),{maxRedirects:0});
  expect(redirect.status()).toBe(301);
  expect(redirect.headers().location).toBe(mount);
  await page.goto(base+'install');
  await expect(page).toHaveURL(base+'install/');
  await page.locator('svg, img, canvas').first().waitFor();
  await fits(); await snap('guide');
  await page.setViewportSize({width:390,height:844});
  await fits(); await snap('guide-phone');
  await page.setViewportSize({width:1024,height:768});
  await page.evaluate(async () => {
    const other = await caches.open('declan-craft-test');
    await other.put('/declan-craft/',new Response('sibling'));
  });
  const links = await page.getByRole('link').evaluateAll(nodes => nodes.map(a=>a.href));
  const launch = links.findIndex(url => [base,base+'index.html'].includes(url));
  expect(launch,'The guide must open the game at the project root').toBeGreaterThanOrEqual(0);
  await page.getByRole('link').nth(launch).tap();
  await expect(button('Installation and settings')).toBeVisible({timeout:15000});
  expect(await page.locator('input[type=password]').count()).toBe(0);
  await fits(); await snap('home');
  pass('Folder redirects and the installation guide open the public game under '+mount);

  const manifest = await page.locator('link[rel=manifest]').evaluate(e=>e.href);
  expect(manifest).toBe(base+'manifest.webmanifest');
  const app = await (await context.request.get(manifest)).json();
  for (const field of ['start_url','scope']) expect(new URL(app[field],manifest).href).toBe(base);
  expect(app.display).toBe('standalone');
  await button('Installation and settings').tap();
  await expect(page.locator('.offline-status')).toHaveAttribute('data-state','ready',{timeout:45000});
  await snap('download');
  const cache = await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    const keys = (await caches.keys()).filter(k=>k!=='declan-craft-test');
    const files = (await Promise.all(keys.map(async k=>(await caches.open(k)).keys()))).flat();
    return { scope: registration.scope, script: navigator.serviceWorker.controller.scriptURL,
      files:files.map(r=>r.url), sibling:await (await caches.match('/declan-craft/'))?.text() };
  });
  expect(cache.scope).toBe(base);
  expect(cache.script).toBe(base+'sw.js');
  expect(cache.sibling).toBe('sibling');
  expect(cache.files.every(url=>url.startsWith(base))).toBe(true);
  for (const path of ['', 'index.html','ember.html','wood.html','ink.html','pip.html','manifest.webmanifest']) {
    expect(cache.files).toContain(base+path);
  }
  for (const icon of app.icons) expect(cache.files).toContain(new URL(icon.src,manifest).href);
  pass('Manifest, icons, worker and '+cache.files.length+' cached files stay within the project. The sibling cache survives activation.');
  await button('Close dialog').tap();
  await page.locator('.profile').tap();
  const other = page.locator('.profile-options button:not(.chosen)').first();
  const detective = await other.locator('strong').innerText();
  await other.tap();
  await expect(page.locator('.profile')).toContainText(detective);
  await context.setOffline(true);
  const home = await page.reload();
  expect(home.fromServiceWorker()).toBe(true);
  await expect(page.locator('.profile')).toContainText(detective);
  pass('The selected detective persists through an offline reload');
  await page.locator('.ember-wood').tap();
  await button('Tie a ribbon').tap();
  await expect(page.locator('.pw')).toHaveAttribute('data-ribbons','1');
  await page.goto(base+'wood.html');
  await expect(page.locator('.pw')).toHaveAttribute('data-ribbons','1');
  pass('The offline forest pilot remembers its ribbon on direct entry');
  await page.goto(base+'ink.html');
  await button('Try one').tap();
  await button('Hatch my drawing').tap();
  await expect(page.locator('.ink-lab')).toHaveAttribute('data-mode','play');
  pass('An offline visitor can hatch a companion in the workshop');
  expect(report.errors).toEqual([]);
  pass('No browser exceptions, missing files or requests outside the project path');
} catch (error) {
  report.failure = error.stack;
  console.error(error.message.slice(0,1000));
  await page?.screenshot({path:output+'/failure.png',timeout:4000}).catch(()=>{});
  process.exitCode=1;
} finally {
  await browser?.close();
  server.close();
  server.closeAllConnections();
  await writeFile(output+'/report.json',JSON.stringify(report,null,2));
}
