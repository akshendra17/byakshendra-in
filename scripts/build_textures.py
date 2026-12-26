"""Build the street's masonry set from Poly Haven CC0 scans.

Each diffuse map is divided by its own mean colour, so it carries only surface
detail. The final colour then comes from the tint set in code. Output is WebP,
1024px for diffuse and 512px for normal and roughness.
Run: python3 scripts/build_textures.py  (needs Pillow and numpy)
"""
import io, json, os, urllib.request
import numpy as np
from PIL import Image

OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'textures', 'street')
SETS = {'brick': 'red_brick', 'ashlar': 'sandstone_blocks_08', 'plain': 'concrete_wall_008', 'asphalt': 'asphalt_02'}
MEAN = 0.72  # sRGB mean of every neutralised diffuse; code divides tints by it


def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'byakshendra-street'})
    return urllib.request.urlopen(req).read()


os.makedirs(OUT, exist_ok=True)
for name, asset in SETS.items():
    files = json.loads(get(f'https://api.polyhaven.com/files/{asset}'))
    info = json.loads(get(f'https://api.polyhaven.com/info/{asset}'))
    key = {k.lower(): k for k in files}
    img = lambda k: Image.open(io.BytesIO(get(files[key[k]]['1k']['jpg']['url']))).convert('RGB')
    a = np.asarray(img('diffuse')).astype(np.float32) / 255
    a = np.clip(a / a.reshape(-1, 3).mean(0) * MEAN, 0, 1)
    Image.fromarray((a * 255).astype(np.uint8)).save(f'{OUT}/{name}.webp', quality=82)
    img('nor_gl').resize((512, 512), Image.LANCZOS).save(f'{OUT}/{name}_nor.webp', quality=88)
    if name == 'asphalt':
        img('rough').resize((512, 512), Image.LANCZOS).save(f'{OUT}/{name}_rough.webp', quality=80)
    print(name, asset, 'size mm', info.get('dimensions'))
moon = Image.open(os.path.join(OUT, '..', 'moon', 'diff.jpg')) if os.path.exists(os.path.join(OUT, '..', 'moon', 'diff.jpg')) else None
if moon:
    moon.convert('RGB').resize((512, 512), Image.LANCZOS).save(f'{OUT}/moon.webp', quality=80)
