"""Original peony scroll. Units are drawing coordinates, not measured dimensions."""
from pathlib import Path
import numpy as np
import cv2 as cv
from PIL import Image

here = Path(__file__).resolve().parent
rng = np.random.default_rng(14018)
S = 2
W,H = 900*S,600*S
Y,X = np.mgrid[:H,:W].astype('f')/S + .5/S
X -= 450
Y -= 300
relief = np.zeros_like(X)
clip = lambda v: np.clip(v,0,1)
def smooth(a,b,v):
    t = clip((v-a)/(b-a))
    return t*t*(3-2*t)
def noise(size):
    return cv.resize(rng.normal(size=(max(2,round(H/size)),max(2,round(W/size)))).astype('f'), (W,H), interpolation=cv.INTER_CUBIC)
def region(x,y,r):
    sl = np.s_[max(0,int((300+y-r)*S)):int((300+y+r)*S)+1,max(0,int((450+x-r)*S)):int((450+x+r)*S)+1]
    return X[sl]-x,Y[sl]-y,relief[sl]
def lay(base,h,cover=None):
    if cover is None:
        np.maximum(h,base,out=base)
    else:
        base += clip(cover)*(np.maximum(h,base*.66)-base)
def bead(x,y,r,level,d):
    a,b,z = region(x,y,r+1)
    v = np.hypot(a,b)/r
    lay(z,(level+d*np.sqrt(clip(1-v*v)))*smooth(1,.85,v))

# Carved stems follow cubic Bezier paths. The outer bead and the centre channel
# run along each stem, including around the tight turns at a volute's end.
def twig(points,r=10,end=2,h=10):
    p=np.array(points,dtype='f')
    pts=[]
    for j in range(0,len(p)-1,3):
        t=np.linspace(0,1,90)[:,None]
        pts.append(((1-t)**3*p[j]+3*t*(1-t)**2*p[j+1]+3*t*t*(1-t)*p[j+2]+t**3*p[j+3]))
    a=np.vstack(pts)
    dist=np.r_[0,np.cumsum(np.hypot(*np.diff(a,axis=0).T))]
    for i in np.arange(0,dist[-1],.75):
        x,y=[np.interp(i,dist,c) for c in a.T]
        rad=r+(end-r)*i/dist[-1]
        dx,dy,z=region(x,y,rad+2)
        v=np.hypot(dx,dy)/rad
        lay(z,h*(1-i/dist[-1]*.35)*(.35+.65*np.sqrt(clip(1-v*v)))*smooth(1,.83,v))
    bead(*a[-1],end*1.5,h*.5,3)

def leaf(x,y,u,v,width,bend=0,level=16,veins=6):
    length=np.hypot(u-x,v-y)
    a,b,z=region((x+u)/2,(y+v)/2,length*.55+abs(bend)+width+2)
    s=clip((a*(u-x)+b*(v-y))/length**2+.5)
    t=(b*(u-x)-a*(v-y))/length-bend*np.sin(s*np.pi)
    mid=np.sin(s*np.pi)
    w=width*mid**.84*(.82+.29*s)
    w*=1+.09*np.sin((s*veins+.14)*2*np.pi+.64*np.sign(t))*mid
    q=t/np.maximum(.01,w)
    f=abs(q)
    # V-cut branching veins with a raised spine and curled margin.
    vein=(s-.07*np.sign(t)-.115*f-.035*f*f)*veins
    channel=clip(1-abs(vein-np.round(vein))*6.5)
    cut=channel*2.95*smooth(.09,.23,f)*smooth(.95,.64,f)*mid
    h=level*(.56+.49*mid)*(.77+.27*(1-f)+.09*np.sin(q*4.4+s*3.2))
    h+=2.85*np.exp(-95*q*q)-1.75*np.exp(-220*(f-.16)**2)+2.3*np.exp(-52*(f-.82)**2)-cut
    lay(z,h, smooth(0,2.15,w-abs(t)))

