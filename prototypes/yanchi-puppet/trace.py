"""Extract articulated leather from the archive's two catalogue plates.
Coordinates below are in the original photos. Mirroring faces both rigs right.
Obscured pivots are rounded off with small tabs, never sampled from the backdrop.
"""
from pathlib import Path
import cv2 as cv
import json
import numpy as np
import sys

folder = Path(sys.argv[1])
photos = Path(__file__).resolve().parents[2] / "public" / "heritage" / "06"
rival = sys.argv[2] == "xiji"

def read(key):
    return cv.imdecode(np.frombuffer((photos / key).read_bytes(), np.uint8), cv.IMREAD_COLOR)

main, other = read("04.jpg"), read("02.jpg")
assert main.shape[:2] == (1543,1196) and other.shape[:2] == (847,1130)
boxes = {}

def disk(radius):
    return cv.getStructuringElement(cv.MORPH_ELLIPSE,(radius*2+1,)*2)

def plate(key,box,region,pivot,end,span,wide,tabs,second=False):
    source = other if second else main
    ox,oy,w,h = box
    boxes[key] = {"box": box}
    x,y = pivot
    # Affine frame from the two observed hinges, with the long axis along +y.
    dx,dy = np.subtract(end,pivot)
    d = np.hypot(dx,dy)
    axis = np.array([dx,dy])/d
    basis = np.array([[-axis[1]*wide,axis[0]*wide],axis*span/d])
    matrix = np.column_stack((basis,-basis@pivot-[ox,oy]))*3
    mask = np.zeros(source.shape[:2],np.uint8)
    cv.fillPoly(mask,[np.int32(region)],255)
    # Suppress white page / grey studio background but preserve dyed leather.
    ink = source.min(2)<(163 if second else 211)
    mask[~ink]=0
    size=(3*w,3*h)
    im = cv.warpAffine(source,matrix,size,flags=cv.INTER_CUBIC)
    mask = cv.warpAffine(mask,matrix,size)
    mask = cv.morphologyEx(np.uint8(mask>110)*255,cv.MORPH_CLOSE,disk(3))
    face = None
    if key=='head' and not second:
        # Keep the crest and its pendant. The white scan loses the profile
        # between them and the neck. Join the drawn leather BEFORE tracing
        # the mesh so the cut, shadow, picking mask and painted skin agree.
        for a,b in [((779,116),(783,145)),((595,332),(629,320))]:
            pts = (matrix@np.float32([[*a,1],[*b,1]]).T).T.astype(int)
            cv.line(mask,tuple(pts[0]),tuple(pts[1]),255,4)
        profile=cv.imdecode(np.frombuffer(sys.stdin.buffer.read(),np.uint8),cv.IMREAD_UNCHANGED)
        # profile.svg spans x=550..735 and y=300..530 at 3 pixels per unit.
        transform=matrix@np.array([[1/3,0,550],[0,1/3,300],[0,0,1]])
        face=cv.warpAffine(profile,transform,size,flags=cv.INTER_AREA)
        mask[face[:,:,3]>=128]=255
    for tx,ty,r in tabs:
        cv.circle(mask,(round((tx-ox)*3),round((ty-oy)*3)),round(3*r),255,-1)
    mask = cv.morphologyEx(mask,cv.MORPH_CLOSE,disk(3))
    count,labels,stats,_=cv.connectedComponentsWithStats(mask)
    biggest=1+np.argmax(stats[1:,cv.CC_STAT_AREA])
    mask[labels!=biggest]=0
    # Small, disconnected scan specks do not become holes through the leather.
    contours,_=cv.findContours(mask,cv.RETR_LIST,cv.CHAIN_APPROX_SIMPLE)
    for contour in contours:
        if abs(cv.contourArea(contour)) < 27: cv.drawContours(mask,[contour],-1,255,-1)
    im=np.clip((im.astype(float)-16)*1.16+8,0,255)
    gray=im.mean(2,keepdims=True)
    im=np.clip(gray+(im-gray)*1.26,0,255)
    im[(im.min(2)>(170 if second else 201))|(im.max(2)<2)]=[34,55,112]
    if face is not None:
        # Composite after white-page suppression to preserve the light dyes.
        painted=face[:,:,3]>=128
        im[painted]=face[painted,:3]
    if rival and not second:
        # Shared cut patterns for the covered arms and legs, in a darker wash.
        im=im[:,:,[2,1,0]]*[.73,.94,.84]+[4,16,16]
    im[mask==0]=0
    cv.imencode('.png',np.dstack([im.astype(np.uint8),mask]))[1].tofile(str(folder/(key+'.png')))

