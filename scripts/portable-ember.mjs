// Build a desktop, file:// friendly demo. Never register a service worker here.
import {build} from 'vite';
import {readFile,writeFile} from 'node:fs/promises';
const result=await build({
  base:'./',publicDir:'public',
  plugins:[{name:'standalone',enforce:'pre',transform(code,id){
    if(id.endsWith('/src/main.jsx'))return code.split("if ('serviceWorker' in navigator")[0];
  }}],
  build:{write:false,cssCodeSplit:false,rollupOptions:{output:{inlineDynamicImports:true}},reportCompressedSize:false}
});
const output=result.output;
let code=output.find(v=>v.type==='chunk').code;
let style=output.find(v=>v.fileName.endsWith('.css')).source;
const data=async (name,type)=>'data:'+type+';base64,'+(await readFile('public/'+name)).toString('base64');
for(const name of ['art-direction.png','town-art.png','scene-dock.png','scene-lighthouse.png']){
 const url=await data(name,'image/png');code=code.replaceAll('./'+name,url);style=style.replaceAll('../'+name,url);
}
for(const [url,file] of [...style.matchAll(/url\(\.\.\/(fonts\/[^)]+)\)/g)])style=style.replaceAll(url,'url('+await data(file,'font/ttf')+')');
if(style.includes('url(..')||code.includes('serviceWorker.register')||/\bimport\(/.test(code))throw Error('Standalone build lost a resource');
const credits=(await Promise.all(['THIRD_PARTY_NOTICES.txt','fonts/DM-Sans-OFL.txt','fonts/Libre-Baskerville-OFL.txt'].map(name=>readFile('public/'+name,'utf8')))).join('\n');
const page=(await readFile('index.html','utf8')).replace(/<link [^>]*>/g,'')
.replace('</head>',()=>'<link rel="icon" href="data:,"><style>'+style+'</style></head>')
.replace(/<script .*?<\/script>/,()=>'<script type="module">'+code.replaceAll('</script','<\\/script')+'</script><template id="licenses">'+credits.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</template>');
const name='../Peculiar-Casebook-0.6.0.html';
await writeFile(name,page);
console.log(name,page.length);