def bloom(cx,cy,r,angle,small=False):
    # Each whorl lies above the previous one. Petals have an uneven scalloped
    # lip, a concave bowl, and shallow radiating tool cuts toward their roots.
    for ring,(count,scale,lo,base,rise) in enumerate([
            (10,1,.48,6,12),(9,.78,.32,12,13),(7,.545,.18,20,10),(6,.36,.05,25,8)]):
        if small and ring==3: break
        for j in range(count):
            phi=(j+.47*(ring%2))*2*np.pi/count+angle+ring*.162+rng.uniform(-.043,.043)
            L=r*scale*rng.uniform(.936,1.045)
            sin,cos=np.sin(phi),np.cos(phi)
            a,b,z=region(cx+cos*L*.62,cy+sin*L*.62,L*.72+3)
            s=(a*cos+b*sin)/L+.62
            t=(b*cos-a*sin)/L
            # Slightly swept petals overlap tangentially.
            t-=.12*(s-.32)+.04*np.sin(5*s+j)
            w=(np.pi/count)*1.22
            q=t/w
            start=lo/scale-.16
            cap=1-.20*q*q-.051*np.cos(8*q+phi*2)-.028*np.cos(16*q+j)-.015*np.cos(24*q)
            k=clip((s-start)/np.maximum(.19,cap-start))
            edge=np.minimum((cap-s)*.95, (np.sin(k*2.18)**.64*(.96+.035*np.sin(11*s+j))-abs(q))*w)
            dist=L*np.minimum(edge,s-start)
            f=clip(abs(q)/np.maximum(.03,np.sin(k*2.18)**.64))
            rays=(q/(.34+.66*k)+np.sin(s*5+phi)*.1)*np.pi
            h=base+rise*(.12+.76*k+.19*np.sin(q*3.5+phi)+.18*f)
            h+=3.15*np.exp(-((cap-s-.06)/.065)**2)-2.6*np.exp(-((cap-s-.128)/.026)**2)
            h-=(2.65*np.cos(rays*4)**12+1.05*np.cos(rays*8)**8)*smooth(.91,.38,k)
            h-=2.3*smooth(.67,1,f)
            h*=.79 if small else 1
            # Bevel the perimeter before laying it into the previous whorl.
            h-=6.7*smooth(4.5,0,dist)
            z*=1-.39*np.exp(-((dist-.18)/1.24)**2)*smooth(.25,.60,k)
            lay(z,h,smooth(0,1.8 if small else 2.85,dist))
    k=.72 if small else 1
    bead(cx,cy,r*.23,22*k,9*k)
    for j in range(23 if not small else 13):
        phi=j*2.39996
        d=r*.214*np.sqrt((j+1)/(23 if not small else 13))
        bead(cx+d*np.cos(phi),cy+d*np.sin(phi),r*(.043 if small else .033),28*k,(6+rng.random()*3)*k)

# Bilateral stems, scrolling tips, paired leaves and lateral flowers.
for side in (-1,1):
    def vine(path,*args):
        twig([(x*side,y) for x,y in path],*args)
    def blade(x,y,u,v,w,bend=0,h=15,n=6):
        leaf(x*side,y,u*side,v,w,side*bend,h,n)
    vine([(0,97),(44,215),(155,229),(245,143),(365,29),(378,-125),(245,-117),(159,-110),(170,9),(239,7)],11,4,13)
    vine([(119,196),(229,202),(239,85),(162,87),(106,88),(109,157),(149,156),(172,156),(172,128),(156,127)],7,4,11)
    vine([(228,154),(290,80),(382,99),(371,169),(362,226),(280,213),(295,168),(301,151),(325,150),(326,169)],8,4.5,13)
    vine([(333,-42),(343,-143),(259,-187),(170,-153),(119,-134),(127,-61),(169,-75),(192,-83),(179,-111),(164,-98)],9,3.9,13)
    vine([(93,-90),(185,-181),(64,-228),(37,-167),(23,-129),(85,-122),(80,-158)],7.5,5,12)
    vine([(286,-130),(339,-93),(391,-155),(362,-193),(329,-234),(278,-191),(309,-164),(325,-151),(346,-176),(324,-181)],7,4,10)
    vine([(347,116),(394,71),(327,26),(358,-17)],5,3,9)
    vine([(268,-33),(237,78),(162,43),(175,-15),(180,-42),(201,-45),(208,-25)],6,3,10)
    for spec in [
        (27,139,13,221,17,10,15),(45,157,105,222,17,8,17),(66,171,38,114,15,-6),
        (97,186,102,99,17,-10,16),(127,187,221,144,16,8),(151,190,256,218,22,-9),
        (205,175,276,133,16,-4),(217,165,300,214,18,11),(256,126,337,97,17,-5),
        (287,90,375,19,18,-13),(319,48,367,-66,18,-7),(318,29,240,104,23,8,17),
        (285,46,193,80,18,2),(265,45,200,15,16,-13),(216,40,121,2,19,5,16),
        (180,37,108,92,16,4),(164,-61,111,-114,15,-6),(183,-127,107,-201,20,12),
        (192,-149,245,-221,19,-10,16),(227,-163,309,-214,14,3),(276,-147,206,-92,13,6,17),
        (152,-144,123,-45,13,-12),(84,-189,11,-221,14,-6),(334,-97,374,-133,12,-2),
        (59,-102,19,-186,13,-10),(297,130,262,191,11,5),(368,174,349,219,9,3),
    ]: blade(*spec)
    bloom(side*261,-40,71,.18*side,True)
bloom(0,-1,132,.12)


# A stepped moulding, continuous key fret and carved studs at the mitres.
dist=np.minimum(450-abs(X),300-abs(Y))
relief*=smooth(57,63,dist)
profile=np.interp(dist,[0,1,4,7,9,11,14,15,38,40,41,44,46,48,49,53,56,59,61],
    [14,16,21,21,19,10,16,9,9,15,13,20,21,17,9,14,11,1,0]).astype('f')
lay(relief,profile)
fret=np.zeros((H,W),'uint8')
def line(pts):
    cv.polylines(fret,[np.round(np.asarray(pts)*S).astype('int32')],False,255,1)
