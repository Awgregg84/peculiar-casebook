from pathlib import Path
import json, subprocess
root=Path(__file__).resolve().parents[1]
out=root/'artifacts/walkthrough'
rows=json.loads((out/'captions.json').read_text())
def ass_time(seconds):
    cs=round(seconds*100)
    h,cs=divmod(cs,360000);m,cs=divmod(cs,6000);s,cs=divmod(cs,100)
    return f'{h}:{m:02}:{s:02}.{cs:02}'
def srt_time(seconds):
    ms=round(seconds*1000)
    h,ms=divmod(ms,3600000);m,ms=divmod(ms,60000);s,ms=divmod(ms,1000)
    return f'{h:02}:{m:02}:{s:02},{ms:03}'
header='''[Script Info]
ScriptType: v4.00+
PlayResX: 1440
PlayResY: 1080
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,DejaVu Sans,25,&H00DCEEF2,&H000000FF,&H001C170E,&H001C170E,0,0,0,0,100,100,0,0,1,0,0,2,40,40,100,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
'''
lines=[];srt=[]
for i,r in enumerate(rows,1):
    body=r['text'].replace('\n',r'\N')
    lines.append(f"Dialogue: 0,{ass_time(r['start'])},{ass_time(r['end'])},Default,,0,0,0,,{body}")
    srt.append(f"{i}\n{srt_time(r['start'])} --> {srt_time(r['end'])}\n{r['text']}\n")
(out/'walkthrough.ass').write_text(header+'\n'.join(lines)+'\n')
(out/'walkthrough.srt').write_text('\n'.join(srt))
video=out/'peculiar-casebook-playthrough.mp4'
subprocess.run(['ffmpeg','-hide_banner','-loglevel','warning','-y','-i',str(out/'gameplay-raw.webm'),'-vf',f"pad=1440:1080:0:0:color=0x0b2028,ass={out/'walkthrough.ass'}",'-c:v','libx264','-preset','fast','-crf','21','-pix_fmt','yuv420p','-movflags','+faststart','-an','-metadata','title=The Peculiar Casebook — First Case Playthrough','-metadata','comment=Actual browser gameplay recording with explanatory captions. Full first-case spoilers.',str(video)],check=True)
subprocess.run(['ffprobe','-v','error','-show_entries','format=duration,size:stream=codec_name,width,height,pix_fmt','-of','json',str(video)],check=True)
(out/'watch.html').write_text('''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>The Peculiar Casebook — Playthrough</title><style>body{margin:0;background:#0b2028;color:#f4eed8;font:16px system-ui;display:grid;place-items:center;min-height:100vh}main{max-width:1440px;width:100%}video{display:block;width:100%;max-height:90vh}p{margin:16px 24px;text-align:center}</style><main><video controls playsinline preload="metadata" src="peculiar-casebook-playthrough.mp4"></video><p>Actual prototype gameplay · Captioned, silent recording · Full first-case spoilers</p></main></html>''')
print(video)
