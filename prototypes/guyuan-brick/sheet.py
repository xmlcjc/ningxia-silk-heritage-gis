"""Two annotated plates of the actual renders, for the exhibition and handout."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

folder = Path(__file__).resolve().parent
dest = folder.parent.parent / 'outputs' / 'guyuan-brick'
paper, ink, red, quiet = '#f8f4eb', '#382f26', '#993c25', '#6c5c49'

def font(size, file='msyh.ttc'):
    return ImageFont.truetype('C:/Windows/Fonts/' + file, size)

def text(x,y,string,size,colour=ink,style='body',anchor='lm'):
    face = {'body':'msyh.ttc', 'title':'simsun.ttc', 'number':'georgiai.ttf'}[style]
    draw.text((x,y),string,font=font(size,face),fill=colour,anchor=anchor,
              stroke_width=int(style=='title'))

def paste(key,x,y,w):
    image=Image.open(folder/'plates'/(key+'.webp')).convert('RGBA')
    image=image.resize((w,round(w*2/3)),Image.Resampling.LANCZOS)
    out.paste(image,(x,y),image)

def heading(title,subtitle):
    draw.rectangle((66,47,74,109),fill=red)
    text(102,78,title,54,ink,'title')
    text(1838,80,subtitle,28,red,anchor='rm')
    draw.line((66,139,1838,139),fill='#c4b39e',width=2)

out=Image.new('RGB',(1904,1502),paper)
draw=ImageDraw.Draw(out)
heading('固原砖雕   /   缠枝牡丹','在烧好的青砖上雕花   ·   刻活工艺示意')
items=[
    ('mould','和泥制坯','把泥压入木模，刮平后脱模晾干'),
    ('kiln','入窑焙烧','将晾干的砖坯烧成青砖'),
    ('polish','选砖打磨','挑出棱角齐整的砖，磨平砖面'),
    ('ink','构图','在中心砖上描出牡丹花稿'),
    ('rough','打坯','沿轮廓凿去余料，留出花朵大形'),
    ('ground','起底','凿低花瓣间的空地，托出花形'),
    ('fine','细刻','顺着瓣缘刻出转折，修细花蕊'),
    ('hero','修整拼装','将九块砖上的枝叶与回纹对齐'),
    ('fit','对准壁心','让砖雕四边对准影壁上的凹槽'),
    ('wall','嵌入影壁','把拼好的牡丹嵌在影壁中央'),
    ('gate','站在院门口','推开院门，迎面就能看见牡丹'),
    ('yard','绕过影壁','沿着两侧石径走进三合院')]
for i,(image,title,copy) in enumerate(items):
    x=66+(i%4)*450
    y=171+(i//4)*441
    if i in (4,8):
        draw.line((66,y-20,1838,y-20),fill='#d4c6b4',width=1)
    paste(image,x,y,422)
    text(x+14,y+316,f'{i+1:02}',28,red,'number')
    text(x+73,y+316,title,34,ink,'title')
    text(x+14,y+372,copy,23,quiet)
out.save(dest/'stages.jpg',quality=95,subsampling=0)

out=Image.new('RGB',(1904,1110),paper)
draw=ImageDraw.Draw(out)
heading('固原砖雕装在哪里？','缠枝牡丹   /   三合院影壁示意')
paste('wall',66,176,536)
text(68,572,'近看，九块青砖嵌在影壁中央。',26,ink)
paste('gate',66,643,536)
text(68,1041,'退到门外，透过院门就能看到牡丹。',26,ink)
draw.line((643,178,643,1056),fill='#c4b39e',width=2)
paste('yard',667,180,1224)
# Use the vertical and horizontal coordinates projected by the aerial camera.
for name,x,y,label_x,label_y in [('正房',.475,.34,873,289),('石径',.541,.67,891,870),
                               ('院门',.691,.61,1745,877),('影壁',.614,.59,1723,443)]:
    x,y=round(667+1224*x),round(180+816*y)
    color=red if name=='影壁' else ink
    elbow=label_x+(-96 if label_x>x else 96)
    points=[(x,y),(elbow,label_y),(label_x,label_y)]
    draw.line(points,fill=paper,width=7)
    draw.line(points,fill=color,width=3)
    draw.ellipse((x-9,y-9,x+9,y+9),fill=color,outline=paper,width=3)
    draw.rounded_rectangle((label_x-60,label_y-29,label_x+60,label_y+29),radius=7,fill=color,outline=paper,width=2)
    text(label_x,label_y-1,name,29,paper,'body','mm')
text(1275,1040,'从院门进来，沿影壁两侧的石径绕行，便到了正房前。',28,ink,anchor='mm')
out.save(dest/'location.jpg',quality=96,subsampling=0)