if rival:
    plate('head',[-136,-227,246,278],[(814,80),(996,80),(991,344),(910,352),(868,327),(802,297)],
          (896,323),(896,423),86,.91,[(0,0,16)],True)
    plate('body',[-72,-205,144,232],[(850,303),(946,309),(955,457),(945,521),(810,516),(845,450),(851,370),(805,362)],
          (884,500),(884,600),96,1.18,[(0,-173,17),(0,0,23),(-32,-137,15),(32,-137,15)],True)
    plate('skirt',[-113,-34,220,176],[(816,467),(956,484),(969,623),(824,642),(832,580),(789,565)],
          (877,503),(877,603),94,1.05,[(0,0,19)],True)
else:
    plate('head',[-124,-254,222,354],[(550,24),(1000,24),(1000,750),(888,727),(832,622),(797,550),
        (749,537),(746,586),(671,562),(671,518),(548,493)],(720,552),(720,652),46,.47,[(0,0,13)])
    plate('body',[-66,-204,136,233],[(673,509),(772,518),(815,580),(842,690),(810,778),(820,829),
        (853,895),(769,939),(673,943),(636,918),(596,850),(669,842),(673,764),(657,689),(632,627)],
        (735,911),(735,1011),48,.55,[(0,0,23),(6,-173,16),(-32,-137,12),(32,-137,12)])
    plate('skirt',[-114,-32,201,147],[(623,872),(756,900),(839,886),(891,956),(969,1034),(895,1060),
        (891,1131),(782,1142),(614,1117),(607,980)],(737,914),(737,1014),46,.47,[(0,0,19)])

plate('upper',[-44,-27,89,149],[(619,539),(712,584),(753,675),(718,752),(639,807),(556,757),(588,663)],
      (677,624),(600,767),94,.51,[(0,0,19),(0,94,14)])
plate('lower',[-34,-23,69,142],[(562,709),(648,777),(572,832),(488,872),(451,830),(525,769)],
      (596,766),(482,842),98,.57,[(0,0,16),(0,98,12)])
plate('hand',[-25,-16,53,63],[(431,782),(479,797),(510,845),(480,878),(410,851),(411,812)],
      (480,839),(421,816),39,.5,[(0,0,12)])
plate('weapon',[-41,-25,83,227],[(170,540),(274,556),(513,797),(512,863),(481,871),(415,855),(418,821),(399,816),(171,638)],
      (471,841),(197,577),185,.47,[(0,0,14)])
plate('thigh',[-47,-22,94,171],[(649,889),(778,926),(832,1046),(748,1177),(643,1172),(616,1071)],
      (717,928),(703,1142),125,.47,[(0,0,21),(0,125,21)])
plate('shin',[-42,-20,86,159],[(647,1127),(763,1129),(748,1287),(721,1407),(591,1417)],
      (700,1154),(658,1392),119,.49,[(0,0,20),(0,119,17)])
plate('boot',[-32,-22,94,72],[(609,1354),(731,1366),(707,1461),(562,1486),(544,1427)],
      (661,1397),(661,1497),49,.54,[(0,0,14)])
print(json.dumps(boxes))
