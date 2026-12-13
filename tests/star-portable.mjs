import {chromium,expect} from '@playwright/test';

import {writeFile} from 'node:fs/promises';
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});
const result={checks:[],errors:[],requests:[]};
try{
 const p=await b.newPage({viewport:{width:1024,height:768},hasTouch:true});
 p.on('pageerror',err=>result.errors.push(err.message));
 p.on('request',r=>{if(!r.url().startsWith('data:'))result.requests.push(r.url().split('/').at(-1))});
 await p.context().setOffline(true);
 // Supply exactly the downloaded bytes. The managed Chromium profile
 // disallows the file scheme, so fulfill this one page from disk offline.
 const url='http://localhost:6143/Peculiar-Casebook.html';
 await p.route(url,r=>r.fulfill({path:'../Peculiar-Casebook.html',contentType:'text/html; charset=utf-8'}));
 await p.goto(url,{timeout:60000});
 await expect(p.locator('.island-link')).toBeVisible();
 await p.evaluate(()=>Promise.all([document.fonts.ready,document.querySelector('.hero-art').decode()]));
 await p.screenshot({path:'artifacts/star/checks/portable-home.png'});
 result.checks.push('Single local HTML loads artwork and fonts offline.');
 await p.locator('.island-link').tap();
 await expect(p.locator('.pip-map')).toHaveAttribute('data-renderer','webgl',{timeout:18000});
 await p.getByRole('button',{name:'Play against Pip'}).tap();
 await expect(p.locator('.pip-game')).toHaveAttribute('data-mode','seek');
 await p.getByRole('button',{name:'Island menu'}).tap();
 await p.getByRole('button',{name:'Return to casebook'}).tap();
 result.checks.push('Entered the 3D island and started a solo hunt.');
 await p.getByRole('button',{name:'Open the first case'}).tap();
 await p.getByRole('button',{name:'Let’s investigate'}).tap();
 await expect(p.locator('.pcw')).toHaveAttribute('data-renderer','webgl',{timeout:18000});
 await p.touchscreen.tap(420,500);
 await expect(p.locator('.adventure')).toHaveAttribute('data-ticket','true',{timeout:30000});
 result.checks.push('Entered the 3D harbor and chased the paper ticket.');
 expect(result.requests).toEqual(['Peculiar-Casebook.html']);expect(result.errors).toEqual([]);
 result.checks.push('No external requests or browser exceptions.');
 console.log(result);
}catch(e){result.failure=e.stack;console.error(e.stack);process.exitCode=1}
finally{await b.close();await writeFile('artifacts/star/checks/portable.json',JSON.stringify(result,null,2))}