for k in range(2):
    for w,h,swap in [(900,600,False),(600,900,True)]:
        for j in range(45,w-45,30):
            key=[(0,36),(25,36),(25,17),(7,17),(7,28),(17,28),(17,25)]
            p=[(j+x,h-y if k else y) for x,y in key]
            line([(y,x) for x,y in p] if swap else p)
d=cv.distanceTransform(255-fret,cv.DIST_L2,5)/S
lay(relief,(9+10*smooth(3.05,1.25,d))*(d<3.1))
for x in (-423,423):
    for y in (-273,273):
        bead(x,y,17,12,9)
        for j in range(8):
            bead(x+11*np.cos(j*np.pi/4),y+11*np.sin(j*np.pi/4),4.85,18,8)
        bead(x,y,6,19,10)

# Fine granular pores, small firing variations, and tool-worn edges.
fracture=noise(11)*.38+noise(3)*.18
relief=cv.remap(relief, (X+450)*S-.5+fracture, (Y+300)*S-.5+noise(6)*.37,cv.INTER_LINEAR,borderMode=cv.BORDER_REPLICATE)
def blur(a,s):return cv.GaussianBlur(a,(0,0),s*S)
relief=blur(relief,.63)
pores=np.maximum(0,noise(3)-1.25)**1.45
grain=noise(1)*.76+noise(4)*.39+noise(12)*.22
wear=noise(44)*.13+noise(5)*.10+grain*.107-np.minimum(1.25,.74*pores)
relief+=wear
def ao(h):
    # Multi-scale concavity and a short horizon toward the key light.
    shade=np.zeros_like(h)
    for rad,amp in [(1.7,.078),(5,.046),(15,.021)]:
        shade+=np.maximum(blur(h,rad)-h,0)*amp
    shadow=np.zeros_like(h)
    for step in (2,4,7,10,14,19,25,32,42):
        off=int(step*S)
        pen=blur(h,.18*step)
        d=cv.warpAffine(pen,np.float32([[1,0,off*.78],[0,1,off*.65]]),(h.shape[1],h.shape[0]),borderMode=cv.BORDER_REPLICATE)
        shadow=np.maximum(shadow,(d-h-step*.77)/(step*.32+3))
    return np.clip(1-.63*(1-np.exp(-shade*1.56))-.22*clip(shadow),.26,1)
def packed(h,occlusion=None):
    # R height, G angular occlusion, B unused. 40 units of total cutting depth.
    lit=ao(h)*(.71+.29*smooth(-1,16,h)) if occlusion is None else occlusion
    return np.dstack([clip((h+2)/40),lit,np.zeros_like(h)])
def png(name,a):
    Image.fromarray(np.round(255*clip(a)).astype('uint8')).save(here/(name+'.png'),optimize=True)
def small(a):return cv.resize(a,None,fx=.5,fy=.5,interpolation=cv.INTER_AREA)
final=packed(relief)
png('panel',small(final))
# Stock is removed monotonically. Coarse cuts keep a margin around fine details.
roi=np.s_[200*S:400*S,300*S:600*S]
piece=relief[roi]
chisel=cv.getStructuringElement(cv.MORPH_ELLIPSE,(19,19))
mid=np.maximum(piece,blur(cv.dilate(piece,cv.getStructuringElement(cv.MORPH_ELLIPSE,(8,8))),1.14)*1.01+1.8)
mid=np.minimum(37.6,mid)
rough=np.maximum(mid,cv.dilate(cv.resize(cv.resize(mid,(55,37)),(300*S,200*S),interpolation=cv.INTER_NEAREST),chisel))
rough=np.minimum(37.6,rough*.56+16+wear[roi]*1.23)
rough=np.maximum(rough,mid)
# Ink drawing follows ridges and the main outlines.
ink=cv.Canny(np.uint8(np.clip(blur(piece,1.85)*6,0,255)),36,64)
ink=blur(cv.dilate(ink,np.ones((2,2),'uint8')).astype('f')/255,.48)
png('stages',np.concatenate([np.dstack([.993+.006*wear[roi],np.ones_like(ink),ink]),packed(rough),packed(mid),final[roi]]))
# Grayscale fired clay grain map for all surfaces. 
tone=142+noise(132)*5+noise(29)*3+grain*9+wear*16-12*pores
Image.fromarray(np.uint8(np.clip(tone,45,206))).save(here/'clay.jpg',quality=90)
# Diagnostic orthographic relief proof.
dy,dx=np.gradient(relief*S)
diffuse=(.72*dx+.6*dy+.79)/np.sqrt(dx*dx+dy*dy+1)
shading=(.51+.77*np.maximum(0,diffuse))*final[:,:,1]
rgb=tone[:,:,None]*shading[:,:,None]*np.array([.91,.97,1.])
Image.fromarray(np.uint8(np.clip(rgb,0,255))).resize((1200,800),Image.Resampling.LANCZOS).save(here/'../../temp/brick-proof.jpg',quality=95)
print('Range',relief.min(),relief.max(),'drawn contours',np.round(ink.mean(),3),'contact shadows',np.round(final[:,:,1].mean(),3))


