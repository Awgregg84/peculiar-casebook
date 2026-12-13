"""Assemble actual browser frames, a chapter strip and a newly composed instrumental."""
from pathlib import Path
import base64, html, json, math, os, re, subprocess, wave
import numpy as np

root=Path(__file__).resolve().parents[1]
out=root/'artifacts/star/video'
chapters={'harbor':'Hide-and-seek','lake':'Draw a voyage','light':'The old light','wing':'A torn wing','workshop':'Test flight','secret':'A mystery for two'}
reports=[json.loads((out/'shots'/name/'report.json').read_text()) for name in chapters]
width,height,fps=reports[0]['width'],reports[0]['height'],reports[0]['fps']
assert all((r['width'],r['height'],r['fps'])==(width,height,fps) and not r['errors'] for r in reports)
frames=out/'assembled-frames';frames.mkdir(exist_ok=True)
cursor=0;cues=[];taps=[];sections=[]
for name,report in zip(chapters,reports):
    # Cut at the end of the mend dialog, before the first frame of the next scene.
    cut=report['frames']-(1 if name=='wing' else 0)
    for i in range(cut):
        source=out/'shots'/name/'frames'/f'{i:06}.png';target=frames/f'{cursor+i:06}.png'
        if target.exists():target.unlink()
        os.link(source,target)
    offset=cursor/fps
    sections.append((offset,offset+cut/fps,chapters[name]))
    cues.extend([{**c,'start':c['start']+offset,'end':min(cut/fps,c['end'])+offset} for c in report['cues'] if c['end']>c['start']])
    taps.extend([{**t,'frame':t['frame']+cursor} for t in report['taps']])
    cursor+=cut
duration=cursor/fps

