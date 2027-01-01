import { studio } from './studio.js'
import { smooth } from './terrain.js'

const shots=[
  [0,'选址','在黄土坡前标出窑口位置。'],
  [2,'整理崖面','削整坡脚，崖畔筑起挡水土墙。'],
  [5,'开挖洞室','看纵剖，拱顶下的洞室逐渐加深。'],
  [10,'砖石加固','从两侧砌起窑腿，砖券在拱顶合拢。'],
  [14,'院落布局','安上门窗，铺出通往窑口的小径。'],
  [17.1,'窑门贴福','两扇木门上，福字端正贴在门环上方。'],
  [18.8,'走进窑洞','窗边盘炕连灶，窑掌深处储粮。'],
  [21.5,'崖顶排水','土墙挡水，墙后浅沟向两侧分流。'],
  [23.35,'彭阳窑洞','沿着塬上的土路，回到柿树下的院子。']
]
const fps=24
async function record(){
  const viewport=document.createElement('canvas')
  const view=await studio(viewport,CAVE_ASSETS.maps)
  view.resize(1280,720)
  const canvas=document.createElement('canvas')
  canvas.width=1280
  canvas.height=720
  const ctx=canvas.getContext('2d')
  const bg=ctx.createLinearGradient(0,0,0,720)
  bg.addColorStop(0,'rgba(22,22,20,.55)')
  bg.addColorStop(.16,'rgba(22,22,20,0)')
  bg.addColorStop(.73,'rgba(22,17,12,0)')
  bg.addColorStop(1,'rgba(22,17,12,.88)')
  const count=25*fps
  for(let i=0;i<count;i++){
    const t=i/fps
    const index=shots.findLastIndex(([a])=>t>=a)
    const [,title,desc]=shots[index]
    const stage=smooth(2.06,4.84,t)+smooth(5.09,9.69,t)+smooth(10.12,13.84,t)+smooth(14.1,17,t)
    const angle=[.51-.1*t,.31-.08*(t-2),1.12+.055*(t-5),.25-.067*(t-10),-.018+.089*(t-14),.05-.035*(t-17.1),-.32+.21*(t-18.8),.14+.045*(t-21.5),.2+.058*(t-23.35)][index]
    const mode=['outside','outside','section','front','outside','front','inside','drainage','outside'][index]
    view.draw({stage,angle,mode,elevation:[.094,.094,.21,.053,.079,.043,-.207,1.16,.064][index],
      door:smooth(18.17,18.82,t)*(1-smooth(22,23.35,t)),panY:index===5?-1.06:0,
      zoom:index===5?2.41+.11*(t-17.1):index===1?1+.12*(t-2):index===4?1.39-.115*(t-14):1})
    ctx.drawImage(viewport,0,0)
    ctx.fillStyle=bg
    ctx.fillRect(0,0,1280,720)
    ctx.fillStyle='#fff9e9'
    ctx.font='bold 20px "Microsoft YaHei"'
    ctx.fillText('宁夏 · 彭阳    /    靠崖式窑洞',45,51)
    ctx.font='17px "Microsoft YaHei"'
    ctx.fillText('营造示意，未经测绘',1081,51)
    ctx.font='bold 42px SimSun'
    ctx.fillText(title,43,651)
    ctx.fillStyle='#ebc17d'
    ctx.fillRect(236,620,2,34)
    ctx.font='23px "Microsoft YaHei"'
    ctx.fillStyle='#fff6e4'
    ctx.fillText(desc,264,646)
    ctx.fillStyle='#fff3d870'
    ctx.fillRect(45,680,1190,3)
    ctx.fillStyle='#f6bb64'
    ctx.fillRect(45,680,1190*stage/4,3)
    // Fade across changes between a section, outside and inside the chamber.
    for(const cut of [5,10,14,17.1,18.8,21.5,23.35]){
      if(Math.abs(t-cut)>.22)continue
      ctx.fillStyle='rgba(38,27,17,'+(1-smooth(0,.22,Math.abs(t-cut)))+')'
      ctx.fillRect(0,0,1280,720)
    }
    const body=await new Promise(r=>canvas.toBlob(r,'image/jpeg',.95))
    if(!(await fetch('/frame',{method:'POST',body})).ok)throw Error('Frame '+i)
  }
  await fetch('/finish',{method:'POST',body:String(count)})
}
record().catch(e=>fetch('/error',{method:'POST',body:e.stack||String(e)}))
