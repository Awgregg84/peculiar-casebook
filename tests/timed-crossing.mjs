import {chromium,expect} from '@playwright/test';
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1024,height:768}});
await page.goto('http://localhost:3000');
await page.evaluate(()=>localStorage.setItem('peculiar-case-1-Declan',JSON.stringify({found:['ticket','witness','chart','radio'],radio:true,crossed:false,lit:false,complete:false,location:'dock'})));
await page.getByRole('button',{name:'Open the first case',exact:true}).click();
await page.getByRole('button',{name:/Cross the lake/}).click();
await expect(page.getByRole('checkbox',{name:'Untimed crossing'})).not.toBeChecked();
await page.locator('.pcg-crossing-status.wait').waitFor();
await page.getByRole('button',{name:'△ Triangle buoy',exact:true}).click();
await expect(page.locator('.pcg-feedback')).toContainText('waits safely');
await expect(page.getByRole('button',{name:'△ Triangle buoy',exact:true})).not.toBeDisabled();
for(const name of ['△ Triangle buoy','○ Round buoy','☀ Lighthouse']){
 await page.locator('.pcg-crossing-status.clear').waitFor();
 const b=page.getByRole('button',{name,exact:true});await expect(b).toBeEnabled();await b.click();
 if(name!=='☀ Lighthouse')await expect(b).toBeDisabled();
}
await expect(page.getByRole('button',{name:'Operate the lighthouse beam'})).toBeVisible();
console.log('Timed crossing: unsafe departure waits safely; three safe departures arrive at lighthouse.');
await browser.close();
