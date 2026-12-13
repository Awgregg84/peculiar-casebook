// Generate the QR matrix locally. Only the site's home address is encoded.
import QR from 'qrcode/lib/core/qrcode.js';

export function installGuide(origin, {pages=false}={}) {
  const home = new URL(pages ? './' : '/',origin).href;
  const matrix = QR.create(home,{ errorCorrectionLevel: 'M' }).modules;
  const edge = matrix.size + 8;
  let ink = '';
  for (let row=0;row<matrix.size;row++) {
    for (let col=0;col<matrix.size;col++) {
      if (matrix.get(row,col)) ink += `M${col+4} ${row+4}h1v1h-1Z`;
    }
  }
  return new Response(`<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#102d39"><link rel="icon" href="data:,">
<title>Install The Peculiar Casebook</title>
<style>
*{box-sizing:border-box}html{background:#112f3c;color:#233f43;font:17px/1.48 system-ui,sans-serif}
body{margin:0;min-height:100vh;min-height:100svh;display:grid;place-items:center;padding:clamp(12px,4vw,52px);background:radial-gradient(ellipse at 50% 25%,#245d58,#0b2130)}
main{width:min(100%,925px);overflow:hidden;background:#fffaeb;box-shadow:0 25px 75px #060c1f6b;border-radius:21px}
header{padding:32px clamp(22px,4vw,48px);color:#ffebbe;background:#102b3add;border-bottom:4px solid #d39654}
small{font-weight:700;letter-spacing:.19em;font-size:13px;color:#ffd28c}
h1{font:normal clamp(30px,4.6vw,47px)/1.1 Georgia,serif;margin:9px 0 0}
section{display:grid;grid-template-columns:36% 1fr;align-items:center;gap:clamp(20px,4vw,46px);padding:clamp(21px,4vw,48px)}
figure{margin:0;text-align:center;color:#305e59;min-width:0}
svg{display:block;width:100%;max-width:320px;margin:auto;border-radius:10px;box-shadow:0 2px 8px #10313f1f}
figcaption{font-size:15px;margin-top:16px;text-wrap:balance}
ol{margin:0 0 20px;padding-left:1.3em}li{padding-left:5px;margin:0 0 14px}li::marker{font-weight:700;color:#ae572c}
a{display:block;background:#145a55;color:white;text-align:center;padding:14px 20px;text-decoration:none;font-weight:700;border-radius:10px}
a:focus-visible{outline:3px solid #b35e26;outline-offset:3px}p{font-size:15px;margin:13px 0 0;text-align:center}
@media(max-width:665px){section{grid-template-columns:1fr}figure{display:flex;align-items:center;gap:18px;text-align:left}svg{max-width:132px;flex:none}figcaption{margin:0}header{padding:25px 20px}li{font-size:16px}}
@media print{body{background:white}main{box-shadow:none}header{color:#112f3c;background:white}small{color:#145a55}a{display:none}section{grid-template-columns:35% 1fr}figure{display:block}svg{max-width:100%}}
</style></head><body><main>
<header><small>THE PECULIAR CASEBOOK</small><h1>Give the game a spot on your iPad</h1></header>
<section>
<figure><svg viewBox="0 0 ${edge} ${edge}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="QR code for the game" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path fill="#0a202b" d="${ink}"/></svg><figcaption>Scan with each iPad’s Camera.${pages?' Open the link in Safari.':' The family code stays separate.'}</figcaption></figure>
<div><ol>
<li>Open the game in <strong>Safari</strong> on Wi-Fi${pages?'':' and enter your family code'}.</li>
<li>Tap <strong>Share</strong>, then <strong>Add to Home Screen</strong>. Keep <strong>Open as Web App</strong> on if shown. Tap <strong>Add</strong>.</li>
<li>Open the new <strong>Casebook</strong> icon.${pages?'':' Enter the code again if asked.'} Choose a detective.</li>
<li>Open settings in the top right. Wait for <strong>Ready for offline play</strong> before disconnecting.</li>
</ol><a href="${pages?'../':'/'}">Open the game on this iPad</a><p>Progress and drawings stay on each iPad.</p></div>
</section></main></body></html>`,{
    headers:{
      'content-type':'text/html; charset=utf-8',
      'cache-control':'private, no-store',
      'content-security-policy':"default-src 'none'; style-src 'unsafe-inline'; img-src data:; frame-ancestors 'none'; base-uri 'none'",
      'referrer-policy':'no-referrer','x-robots-tag':'noindex, nofollow','x-content-type-options':'nosniff'
    }
  });
}
