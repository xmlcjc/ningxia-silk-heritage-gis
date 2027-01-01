"""Generate tileable hide, wood and cord maps used by both the viewer and GLB."""
from pathlib import Path
import numpy as np
from PIL import Image
rng=np.random.default_rng(295)
out=Path(__file__).parent/'textures'
out.mkdir(exist_ok=True)
def grid(w,h):
    global W,H,x,y
    W,H=w,h
    y,x=np.mgrid[:h,:w]
    x=x.astype(float)/w
    y=y.astype(float)/h

def noise(w,h=None):
    if h is None: h=w
    v=rng.normal(size=(h,w))
    def smooth(t): return t*t*(3-2*t)
    i,j=(x*w).astype(int),(y*h).astype(int)
    a,b=smooth(x*w-i),smooth(y*h-j)
    return ((1-a)*v[j,i]+a*v[j,(i+1)%w])*(1-b)+((1-a)*v[(j+1)%h,i]+a*v[(j+1)%h,(i+1)%w])*b

def write(name,col,height,kx,ky):
    color=np.clip(np.stack(col,axis=-1),0,255).astype('uint8')
    Image.fromarray(color).save(out/(name+'.jpg'),quality=92,subsampling=0)
    grad=lambda a: np.roll(height,1,a)-np.roll(height,-1,a)
    n=np.stack((grad(1)*kx,-grad(0)*ky,np.ones_like(x)),axis=-1)
    n=n/np.linalg.norm(n,axis=2,keepdims=True)
    Image.fromarray(np.clip(127.5+n*127.5,0,255).astype('uint8')).save(out/(name+'-n.jpg'),quality=89,subsampling=0)

grid(768,768)
m=noise(4)*.67+noise(8)*.4+noise(15)*.28+noise(36)*.18
f=noise(76)*.55+noise(199)*.34+noise(362)*.26
grain=noise(460)
pores=np.maximum(-grain-1.15,0)
fine=abs(noise(96,82)+.26*noise(330))
folds=np.exp(-fine*6)*np.clip(noise(18)+.5,0,1)
stain=np.clip((-m-.42)*.89,0,1)
t=14*m+8*f+4*grain-23*pores-10*folds-10*stain
write('hide',[201+t,119+t*1.01-5*stain,63+t*.69-3*stain],m*2+f*.5+grain*.17-.85*pores-.36*folds,.175,.175)
grid(1536,512)
tau=2*np.pi
s=noise(7,23)
c=noise(6,67)
phase=y+.014*noise(4,8)+.006*noise(8,15)+.0018*c
knots=0
for k in range(12):
    u,v=rng.random(2)
    dx=(x-u+.5)%1-.5
    dy=(y-v+.5)%1-.5
    d=(dx*dx*1.8+dy*dy)**.5
    phase+=dy*np.exp(-d*d*520)*1.8
    knots+=np.exp(-d*d*2400)*(1+.3*np.sin(d*540))
ring=(.5+.5*np.cos(phase*65*tau))**5
fiber=noise(15,344)*.65+noise(5,470)*.4+noise(120,430)*.2
splits=np.maximum(0,-1.28-fiber)
t=12*s+10*c-26*ring+15*fiber-67*knots-36*splits+noise(7,125)*8+noise(430,460)*5
write('wood',[203+t,167+t*.98,123+t*.84],s*.4-ring*.24+fiber*.37-splits*.67-knots,.16,.16)
grid(256,128)
a=.5+.5*np.sin(tau*(x*7-y*3)+noise(17)*.22)
f=noise(124,84)
t=23*a+7*f-33*(1-a)**7+6*noise(32)
write('twine',[216+t,184+t*.94,129+t*.76],a+.085*f,.96,1.1)