# Original score. Every note is synthesized here, including resonant wood,
# sympathetic string overtones, pluck noise and slowly decaying room reflections.
def score():
    rate=44100
    rng=np.random.default_rng(841)
    n=int(rate*duration)
    mix=np.zeros((n,2),dtype=np.float64)
    bars=max(16,round(duration/9.6)*4)
    beat=duration/(4*bars)
    def tone(at,midi,kind,velocity,pan,hold=1.0):
        offset=max(0,int((at*beat+rng.uniform(-.006,.006)+.04)*rate))
        f=440*2**((midi-69)/12)
        length={'wood':.78,'bass':1.15,'harp':2.1,'pizz':.83,'bell':1.8}[kind]*hold
        samples=min(int(rate*length),n-offset)
        if samples<=1:return
        t=np.arange(samples)/rate
        base=2*np.pi*t*f
        attack={'wood':.003,'bass':.006,'harp':.009,'pizz':.004,'bell':.006}[kind]
        rise=np.minimum(t/attack,1)
        if kind in ['wood','bell']:
            wave0=np.sin(base)*np.exp(-t*6.2/hold)
            wave0+=.26*np.sin(base*3.994)*np.exp(-t*20.4)
            wave0+=.085*np.sin(base*9.13)*np.exp(-t*54)
            wave0+=.15*np.sin(base*2.008)*np.exp(-t*11)
            if kind=='bell':wave0+=.34*np.sin(base*2.501)*np.exp(-t*4)
        else:
            over={'bass':[1,.45,.26,.16,.05,.06,.028], 'harp':[1,.35,.11,.06,.09,.04,.03], 'pizz':[1,.61,.18,.26,.19,.07,.1,.04]}[kind]
            damp={'bass':5.1,'harp':2.55,'pizz':6.95}[kind]/hold
            wave0=np.zeros_like(t)
            for k,amp in enumerate(over,1):
                harmonic=k*(1+.00007*k*k)
                omega=base*harmonic
                wave0+=amp*(.68*np.sin(omega)+.32*np.sin(omega*1.0017))*np.exp(-t*damp*(1+.27*(k-1)))
        wave0+=.033*rng.normal(size=t.size)*np.exp(-t*92)
        envelope=rise*np.minimum((samples-1-np.arange(samples))/(.026*rate),1)
        v=velocity*rng.uniform(.92,1.06)*wave0*envelope
        mix[offset:offset+samples,:]+=v[:,None]*np.sqrt([.5-pan*.46,.5+pan*.46])
    # Minor-key detective motif, changing bass and upper voicings on each return.
    changes=[(40,[52,55,59,62,66]),(35,[50,55,59,62,67]),(36,[52,55,60,64,67]),(35,[51,54,59,63,66]),
             (33,[52,57,60,64,67]),(38,[50,54,57,62,66]),(31,[50,55,59,62,67]),(35,[51,54,59,63,66])]
    motives=[
      [(0,76),(.5,79),(1.5,83),(2.5,81),(3,79)],
      [(.5,74),(1,78),(2,79),(3.5,71)],
      [(0,76),(1.5,79),(2,84),(3,83)],
      [(0,78),(.5,75),(2,71),(3.5,75)],
      [(.5,76),(1,81),(1.5,84),(3,83)],
      [(0,81),(1,78),(2.5,74),(3.5,78)],
      [(0,79),(1.5,83),(2,86),(3,83)],
      [(0,78),(1,75),(2,71)]]
    for bar in range(bars):
        idx=bar%8
        if bar in [bars-2,bars-1]:idx=3 if bar==bars-2 else 0
        base=bar*4;low,notes=changes[idx]
        finale=bar==bars-1
        middle=bars*.32<=bar<bars*.54
        treasure=base*beat>=sections[-1][0]
        tone(base,low,'bass',.39,-.09,1.3 if finale else 1)
        if not finale:
            tone(base+2.03,low+7,'bass',.20,.05,.84)
            if not middle:
                for moment in (1.04,3.05):
                    tone(base+moment,notes[1],'pizz',.11,-.45,.62)
                    tone(base+moment+.02,notes[2],'pizz',.088,.20,.69)
        arp=[0,2,3,4,2,1] if middle or idx%2 else [1,2,0,3,1,2]
        times=[.05,.56,1.08,1.56,2.56,3.59] if middle else [.56,1.56,2.09,2.57,3.53]
        if finale:
            times=[0,.12,.24,.36,.48];arp=[0,1,2,3,4]
        for k,moment in enumerate(times):
            tone(base+moment,notes[arp[k]],'harp',.115 if not middle else .175,.43 if k%2 else -.26,1.23 if finale else 1.)
        phrase=motives[idx]
        if bar%16>=8 and idx%2==0:phrase=list(reversed([(3-i,p) for i,p in phrase]))
        if bar==bars-2:phrase=[(.05,71),(.65,75),(1.55,78),(2.55,83),(3.05,87)]
        if finale:phrase=[(.16,76),(.5,88)]
        for k,(moment,pitch) in enumerate(phrase):
            kind='bell' if finale or (treasure and k==2) else ('harp' if middle else 'wood')
            tone(base+moment,pitch,kind,.21 if k==0 else .16,.11+.11*math.sin(bar),1.4 if finale else 1)
    original=mix.copy()
    for msec,gain in [(28,.08),(47,.075),(69,.055),(88,.043),(123,.061),(183,.044),(246,.039),(310,.028),(397,.023),(512,.016)]:
        delay=int(msec*.001*rate)
        mix[delay:]+=gain*original[:-delay,::-1]
    a=int(rate*.12);b=int(rate*.85)
    mix[:a]*=np.linspace(0,1,a)[:,None];mix[-b:]*=np.linspace(1,0,b)[:,None]
    mix=np.tanh(mix*1.04)
    mix*=.78/np.max(np.abs(mix))
    with wave.open(str(out/'score.wav'),'wb') as f:
        f.setnchannels(2);f.setsampwidth(2);f.setframerate(rate)
        f.writeframes((mix*32767).astype('<i2').tobytes())

def stamp(t):
    n=round(t*100);h,n=divmod(n,360000);m,n=divmod(n,6000);s,n=divmod(n,100)
    return f'{h}:{m:02}:{s:02}.{n:02}'
