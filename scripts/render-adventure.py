from pathlib import Path
import json, subprocess, sys
root=Path(__file__).resolve().parents[1]
out=root/'artifacts/adventure-video'
rows=json.loads((out/'captions.json').read_text())
def ass_time(seconds):
    cs=round(seconds*100);h,cs=divmod(cs,360000);m,cs=divmod(cs,6000);s,cs=divmod(cs,100)
    return f'{h}:{m:02}:{s:02}.{cs:02}'
def srt_time(seconds):
    ms=round(seconds*1000);h,ms=divmod(ms,3600000);m,ms=divmod(ms,60000);s,ms=divmod(ms,1000)
    return f'{h:02}:{m:02}:{s:02},{ms:03}'
header='''[Script Info]
ScriptType: v4.00+
PlayResX: 1280
PlayResY: 896
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,DejaVu Sans,23,&H00DCEEF2,&H000000FF,&H001C170E,&H001C170E,0,0,0,0,100,100,0,0,1,0,0,2,35,35,21,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
'''
def write_subtitles(name,entries):
    lines=[];srt=[]
    for i,r in enumerate(entries,1):
        body=r['text'].replace('\n',r'\N')
        lines.append(f"Dialogue: 0,{ass_time(r['start'])},{ass_time(r['end'])},Default,,0,0,0,,{body}")
        srt.append(f"{i}\n{srt_time(r['start'])} --> {srt_time(r['end'])}\n{r['text']}\n")
    path=out/f'{name}.ass';path.write_text(header+'\n'.join(lines)+'\n')
    (out/f'{name}.srt').write_text('\n'.join(srt))
    return path

def encode(arguments,destination,title):
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','warning','-y','-i',str(out/'gameplay-raw.webm'),*arguments,'-r','25','-fps_mode','cfr','-c:v','libx264','-preset','fast','-crf','21','-pix_fmt','yuv420p','-movflags','+faststart','-an','-metadata',f'title={title}','-metadata','comment=Actual browser gameplay recording with explanatory captions. First-case spoilers.',str(destination)],check=True)

def probe(path):
    result=subprocess.run(['ffprobe','-v','error','-show_entries','format=duration,size:stream=codec_name,width,height,pix_fmt','-of','json',str(path)],check=True,capture_output=True,text=True)
    return json.loads(result.stdout)

full_duration=rows[-1]['end']
full_ass=write_subtitles('adventure',rows)
primary=out/'peculiar-casebook-3d-gameplay.mp4'
full=out/'peculiar-casebook-3d-full.mp4'
is_highlights=full_duration>240
if '--highlights-only' not in sys.argv:
    encode(['-vf',f'pad=1280:896:0:0:color=0x0b2028,ass={full_ass}'],full if is_highlights else primary,'The Peculiar Casebook — Complete 3D Gameplay')
metadata={}
if is_highlights:
    def cue(starts):
        return next(r for r in rows if r['text'].startswith(starts))
    chase=cue('An airship');ticket=cue('Run, jump');pip=cue('Pip knows');signal=cue('Wren’s signal');boat=cue('Steer freely');letter=cue('A little detour');journal=cue('The picture');rope=cue('Pulling');mirror=cue('Turn the reflector');launch=cue('Could Wren');miss=cue('A splash');success=cue('This flight');ending=cue('He didn’t')
    raw_clips=[
      (chase['start']+3,chase['start']+11,'THE PECULIAR CASEBOOK\nGameplay highlights · Edited from actual play'),
      (ticket['start']-8,ticket['start']+2,'Run and jump through the harbor\nto catch the windblown ticket.'),
      (pip['start']+2,pip['start']+11,'Find Pip in three hiding places.\nThe camera follows automatically.'),
      (signal['start']-6,signal['start'],'Walk toward the strongest radio signal\nto discover where Wren went.'),
      (boat['start']+1,letter['start']-1,'Steer freely around islands and rocks.\nFollow the marked route across the lake.'),
      (letter['start']-1,letter['start']+4,'Take a little detour\nand rescue a secret letter.'),
      (letter['start']+4,journal['start']-2,'Keep rowing toward the old lighthouse.\nNo timer or lost lives.'),
      (journal['start']+2,journal['start']+6,'Curiosity has a payoff:\nPip’s extremely secret note.'),
      (rope['start']-7,rope['start']+3,'Climb the steps and pull the rope.\nThe counterweight raises the bridge.'),
      (mirror['start']-3,mirror['start']+5,'Turn the reflector.\nIts beam reveals a silver wing in the reeds.'),
      (launch['start'],miss['start'],'Could Wren have flown across?\nLaunch a real moving model to test the idea.'),
      (miss['start']+2,success['start']+2,'A splash is useful evidence.\nMove the fan, adjust the wing, and try again.'),
      (ending['start'],ending['end'],'He didn’t vanish. He flew.\nOne playable case; nine more mysteries are designed.'),
    ]
    clips=[];highlight_rows=[];cursor=0
    for a,b,caption in raw_clips:
        a=max(0,a);b=min(full_duration,b)
        if b<=a:continue
        clips.append({'source_start':round(a,3),'source_end':round(b,3),'duration':round(b-a,3),'text':caption})
        highlight_rows.append({'start':cursor,'end':cursor+b-a,'text':caption});cursor+=b-a
    # Only cuts from the genuine recording: no speed changes or generated frames.
    ass=write_subtitles('highlights',highlight_rows)
    trims=[f'[0:v]trim=start={r["source_start"]}:end={r["source_end"]},setpts=PTS-STARTPTS[v{i}]' for i,r in enumerate(clips)]
    concat=''.join(f'[v{i}]' for i in range(len(clips)))+f'concat=n={len(clips)}:v=1:a=0,pad=1280:896:0:0:color=0x0b2028,ass={ass}[out]'
    encode(['-filter_complex',';'.join(trims+[concat]),'-map','[out]'],primary,'The Peculiar Casebook — 3D Gameplay Highlights')
    (out/'highlight-edit.json').write_text(json.dumps({'duration':cursor,'clips':clips,'captions':highlight_rows},indent=2))
    metadata['full']=probe(full)
metadata['primary']=probe(primary)
(out/'video-metadata.json').write_text(json.dumps(metadata,indent=2))
label='Gameplay highlights · Edited from actual play' if is_highlights else 'Actual 3D prototype gameplay · Captioned, silent recording'
full_link='<br><a href="./peculiar-casebook-3d-full.mp4">Watch the complete first-case recording</a>' if is_highlights else ''
(out/'watch-3d.html').write_text(f'''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>The Peculiar Casebook — 3D Gameplay</title><style>body{{margin:0;background:#0b2028;color:#f4eed8;font:16px system-ui;display:grid;place-items:center;min-height:100vh}}main{{max-width:1280px;width:100%}}video{{display:block;width:100%;max-height:90vh}}p{{margin:16px 24px;text-align:center;line-height:1.6}}a{{color:#ebc67d}}</style><main><video controls playsinline preload="metadata" src="peculiar-casebook-3d-gameplay.mp4"></video><p>{label} · First-case spoilers{full_link}<br><a href="./adventure.html">Play the adventure</a></p></main></html>''')
print(json.dumps(metadata,indent=2))
print(primary)
