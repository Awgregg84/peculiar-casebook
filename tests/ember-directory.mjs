import {chromium,expect} from '@playwright/test';
import fs from 'node:fs/promises';
const base=process.env.REVIEW_URL||'http://127.0.0.1:3000/',out='artifacts/ember/checks/';
await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
const p=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,serviceWorkers:'block'});
const report={checks:[],errors:[]};
p.on('pageerror',e=>report.errors.push(e.message));
const screen=async name=>{
 const width=p.viewportSize().width;
 expect(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
 await p.screenshot({path:out+name+'-'+width+'.png',fullPage:true});
};
try{
 for(const view of [{width:1024,height:768},{width:768,height:1024},{width:390,height:844}]){
  await p.setViewportSize(view);await p.goto(base);
  const cards=p.locator('.case-grid .case-card');
  await expect(cards).toHaveCount(10);
  await expect(p.locator('.case-illustration > svg')).toHaveCount(10);
  await p.evaluate(()=>document.fonts.ready);
  await screen('directory');
  await p.getByRole('button',{name:/Ready to play/}).tap();
  await expect(cards).toHaveCount(2);
  await cards.last().tap();
  await expect(p.getByRole('button',{name:'Play the forest pilot'})).toBeVisible();
  await p.getByRole('button',{name:'Close dialog'}).tap();
  await p.getByRole('button',{name:/All case files/}).tap();
  await p.getByLabel('Search mysteries').fill('extra window');
  await expect(cards).toHaveCount(1);await cards.first().tap();
  await expect(p.locator('.coming-note')).toBeVisible();
  report.checks.push(view.width+'px covers, playable filter, pilot invitation and search for future case');
  await p.goto(base+'plan.html');
  await expect(p.locator('article svg')).toHaveCount(9);
  await screen('guide');
  await p.locator('#file-3 summary').tap();
  await expect(p.locator('#file-3 details p').last()).toBeVisible();
  expect(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
  report.checks.push(view.width+'px nine future cases and expandable parent questions');
 }
 expect(report.errors).toEqual([]);console.log(report)
}catch(e){report.failure=e.stack;console.error(e.stack);process.exitCode=1}
finally{await browser.close();await fs.writeFile(out+'directory.json',JSON.stringify(report,null,2))}