output_height=height+96
header=f'''[Script Info]
ScriptType: v4.00+
PlayResX: {width}
PlayResY: {output_height}
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Caption,DM Sans,31,&H00F0F6FF,&H000000FF,&H0023190F,&H0023190F,0,0,0,0,100,100,0,0,1,0,0,5,0,0,0,1
Style: Chapter,DM Sans,18,&H0088CDFF,&H000000FF,&H0023190F,&H0023190F,-1,0,0,0,100,100,2.3,0,1,0,0,5,0,0,0,1
Style: Vector,DM Sans,15,&H0088CDFF,&H000000FF,&H0023190F,&H0023190F,0,0,0,0,100,100,0,0,1,0,0,5,0,0,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
'''
lines=[]
def line(a,b,style,msg,layer=1):
    if b<=a:return
    lines.append(f'Dialogue: {layer},{stamp(a)},{stamp(b)},{style},,0,0,0,,{msg}')
for i,(a,b,title) in enumerate(sections):
    line(a,b,'Chapter',r'{\pos(512,797)}'+f'{i+1:02d}  /  '+title.upper())
    for j in range(len(sections)):
        x=318+66*j;color='88CDFF' if j<=i else '715637'
        line(a,b,'Vector',rf'{{\an7\pos({x},776)\p1\1c&H{color}&}}m 0 0 l 58 0 58 2 0 2')
for c in cues:
    line(c['start'],c['end'],'Caption',r'{\pos(512,831)\fad(95,95)}'+c['text'])
# Pointer positions recorded by the actual browser driver, composited outside the game.
circle='m 20 0 b 31 0 40 9 40 20 40 31 31 40 20 40 9 40 0 31 0 20 0 9 9 0 20 0'
for i,tap in enumerate(taps):
    if tap['type']=='up':continue
    x,y=tap['x'],tap['y']
    a=tap['frame']/fps
    hold=tap['type'] in ('move','down')
    b=taps[i+1]['frame']/fps if hold and i+1<len(taps) else a+.39
    anim='' if hold else r'\fscx65\fscy65\t(0,360,\fscx158\fscy158)\fad(0,250)'
    for k,(border,color,alpha) in enumerate([(5,'241906','5A'),(2.5,'8EDAFF','02')]):
        if tap['type']=='tap':
            line(max(0,a-.18),a,'Vector',rf'{{\p1\pos({x},{y})\1a&HFF&\3a&H{alpha}&\3c&H{color}&\bord{border}\t(0,175,\fscx65\fscy65)\fad(75,0)}}'+circle,layer=k+3)
        line(a,min(b,duration),'Vector',rf'{{\p1\pos({x},{y})\1a&HFF&\3a&H{alpha}&\3c&H{color}&\bord{border}{anim}}}'+circle,layer=k+3)
ass=out/'captions.ass';ass.write_text(header+'\n'.join(lines)+'\n')
score()
video=out/'casebook-star.mp4'
fonts=out/'caption-fonts';fonts.mkdir(exist_ok=True)
for font in (root/'public/fonts').glob('dm-sans*.ttf'):
    if not (fonts/font.name).exists():os.link(font,fonts/font.name)
