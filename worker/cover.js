// The only public artwork and copy. No game requests are made until unlock.
export function cover(status) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#102d39">
<link rel="icon" href="data:,">
<title>The Peculiar Casebook</title>
<style>
*{box-sizing:border-box}
html{background:#102d39;color:#fcf0d1;font:17px/1.45 system-ui,sans-serif}
body{margin:0;min-height:100vh;min-height:100svh;display:grid;place-items:center;padding:clamp(16px,5vw,52px) 14px;background:radial-gradient(ellipse at 50% 30%,#205958 0%,transparent 70%),linear-gradient(165deg,#102535,#153642 55%,#091b2e)}
main{background:#102c37;border:1px solid #c6ae71;border-radius:22px;box-shadow:0 24px 60px #06182777,inset 0 0 0 6px #102c37,inset 0 0 0 7px #62858875;width:min(100%,29rem);padding:clamp(24px,6vw,48px);text-align:center}
svg{display:block;width:100%;height:clamp(96px,22vh,185px)}
h1{font:normal clamp(2.25rem,7vw,3.4rem)/1 Georgia,serif;letter-spacing:-.03em;margin:.3em 0 .58em}
small{display:block;text-transform:uppercase;font-weight:700;color:#f6c174;letter-spacing:.24em;font-size:.73rem}
a{display:inline-flex;align-items:center;min-height:44px;color:#fbd18d;font-size:.92rem;font-weight:650;text-underline-offset:.18em;margin:5px 0 -12px}
label{display:block;text-align:left;font-weight:650}
input,button{appearance:none;display:block;width:100%;min-height:54px;border-radius:12px;font:inherit;padding:12px 16px;margin-top:10px}
input{background:#f6f4e6;color:#122939;border:2px solid #9ad0c4}
button{border:0;background:#ffd185;color:#18303c;box-shadow:0 4px #ad693c;font-weight:750;cursor:pointer;touch-action:manipulation}
button:active{transform:translateY(2px);box-shadow:0 2px #ad693c}
:focus-visible{outline:3px solid #7de5df;outline-offset:3px}
p{font-size:.92rem;color:#c0d9d6;margin:1.15em 0 0}p[role=alert]{font-weight:600;text-align:left;color:#ffd697;margin:.7em 0}
@media(max-height:820px){body{padding:15px}main{padding:26px}svg{height:126px}}
@media(max-height:670px){svg{display:none}h1{font-size:2rem;margin:.16em 0 .4em}h1 br{display:none}main{padding:20px}}
@media(max-height:445px){body{padding:8px}small{display:none}p{margin:.65em 0 0;font-size:.85rem}h1{font-size:1.8rem;margin:0 0 .2em}input,button{min-height:46px;padding:9px 15px}}
</style></head><body>
<main>
<svg viewBox="0 0 360 160" aria-hidden="true" fill="none">
<defs>
 <linearGradient id="silk" x2="0" y2="1"><stop stop-color="#fff5bf"/><stop offset=".53" stop-color="#ffc469"/><stop offset="1" stop-color="#bc5337"/></linearGradient>
 <radialGradient id="aura"><stop stop-color="#ffd273" stop-opacity=".42"/><stop offset="1" stop-color="#ffd273" stop-opacity="0"/></radialGradient>
</defs>
<circle cx="245" cy="62" r="86" fill="url(#aura)"/><circle cx="245" cy="62" r="43" fill="#fff3cf"/>
<path d="M20 97h85m-62-8h27m192 11h72m-50-9h28M86 127h46m91-6h43" stroke="#87c1b9" stroke-opacity=".65" stroke-linecap="round" stroke-width="2.4"/>
<path d="M45 44v14m-7-7h14m246-16v12m-6-6h12M130 15v8m-4-4h8" stroke="#ffda80" stroke-linecap="round" stroke-width="2"/>
<path d="M164 112Q130 156 64 132T25 78Q50 66 54 79T39 87" stroke="#ffd587" stroke-width="2" stroke-dasharray="3 7" stroke-linecap="round"/>
<g transform="rotate(-9 172 80)" stroke="#102c37" stroke-width="3" stroke-linejoin="round">
 <path d="M111 56 70 38 84 75 67 107 112 96" fill="#ed7047"/>
 <path d="M145 99v16h49v-16"/><rect x="150" y="111" width="40" height="14" rx="5" fill="#b95539"/>
 <path d="M157 117h4m6 0h4m6 0h5" stroke="#ffedac" stroke-width="5"/>
 <path d="M85 73C116 22 220 11 267 73 224 123 114 124 85 73Z" fill="url(#silk)"/>
 <path d="M86 73Q167 19 265 73Q169 114 86 73ZM150 36Q129 75 149 107M191 33Q218 74 192 108" stroke="#9c5a36" stroke-width="2"/>
 <path d="M87 73h177"/><circle cx="171" cy="71" r="19" fill="#153e49" stroke="#ffd685"/>
 <path d="m171 57 3 11 10 3-10 3-3 11-3-11-10-3 10-3Z" fill="#ffdf87" stroke="none"/>
</g></svg>
<small>Bellwether Society</small>
<h1>The Peculiar <br>Casebook</h1>
${status === 503 ? '<p>The casebook is still being prepared. Please check back soon.</p>' :
`<form action="/unlock" method="post">
<label for="code">Family code</label>
<input type="password" id="code" name="code" required autocomplete="current-password" autocapitalize="none" spellcheck="false" autocorrect="off" maxlength="160" aria-describedby="tip"${status === 403 ? ' aria-invalid="true" aria-errormessage="error"' : ''}>
${status === 403 ? '<p role="alert" id="error">That code didn’t work. Check it and try again.</p>' : ''}
<button type="submit">Open the casebook</button>
<p id="tip">Ask a grown-up for the code. Use it only on your family’s devices.</p></form><a href="/install">Install on an iPad</a>`}
</main></body></html>`;
}
