"""Package the release without scratch frames, prior versions or personal saves."""
import json
import re
from pathlib import Path
from shutil import copytree, copyfile
from tempfile import TemporaryDirectory
from subprocess import run
from zipfile import ZipFile, ZIP_DEFLATED, ZIP_STORED
base=Path(__file__).resolve().parents[1]
version=json.loads((base/'package.json').read_text())['version']
output=base.parent/('peculiar-casebook-'+version+'.zip')
art=Path('artifacts/ember')
with TemporaryDirectory() as tmp:
    root=Path(tmp)/'peculiar-casebook'
    root.mkdir()
    def take(name):
        (root/name).parent.mkdir(parents=True, exist_ok=True)
        copyfile(base/name,root/name)
    def omit(directory,names):
        return [name for name in names if name.endswith('failure.png') or name in {'__pycache__','.DS_Store'}]
    for folder in ['src','public','docs','scripts','tests']:
        copytree(base/folder,root/folder,ignore=omit)
    for folder in ['qa-shipped','checks','scenes','shadow-check','art','harbor','lake','flight','ink','tools','wood']:
        source=art/folder
        copytree(base/source,root/source,ignore=omit)
    for name in ['qa-baseline/adventure-report.json','update.html','plan.html','Field-Guide.pdf','player-checks.json']:
        take(art/name)
    for name in ['preview.png','watch-ember.html','casebook-ember.mp4','video-metadata.json','validation.json',
                 'capture-report.json','captions.ass','frame-checks.json','player-checks.json','player-stream-checks.json']:
        take(art/'video'/name)
    for name in ['index.html','vite.config.js','package.json','package-lock.json','README.md','.gitignore',
                 'artifacts/qa/adventure-offline-report.json','artifacts/qa/adventure-offline.png','artifacts/qa/adventure-fallback.png']:
        take(name)
    for path in [*root.glob('artifacts/ember/**/report.json'),*root.glob('artifacts/ember/**/adventure-report.json'),
                 root/art/'checks/directory.json',root/art/'checks/portable.json',root/art/'player-checks.json',
                 root/'artifacts/qa/adventure-offline-report.json']:
        report=json.loads(path.read_text())
        assert not report.get('failure') and not report.get('errors') and not report.get('issues'),path
    assert len(json.loads((root/art/'qa-shipped/adventure-report.json').read_text())['checks'])>=84
    assert json.loads((root/art/'video/validation.json').read_text())['decode']=='passed'
    assert all(r['maxDelta']==0 for r in json.loads((root/art/'shadow-check/shadow-comparison.json').read_text())['reports'])
    copytree(base/'dist',root/'dist',ignore=lambda directory,names:[name for name in names if name in ('review.html','tide.html','changes.html') or name.startswith('watch') or name.endswith('.mp4')])
    run(['node','scripts/finalize-build.mjs'],cwd=root,check=True)
    run(['node','scripts/build-sw.mjs'],cwd=root,check=True)
    worker=(root/'dist/sw.js').read_text()
    urls=json.loads(re.search(r'const FILES = (\[.*?\]);',worker)[1])
    assert all((root/'dist'/url).exists() for url in urls)
    with ZipFile(output,'w',compression=ZIP_DEFLATED) as archive:
        for path in sorted(root.rglob('*')):
            if path.is_file():
                archive.write(path,path.relative_to(tmp),compress_type=ZIP_STORED if path.suffix in ['.mp4','.png','.woff2'] else ZIP_DEFLATED)
    with ZipFile(output) as archive:
        assert archive.testzip() is None
        print('Verified',len(archive.infolist()),'files',output.stat().st_size,'bytes')
        for path in ['dist/'+n for n in ['ember.html','wood.html','ink.html','pip.html','update.html','plan.html','Field-Guide.pdf','watch-ember.html','casebook-ember.mp4']]+[str(f.relative_to(base)) for f in (base/'dist/assets').iterdir()]:
            assert archive.read('peculiar-casebook/'+path)==(base/path).read_bytes()
        print(output)
