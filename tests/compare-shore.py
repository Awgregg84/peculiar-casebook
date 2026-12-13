"""Check for abrupt changes in a patch of grass during a matched camera pan."""
import json
from pathlib import Path
from statistics import median
from PIL import Image

folder = Path('artifacts/polished-video')
sources = {
    'initialArtPass': folder / 'attempts/before-grass-fix/frames',
    'finalShore': folder / 'frames'
}
report = {}
for version, path in sources.items():
    values = []
    for frame in range(40, 66):
        with Image.open(path / f'{frame:06d}.png') as image:
            assert image.size == (1024, 768)
            data = image.load()
            values.append([median(data[x, y][channel] for y in range(462,493) for x in range(350,390)) for channel in range(3)])
    deltas = [max(abs(a - b) for a, b in zip(before, after)) for before, after in zip(values, values[1:])]
    report[version] = dict(maxChange=max(deltas), flashes=sum(d >= 16 for d in deltas), values=values)
    print(version, 'peak change', max(deltas), 'flashes', report[version]['flashes'], 'of', len(deltas))
Path('artifacts/review/shore.json').write_text(json.dumps(report))
assert report['finalShore']['flashes'] == 0
