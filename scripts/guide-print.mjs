import {chromium} from '@playwright/test';
import {readFile} from 'node:fs/promises';
const dir='artifacts/ember/';
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
try{
 const page=await browser.newPage();
 await page.setContent(await readFile(dir+'plan.html','utf8'));
 const serif=(await readFile('public/fonts/libre-baskerville-400-normal.ttf')).toString('base64');
 const sans=(await readFile('public/fonts/dm-sans-400-normal.ttf')).toString('base64');
 const bold=(await readFile('public/fonts/dm-sans-700-normal.ttf')).toString('base64');
 await page.addStyleTag({content:`
 @font-face{font-family:Book;src:url(data:font/ttf;base64,${serif})}
 @font-face{font-family:Notes;src:url(data:font/ttf;base64,${sans})}
 @font-face{font-family:Notes;src:url(data:font/ttf;base64,${bold});font-weight:bold}
 @page{size:letter;margin:0}
 *{print-color-adjust:exact}
 body{font:14px/1.38 Notes}
 .sheet{width:816px;height:1055px;display:grid;grid-template-rows:184px repeat(3,1fr) 49px;break-after:page}
 .sheet:last-child{break-after:auto}
 header{padding:28px 40px 10px}
 header .kicker{color:#fed394;display:flex;justify-content:space-between;letter-spacing:1.8px;font-size:10px}
 header p{margin:0;color:#edfbf5;font-size:15px;max-width:716px}
 h1,h2{font-family:Book;letter-spacing:-.45px}
 h1{font-size:31px;margin:18px 0 12px}
 article{margin:0 40px;padding:14px 0;align-items:center;gap:22px;grid-template-columns:238px 1fr}
 article:nth-child(2){border:0}
 .art{aspect-ratio:1.48}
 h2{font-size:22px;margin:6px 0;line-height:1.19}
 h3{font-size:14px;margin:5px 0}
 .kicker{font-size:10px}
 .chapter-copy p{margin-bottom:7px}
 .chapter-copy details p{font:13.5px/1.34 Notes;margin:4px 0 0}
 details b{color:#17605b}
 footer{display:flex;align-items:center;justify-content:space-between;padding:0 40px;background:#e2e4d7;color:#1a5152;font-weight:bold;font-size:12px}
 summary,.go{display:none}
 `});
 await page.evaluate(()=>{
  const groups=[
   ['A trail a child can test','Start with the airship, the forest and the house. Give each child a turn alone. When they reach another red bench, ask them to show you where their ribbon went. Let the picture do the explaining.','Try the forest first. Then switch roles so each child gets to drive the mail cart.'],
   ['Give each mystery a new toy','Start each story with one thing to try. Let the children discover a rule by listening, printing or moving a gear. Then let them change the rule together and see what happens.','Pair each sound with a picture. Leave room for a funny discovery off the main path.'],
   ['Bring the town back together','Plant the yellow coat in the early cases. By the finale the children should be able to spot a familiar face, test a memory and use an old discovery to make a new delivery.','Keep the story in short sittings. Save after each discovery so either child can return.']
  ];
  const cards=[...document.querySelectorAll('article')];document.body.replaceChildren();
  for(let n=0;n<groups.length;n++){
   const [title,prompt,end]=groups[n],sheet=document.createElement('div');
   sheet.className='sheet';
   sheet.innerHTML='<header><div class="kicker"><span>THE PECULIAR CASEBOOK &nbsp; / &nbsp; PARENT’S FIELD GUIDE</span><span>FILES 0'+(2+n*3)+' – '+String(4+n*3).padStart(2,'0')+'</span></div><h1>'+title+'</h1><p>'+prompt+'</p></header>';
   for(const entry of cards.slice(n*3,n*3+3)){
    entry.querySelector('details').open=true;
    const label=entry.querySelector('.kicker');
    label.textContent=label.textContent.split('·')[0]+' · '+(entry.id==='file-2'?'PLAYABLE PILOT':'STORY DESIGN');
    sheet.append(entry);
   }
   sheet.insertAdjacentHTML('beforeend','<footer><span>'+end+'</span><span>0'+(n+1)+' / 03</span></footer>');
   document.body.append(sheet);
  }
 });
 await page.evaluate(()=>document.fonts.ready);
 console.log(await page.locator('.sheet').evaluateAll(s=>s.map(e=>[e.scrollHeight,e.clientHeight])));
 await page.pdf({path:dir+'Field-Guide.pdf',printBackground:true,preferCSSPageSize:true,tagged:true});
}finally{await browser.close()}
