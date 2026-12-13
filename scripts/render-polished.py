from pathlib import Path
import json, subprocess
root=Path(__file__).resolve().parents[1]
out=root/'artifacts/polished-video'
report=json.loads((out/'capture-report.json').read_text())
width,height,fps=report['width'],report['height'],report['fps']
output_height=height+96

def stamp(seconds):
    ticks=round(seconds*100);h,ticks=divmod(ticks,360000);m,ticks=divmod(ticks,6000);s,ticks=divmod(ticks,100)
    return f'{h}:{m:02}:{s:02}.{ticks:02}'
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
for row in report['cues']:
    if row['end']<=row['start']:continue
    text=row['text'].replace('\n',r'\N')
    lines.append(f"Dialogue: 0,{stamp(row['start'])},{stamp(row['end'])},Default,,0,0,0,,{text}")
ass=out/'captions.ass';ass.write_text(header+'\n'.join(lines)+'\n')
video=out/'peculiar-casebook-polished-gameplay.mp4'
subprocess.run(['ffmpeg','-hide_banner','-loglevel','warning','-y','-framerate',str(fps),'-i',str(out/'frames/%06d.png'),'-frames:v',str(report['frames']),'-vf',f'pad={width}:{output_height}:0:0:color=0x10211e,ass={ass},scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-r',str(fps),'-fps_mode','cfr','-c:v','libx264','-preset','fast','-crf','17','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv','-movflags','+faststart','-an','-metadata','title=The Peculiar Casebook — Polished 3D Gameplay','-metadata','comment=Edited actual browser gameplay, captured frame by frame at a fixed simulation cadence. No generated or interpolated frames. First-case spoilers.',str(video)],check=True)
probe=subprocess.run(['ffprobe','-v','error','-show_entries','format=duration,size:stream=codec_name,width,height,pix_fmt,r_frame_rate','-of','json',str(video)],capture_output=True,text=True,check=True)
(out/'video-metadata.json').write_text(probe.stdout)
(out/'watch-polished.html').write_text('''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>The Peculiar Casebook — Gameplay</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#10211e;color:#ede3c8;font:16px system-ui}main{width:min(100%,1120px)}video{width:100%;display:block;max-height:88vh}p{text-align:center;line-height:1.7;margin:16px 22px}a{color:#ebc677}</style><main><video controls playsinline preload="metadata" src="peculiar-casebook-polished-gameplay.mp4"></video><p>Gameplay highlights · Edited from actual play · First-case spoilers<br><a href="./adventure.html">Play the updated adventure</a></p></main></html>''')
print(probe.stdout)
print(video)
