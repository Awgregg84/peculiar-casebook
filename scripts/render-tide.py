from pathlib import Path
import json,subprocess,os
root=Path(__file__).resolve().parents[1]
out=root/'artifacts/tide/video';order=['harbor','radio','sonar','duck','lighthouse','glider']
reports=[json.loads((out/'shots'/name/'report.json').read_text()) for name in order]
width,height,fps=reports[0]['width'],reports[0]['height'],reports[0]['fps']
if any((r['width'],r['height'],r['fps'])!=(width,height,fps) for r in reports):raise SystemExit('Shot dimensions/frame rates differ')
frames=out/'assembled-frames';frames.mkdir(exist_ok=True);cursor=0;cues=[]
for name,report in zip(order,reports):
    for i in range(report['frames']):
        source=out/'shots'/name/'frames'/f'{i:06}.png';target=frames/f'{cursor+i:06}.png'
        if target.exists():target.unlink()
        os.link(source,target)
    offset=cursor/fps
    cues.extend([{**c,'start':c['start']+offset,'end':c['end']+offset} for c in report['cues'] if c['end']>c['start']])
    cursor+=report['frames']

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
Style: Default,DejaVu Sans,21,&H00E3EDEB,&H000000FF,&H001E2110,&H001E2110,0,0,0,0,100,100,0,0,1,0,0,2,28,28,22,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
'''
lines=[]
for c in cues:
    text=c['text'].replace('\n',r'\N')
    lines.append(f"Dialogue: 0,{stamp(c['start'])},{stamp(c['end'])},Default,,0,0,0,,{text}")
ass=out/'captions.ass';ass.write_text(header+'\n'.join(lines)+'\n')
video=out/'casebook-tide.mp4'
subprocess.run(['ffmpeg','-hide_banner','-loglevel','warning','-y','-framerate',str(fps),'-i',str(frames/'%06d.png'),'-frames:v',str(cursor),'-vf',f'pad={width}:{output_height}:0:0:color=0x10211e,ass={ass},scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-r',str(fps),'-fps_mode','cfr','-c:v','libx264','-preset','fast','-crf','17','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv','-movflags','+faststart','-an','-metadata','title=The Peculiar Casebook — Tide Edition Gameplay','-metadata','comment=Edited actual browser gameplay. Each challenge starts from a checkpoint fixture; filmed outcomes use actual controls and physics. Fixed frame capture, no interpolation. First-case spoilers.',str(video)],check=True)
probe=subprocess.run(['ffprobe','-v','error','-show_entries','format=duration,size:stream=codec_name,width,height,pix_fmt,r_frame_rate','-of','json',str(video)],capture_output=True,text=True,check=True)
(out/'video-metadata.json').write_text(probe.stdout)
(out/'capture-report.json').write_text(json.dumps({'width':width,'height':height,'fps':fps,'frames':cursor,'duration':cursor/fps,'shots':reports,'cues':cues},indent=2))
(out/'watch-tide.html').write_text('''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>The Peculiar Casebook — Tide Edition Gameplay</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#10211e;color:#ede3c8;font:16px system-ui}main{width:min(100%,1120px)}video{width:100%;display:block;max-height:88vh}p{text-align:center;line-height:1.7;margin:16px 22px}a{color:#ebc677}span{display:inline-block;margin:0 10px}</style><main><video controls playsinline preload="metadata" src="casebook-tide.mp4"></video><p>Gameplay highlights · Actual controls and discoveries · First-case spoilers<br><span><a href="./sail.html">Play the new adventure</a></span><span><a href="./tide.html">See what changed</a></span></p></main></html>''')
print(probe.stdout);print(video)
