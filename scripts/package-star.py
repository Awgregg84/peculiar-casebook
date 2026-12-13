"""Assemble the current game, source, video and review without recording scratch frames."""
import json
import re
from pathlib import Path
from shutil import copytree, copyfile
from tempfile import TemporaryDirectory
from subprocess import run
from zipfile import ZipFile, ZIP_DEFLATED, ZIP_STORED
base=Path(__file__).resolve().parents[1]
version=json.loads((base / 'package.json').read_text())['version']
output=base.parent / ('peculiar-casebook-'+version+'.zip')
with TemporaryDirectory() as tmp:
    root=Path(tmp)/'peculiar-casebook'
    root.mkdir()
    def take(name):
        (root/name).parent.mkdir(parents=True, exist_ok=True)
        copyfile(base/name,root/name)
    for folder in ['src','public','docs','scripts','tests']:
        copytree(base/folder,root/folder)
    for folder in ['qa-shipped','island','checks','touch','scenes','shadow-check']:
        source=Path('artifacts/star')/folder
        copytree(base/source, root/source,ignore=lambda d,names:[name for name in names if name=="first.png" or name.startswith("before-") or name=="failure.png"])
    for name in ['explorer/report.json','explorer/canvas/report.json','explorer/webgl-lunch/report.json','explorer/webgl/before-lunch-fix.json','video/preview.png','player-checks.json','changes.html','video/casebook-star.mp4','video/watch-star.html','video/video-metadata.json','video/validation.json','video/capture-report.json','video/captions.ass']:
        take(Path('artifacts/star')/name)
    for name in ['index.html','vite.config.js','package.json','package-lock.json','README.md','.gitignore','artifacts/qa/adventure-offline-report.json','artifacts/qa/adventure-offline.png','artifacts/qa/adventure-fallback.png']:
        take(name)
    # Copy compiled game assets. Rebuild the service worker for this media set.
    copytree(base/'dist',root/'dist',ignore=lambda directory,names:[name for name in names if name in ('review.html','tide.html') or name.startswith('watch') or name.endswith('.mp4')])
    run(['node','scripts/finalize-build.mjs'],cwd=root,check=True)
    run(['node','scripts/build-sw.mjs'],cwd=root,check=True)
    worker=(root/'dist/sw.js').read_text()
    urls=json.loads(re.search(r'const FILES = (\[.*?\]);',worker)[1])
    assert all((root/'dist'/url).exists() for url in urls)
    take('artifacts/star/qa-baseline/adventure-report.json')
    for path in ['artifacts/star/island/report.json','artifacts/star/checks/portable.json','artifacts/star/qa-shipped/adventure-report.json','artifacts/star/checks/activities.json','artifacts/star/touch/touch-checks.json','artifacts/qa/adventure-offline-report.json','artifacts/star/player-checks.json']:
        report=json.loads((root/path).read_text())
        assert not report.get('failure') and not report.get('errors') and not report.get('issues'),path
    assert json.loads((root/'artifacts/star/video/validation.json').read_text())['decode']=='passed'
    assert all(r['changed']==0 for r in json.loads((root/'artifacts/star/shadow-check/shadow-comparison.json').read_text())['reports'])
    with ZipFile(output,'w',compression=ZIP_DEFLATED) as archive:
        for path in sorted(root.rglob('*')):
            if path.is_file():
                archive.write(path,path.relative_to(tmp),compress_type=ZIP_STORED if path.suffix in ['.mp4','.png','.woff2'] else ZIP_DEFLATED)
    with ZipFile(output) as archive:
        assert archive.testzip() is None
        print('Verified', len(archive.infolist()),'files', output.stat().st_size, 'bytes')
        for path in ['dist/star.html','dist/pip.html','dist/changes.html','dist/watch-star.html','dist/casebook-star.mp4']+[str(f.relative_to(base)) for f in (base/'dist/assets').iterdir()]:
            assert archive.read('peculiar-casebook/'+path)==(base/path).read_bytes()
        print(output)
