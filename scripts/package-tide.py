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
    for folder in ['qa-shipped','radio-layout','checks','touch','scenes','initial-renderer','shadow-check']:
        source=Path('artifacts/tide')/folder
        copytree(base/source, root/source)
    for name in ['lamp-results.json','player-checks.json','tide.html','video/casebook-tide.mp4','video/watch-tide.html','video/video-metadata.json','video/validation.json','video/capture-report.json','video/captions.ass']:
        take(Path('artifacts/tide')/name)
    for name in ['index.html','vite.config.js','package.json','package-lock.json','README.md','.gitignore','artifacts/qa/adventure-offline-report.json','artifacts/qa/adventure-offline.png','artifacts/qa/adventure-fallback.png']:
        take(name)
    # Copy compiled game assets. Rebuild the service worker for this media set.
    copytree(base/'dist',root/'dist',ignore=lambda directory,names:[name for name in names if name=='review.html' or name.startswith('watch') or name.endswith('.mp4')])
    run(['node','scripts/finalize-build.mjs'],cwd=root,check=True)
    run(['node','scripts/build-sw.mjs'],cwd=root,check=True)
    worker=(root/'dist/sw.js').read_text()
    urls=json.loads(re.search(r'const FILES = (\[.*?\]);',worker)[1])
    assert all((root/'dist'/url).exists() for url in urls)
    for path in ['artifacts/tide/qa-shipped/adventure-report.json','artifacts/tide/checks/activities.json','artifacts/tide/touch/touch-checks.json','artifacts/qa/adventure-offline-report.json','artifacts/tide/player-checks.json']:
        report=json.loads((root/path).read_text())
        assert not report.get('failure') and not report.get('errors') and not report.get('issues'),path
    with ZipFile(output,'w',compression=ZIP_DEFLATED) as archive:
        for path in sorted(root.rglob('*')):
            if path.is_file():
                archive.write(path,path.relative_to(tmp),compress_type=ZIP_STORED if path.suffix in ['.mp4','.png','.woff2'] else ZIP_DEFLATED)
    with ZipFile(output) as archive:
        assert archive.testzip() is None
        print('Verified', len(archive.infolist()),'files', output.stat().st_size, 'bytes')
        for path in ['dist/sail.html','dist/tide.html','dist/watch-tide.html','dist/casebook-tide.mp4']+[str(f.relative_to(base)) for f in (base/'dist/assets').iterdir()]:
            assert archive.read('peculiar-casebook/'+path)==(base/path).read_bytes()
        print(output)
