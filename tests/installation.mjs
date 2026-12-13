// End-to-end family download test. A disposable local code is used only here.
import {chromium, expect, request} from '@playwright/test';
import { createHash, X509Certificate } from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import { access, readFile, mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
const output='artifacts/install';
const temp=await mkdtemp(join(tmpdir(),'casebook-qa-'));
const code=crypto.randomUUID();
const config=join(temp,'.env');
const port=Number(process.env.TEST_PORT||8796);
const origin='https://127.0.0.1:'+port;
const report={checks:[],errors:[]};
const pass=check=>{console.log('PASS '+check);report.checks.push(check)};
await mkdir(output,{recursive:true});
await writeFile(config,'FAMILY_CODE='+code+'\n',{mode:0o600});
// Trust this run's ephemeral loopback certificate in the test browser only.
// A self-signed Wrangler default certificate would prevent service worker installation.
const pem=join(temp,'local.pem'),key=join(temp,'local.key');
execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout',key,'-out',pem,
 '-days','1','-subj','/CN=localhost','-addext','subjectAltName=DNS:localhost,IP:127.0.0.1'],{stdio:'ignore'});
const pub=new X509Certificate(await readFile(pem)).publicKey.export({type:'spki',format:'der'});
const pin=createHash('sha256').update(pub).digest('base64');
const runner=spawn(process.execPath,['node_modules/wrangler/bin/wrangler.js','dev','--local',
 '--ip','127.0.0.1','--port',String(port),'--local-protocol','https','--https-key-path',key,'--https-cert-path',pem,'--inspector-port','0','--env-file',config],
 {stdio:['ignore','pipe','pipe'],env:{...process.env,WRANGLER_SEND_METRICS:'false',WRANGLER_HIDE_BANNER:'true'},detached:true});
let logs='',browser,context,p;
for(const stream of [runner.stdout,runner.stderr])stream.on('data',chunk=>{logs=(logs+chunk.toString()).slice(-5500)});
try{
 const executablePath=process.env.CHROMIUM_PATH||await access('/usr/bin/chromium').then(()=>'/usr/bin/chromium',()=>undefined);
 browser=await chromium.launch({executablePath,args:['--enable-unsafe-swiftshader','--ignore-certificate-errors-spki-list='+pin]});
 context=await browser.newContext({viewport:{width:1024,height:768},hasTouch:true});
 const req=await request.newContext({ignoreHTTPSErrors:true});
 let status=0;
 for(let i=0;i<140;i++){
   if(runner.exitCode!=null)throw Error('Local Worker exited');
   status=await req.get(origin,{timeout:1200}).then(res=>res.status(),()=>0);
   if(status!==0) break;
   await delay(500);
 }
 expect(status).toBe(401);
 for (const entry of ['/index.html','/sw.js','/icon-192.png','/wood.html','/manifest.webmanifest','/ink.html']) expect((await req.get(origin+entry)).status()).toBe(401);
 await req.dispose();
 pass('The live local Worker blocks direct files before sign-in');
 p=await context.newPage();
 p.setDefaultTimeout(30000);
 p.on('pageerror',e=>report.errors.push(e.message));
 const button=name=>p.getByRole('button',{name,exact:true});
 const snap=name=>p.screenshot({path:output+'/'+name+'.png'});
 const fits=async()=>expect(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
 await p.goto(origin+'/');
 await p.locator('#code').waitFor();await fits();await snap('signin');
 await p.getByRole('link',{name:'Install on an iPad'}).tap();
 await p.locator('figure svg').waitFor();await fits();await snap('install');
 await p.setViewportSize({width:390,height:844});await fits();await snap('install-phone');
 await p.setViewportSize({width:768,height:1024});await fits();await snap('install-portrait');
 await p.getByRole('link',{name:'Open the game on this iPad'}).tap();
 pass('The QR guide and sign-in page link to one another and fit three widths');
 await p.locator('#code').fill('not-the-right-code');await p.locator('button[type=submit]').tap();
 await p.getByRole('alert').waitFor();
 await p.locator('#code').fill(code);await p.locator('button[type=submit]').tap();
 await button('Installation and settings').waitFor();
 expect((await context.cookies()).some(c=>c.name==='__Host-casebook'&&c.secure&&c.httpOnly)).toBe(true);
 pass('Wrong code retries and correct code unlocks with a secure cookie');
 await button('Installation and settings').tap();
 const statusEl=p.locator('.offline-status');
 await statusEl.waitFor();
 await expect(statusEl).toHaveAttribute('data-state','ready',{timeout:45000});await fits();await snap('download');
 const assets=await p.evaluate(async()=>{const key=(await caches.keys()).find(k=>k.startsWith('peculiar-casebook-'));const cache=await caches.open(key);return (await cache.keys()).map(r=>new URL(r.url).pathname)});
 for(const file of ['/', '/index.html','/ember.html','/ink.html','/wood.html','/pip.html'])expect(assets).toContain(file);
 pass('Offline readiness confirms '+assets.length+' cached files behind the gate');
 await button('Close dialog').tap();
 await p.setViewportSize({width:1024,height:768});
 await p.locator('.profile').tap();await p.locator('.profile-options button').filter({hasText:'Cora'}).tap();
 await context.setOffline(true);await p.reload();await expect(p.locator('.profile')).toContainText('Cora');
 await p.locator('.ember-wood').tap();await button('Tie a ribbon').tap();await expect(p.locator('.pw')).toHaveAttribute('data-ribbons','1');
 await p.goto(origin+'/wood.html');await expect(p.locator('.pw')).toHaveAttribute('data-ribbons','1');
 pass('An offline reload remembers the chosen detective and saved forest ribbon');
 await p.goto(origin+'/ink.html');await button('Try one').tap();await button('Hatch my drawing').tap();
 await expect(p.locator('.ink-lab')).toHaveAttribute('data-mode','play');
 pass('The drawing workshop hatches a companion offline');
 await p.goto(origin+'/ember.html');await button('Let’s investigate').tap();
 await expect(p.locator('.pcw')).toHaveAttribute('data-renderer','webgl');
 pass('The 3D harbor opens without a network connection');
 expect(report.errors).toEqual([]);
}catch(e){
 report.failure=e.message.replaceAll(code,'[redacted]').slice(0,1000);
 console.error(report.failure,logs.replaceAll(code,'[redacted]').slice(-1300));
 await p?.screenshot({path:output+'/failure.png',timeout:4000}).catch(()=>{});
 process.exitCode=1;
}finally{
 await browser?.close();
 if (runner.exitCode==null)try{process.kill(-runner.pid,'SIGTERM')}catch{}
 await rm(temp,{recursive:true,force:true});await writeFile(output+'/report.json',JSON.stringify(report,null,2));
}
