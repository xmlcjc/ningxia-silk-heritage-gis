"""Seamless mineral and timber surfaces, generated from a fixed seed."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import map_coordinates, gaussian_filter

root = Path(__file__).parent / 'textures'
root.mkdir(exist_ok=True)
rng = np.random.default_rng(14035)
n = 768
v, u = np.mgrid[:n, :n] / n
def noise(y,x=None,a=u,b=v):
    x = x or y
    return map_coordinates(rng.normal(size=(y,x)), [b*y,a*x], mode='grid-wrap')

def save(name, field, tone=0):
    rgb = np.stack([field + tone, field, field - tone * 1.4],axis=2)
    Image.fromarray(np.uint8(rgb.clip(0,255))).save(root/(name+'.jpg'),quality=89,subsampling=0)

sand=noise(n)
pits=rng.random((n,n))
tint=noise(6,10)
w=u+.012*noise(4,7)+.003*noise(13,18)
b=v+.012*noise(3,6)+.002*noise(20)
strata=6*noise(38,3,u,b)+4*noise(130,6,u,b)+2*noise(280,8,u,b)
veins=np.maximum(0,noise(3,24,w)-1.1)**2
fines=12*sand+10*noise(220)+6*noise(70)-70*(pits<.027)+30*(pits>.984)
dirt=202+fines+strata+10*tint+8*noise(20,30,w)+6*noise(10,80,w)-19*veins
save('loess',dirt,3*tint)
save('cut',202+.6*fines+2*strata+7*tint+7*noise(11,2,u,b),tint*2+strata*.25)
save('stone',210+12*noise(11)+9*noise(31)+8*noise(120)+fines,noise(13)*4)
l=v+.011*noise(4,7)+.002*noise(16,8)
grain=15*noise(23,4,u,l)+14*noise(110,7,u,l)+11*noise(310,18,u,l)+10*np.sin(l*380)
save('wood',207+grain+7*sand,.11*grain)
r=Image.new('RGB',(768,768),(174,25,13))
d=ImageDraw.Draw(r)
d.rectangle([18,18,749,749],outline='#e7a749',width=8)
d.rectangle([35,35,732,732],outline='#e7a749',width=3)
for x in (66,701):
    for y in (66,701):
        d.polygon([(x-19,y),(x,y-19),(x+19,y),(x,y+19)],fill='#ffcc67')
# Centre the visible ink, independent of the typeface's side bearings.
ink=Image.new('L',r.size)
ImageDraw.Draw(ink).text((384,384),'福',font=ImageFont.truetype('simkai.ttf',660),fill=255,anchor='mm',stroke_width=3)
ink=ink.crop(ink.getbbox())
ink.thumbnail((532,532),Image.Resampling.LANCZOS)
mask=Image.new('L',r.size)
mask.paste(ink,((768-ink.width)//2,(768-ink.height)//2))
r.paste('#ffdf87',(0,0,768,768),mask.rotate(-45,resample=Image.Resampling.BICUBIC))
r.resize((512,512),Image.Resampling.LANCZOS).save(root/'fu.jpg',quality=96,subsampling=0)
