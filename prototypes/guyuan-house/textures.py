"""Generate tileable material samples used by the model and GLB."""
from pathlib import Path
from PIL import Image, ImageDraw
import numpy as np
from scipy.ndimage import map_coordinates

out = Path(__file__).parent / 'textures'
out.mkdir(exist_ok=True)
rng = np.random.default_rng(23607)
n = 512
v, u = np.mgrid[:n, :n] / n


def noise(y, x=None, warp=0):
    x = x or y
    return map_coordinates(rng.normal(size=(y, x)), [(v+warp)*y, u*x], mode='grid-wrap')


def save(name, layer, tone):
    d = 228 + layer
    rgb = np.stack([d+tone, d, d-tone*1.4], axis=-1)
    Image.fromarray(np.uint8(rgb.clip(5, 255))).save(out / (name + '.jpg'), quality=91, subsampling=0)


grain = noise(512)
pits = rng.random((n, n))
fibre = Image.new('L', (n, n), 128)
brush = ImageDraw.Draw(fibre)
for i in range(3600):
    x, y = rng.integers(0, n, 2)
    angle = rng.uniform(-1.45, 1.45)
    a, b = rng.uniform(1, 10) * np.array([np.cos(angle), np.sin(angle)])
    brush.line((x, y, x+a, y+b), int(rng.choice([49, 79, 180, 236])), 1)
save('loess', 7*noise(5)+8*noise(31)+9*noise(128)+14*grain-60*(pits<.023)
     + .56*(np.asarray(fibre, float)-128), noise(14)*4)
save('stone', 12*noise(6)+8*noise(20)+10*noise(120)+14*grain-49*(pits<.042), noise(8)*5)
warp = .013*noise(4, 5)+.003*noise(9, 11)
wood = 10*noise(16, 3, warp)+11*noise(120, 6, warp)+13*noise(380, 16, warp)
wood += 7*np.sin((v+warp)*np.pi*90) + 8*grain
save('wood', wood, .10*wood)