vf=f'pad={width}:{output_height}:0:0:color=0x112039,ass={ass}:fontsdir={fonts},scale=out_color_matrix=bt709:out_range=tv,format=yuv420p'
cmd=['ffmpeg','-hide_banner','-loglevel','warning','-y','-framerate',str(fps),'-i',str(frames/'%06d.png'),'-i',str(out/'score.wav'),'-t',f'{duration:.9f}','-vf',vf,'-r',str(fps),'-fps_mode','cfr','-c:v','libx264','-preset','fast','-crf','17','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv','-movflags','+faststart','-c:a','aac','-b:a','192k','-af','volume=-2dB','-metadata','title=The Peculiar Casebook — A mystery for two','-metadata','comment=Actual game controls captured in six shots from selected checkpoints. Original music, captions and touch markers were added to this recording. Fixed simulation clock, no interpolation.',str(video)]
subprocess.run(cmd,check=True)
probe=subprocess.run(['ffprobe','-v','error','-show_entries','format=duration,size:stream=codec_name,width,height,pix_fmt,r_frame_rate,channels,sample_rate,duration,nb_frames','-of','json',str(video)],capture_output=True,text=True,check=True)
(out/'video-metadata.json').write_text(probe.stdout)
(out/'capture-report.json').write_text(json.dumps({'width':width,'height':height,'fps':fps,'frames':cursor,'duration':duration,'shots':reports,'cues':cues,'chapters':sections,'editorialAdditions':'Original instrumental underscore, gold rings for actual pointer controls, and captions. One transition frame trimmed after the mend dialog.', 'captureMethod':'Playwright in headless Chromium with SwiftShader WebGL. Mouse clicks, holds and drags plus a simultaneous right arrow during the jump. Fixed animation clock, selected checkpoints, no frame interpolation. Not a hardware speed test.'},indent=2))
poster=subprocess.run(['ffmpeg','-v','error','-ss','1.85','-i',str(video),'-frames:v','1','-q:v','4','-f','image2pipe','-vcodec','mjpeg','-'],stdout=subprocess.PIPE,check=True).stdout
nav=''.join(f'<button data-name="{list(chapters)[i]}" data-start="{a:.4f}"><span>{i+1:02d}</span>{title}</button>' for i,(a,b,title) in enumerate(sections))
transcript=''.join(f'<h2>{html.escape(title)}</h2><p>'+ ' '.join(html.escape(c['text']) for c in cues if start<=c['start']<end)+'</p>' for start,end,title in sections)
player='''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="icon" href="data:,"><title>A mystery for two · The Peculiar Casebook</title>
<style>
*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 20% 10%,#263d5b,#101e34 75%);color:#fff1d4;font:16px/1.55 system-ui,sans-serif}
main{width:min(1080px,100%);margin:auto;padding:18px 15px 48px}video{display:block;width:100%;max-height:74vh;background:#091529;box-shadow:0 14px 35px #080f2533;border-radius:12px}
header{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;margin-bottom:16px}
header p{margin:0;color:#9edbd1;text-transform:uppercase;font-weight:700;letter-spacing:.15em;font-size:11px}
h1{font:400 28px/1.2 Georgia,serif;margin:4px 0}a{margin-right:13px;text-underline-offset:4px;color:#ffcf87;font-size:14px}nav{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;margin:16px 0}
button{cursor:pointer;min-height:48px;background:#233857;border:1px solid #42597b;color:#ffefd2;font:600 13px/1.3 system-ui;border-radius:10px;padding:9px 4px}
button span{display:block;font-size:11px;color:#8fdcd2;letter-spacing:.1em;margin-bottom:3px}
button[aria-current=true]{background:#f8c77d;color:#152441;border-color:#ffe1b0}
button[aria-current=true] span{color:#6f4420}details{margin-top:8px;font-size:15px}summary{cursor:pointer;color:#ffcf87;padding:7px 0}details h2{font-size:17px;margin:12px 0 0}details p{margin:2px 0 10px;color:#d5e0e7}small{color:#d5e0e7;display:block}
@media(min-width:870px) and (min-aspect-ratio:6/5) and (min-height:560px){
main{display:grid;width:min(1080px,100%,calc(92vh + 238px));grid-template-columns:minmax(0,1fr) 190px;gap:15px 16px}
header{grid-column:1/-1;margin-bottom:0}footer{grid-column:1/-1}
video{max-height:78vh;align-self:center}nav{grid-template-columns:1fr;margin:0;grid-template-rows:repeat(6,1fr)}
button{text-align:left;padding:8px 14px;font-size:15px}button span{margin-bottom:2px}
}
@media(max-width:869px){nav{grid-template-columns:repeat(3,1fr)}h1{font-size:24px}a{font-size:13px}}
@media(max-width:390px){nav{grid-template-columns:repeat(2,1fr)}}
</style></head>
<body><main><header><div><p>The Peculiar Casebook &nbsp; / &nbsp; Case 01</p><h1>A mystery for two</h1></div><div><a href="./star.html">Play the case</a><a href="./pip.html">Try the treasure hunt</a><a href="./changes.html">See what changed</a></div></header>
<video controls playsinline preload="metadata" poster="data:image/jpeg;base64,__POSTER__" src="casebook-star.mp4"></video>
<nav aria-label="Video chapters">__CHAPTERS__</nav>
<footer><small>Choose a chapter to jump into the action. Contains first-case spoilers.</small>
<small>Recorded with real game controls from selected checkpoints at a fixed 24 frames per second. Gold rings show where I tapped, held or dragged. I added the captions and original music for the video and muted the game sounds.</small><details><summary>Read the captions</summary>__TRANSCRIPT__</details></footer>
</main><script>
const player=document.querySelector('video'),buttons=[...document.querySelectorAll('nav button')];
function mark(){let index=0;for(let i=0;i<buttons.length;i++)if(+buttons[i].dataset.start<=player.currentTime+.002)index=i;buttons.forEach((button,i)=>button.setAttribute('aria-current',i===index))}
let localCopy=null,request=0;
function seek(button,play){
    if(!button)return;
    const point=+button.dataset.start,id=++request;
    const jump=()=>{
        if(id!==request)return;
        const ranges=player.seekable;
        if(point>0&&(!ranges.length||ranges.end(ranges.length-1)<point)&&/^https?:/.test(player.currentSrc)){
            // Some static hosts serve a complete file without supporting byte ranges.
            // For these servers, make a seekable local copy only on a chapter request.
            localCopy??=fetch(player.currentSrc,{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.blob()}).then(blob=>URL.createObjectURL(blob));
            localCopy.then(src=>{
                if(id!==request)return;
                player.addEventListener('loadedmetadata',jump,{once:true});player.src=src;
                if(play)player.play().catch(()=>{})
            }).catch(()=>{localCopy=null;if(play)player.play().catch(()=>{})});
            return
        }
        player.currentTime=point;mark()
    };
    if(player.readyState)jump();else player.addEventListener('loadedmetadata',jump,{once:true});
    if(play)player.play().catch(()=>{})
}
for(const button of buttons)button.onclick=()=>seek(button,true);
const fromHash=()=>seek(buttons.find(b=>b.dataset.name===location.hash.slice(1)),false);
player.addEventListener('timeupdate',mark);player.addEventListener('seeked',mark);
window.addEventListener('hashchange',fromHash);mark();fromHash()
</script></body></html>'''
(out/'watch-star.html').write_text(player.replace('__CHAPTERS__',nav).replace('__TRANSCRIPT__',transcript).replace('__POSTER__',base64.b64encode(poster).decode()).replace('24 frames per second',f'{fps} frames per second'))
metadata=json.loads(probe.stdout)
visual,sound=metadata['streams']
assert visual['codec_name']=='h264' and int(visual['nb_frames'])==cursor
assert visual['width']==width and visual['height']==output_height and visual['pix_fmt']=='yuv420p'
assert sound['codec_name']=='aac' and sound['channels']==2
assert all(abs(float(t['duration'])-duration)<1/fps for t in (visual,sound))
test=subprocess.run(['ffmpeg','-hide_banner','-nostats','-xerror','-i',str(video),'-af','volumedetect','-vf','blackdetect=d=0.08:pix_th=0.05','-f','null','-'],capture_output=True,text=True,check=True)
peak=float(re.search(r'max_volume: ([-.0-9]+)',test.stderr)[1])
rms=float(re.search(r'mean_volume: ([-.0-9]+)',test.stderr)[1])
assert -12<peak<-.1 and -35<rms< -14
assert 'black_start:' not in test.stderr
(out/'validation.json').write_text(json.dumps({'decode':'passed', 'blackIntervalsOver80ms':0, 'peakDbfs':peak, 'meanDbfs':rms, 'shots':len(reports), 'assertionsPassed':sum(len(s['assertions']) for s in reports), 'browserErrors':sum(len(s['errors']) for s in reports),'frames':cursor,'fps':fps,'seconds':duration,'video':visual,'audio':sound},indent=2))
print(probe.stdout,flush=True)
print(video,flush=True)
