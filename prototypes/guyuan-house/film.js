import { MathUtils } from 'three'
import { studio } from './studio.js'
import { steps } from './motion.js'

const {smoothstep,lerp}=MathUtils
const captions=[
  '坐北朝南，放线定出主房轮廓。','筑起台基，安放柱础。',
  '黄土入模压实，脱模后晾干。','碱砖砌墙脚，胡墼错缝垒砌。',
  '立柱架梁，安檩排椽。','从檐口铺到屋脊。','细麦草和泥，抹平墙面。',
  '揭开青瓦，观察檩木与椽子。','剖开东山墙，细看砖脚和土坯。','主房与东西偏房合围成院。',
  '村道连接着坡上的十五户人家。'
]
const labels=[...steps.map(row=>row[0]),'揭瓦','剖墙','三合院','冬日村落']
const starts=[0,1.75,4.1,6.5,10.35,13.9,17.2,19.7,21.9,24.8,28.5,37]
const w=1280,h=720,fps=24
async function record(){
  const surface=document.createElement('canvas')
  const scene=await studio(surface,HOUSE_ASSETS.maps,'film')
  scene.resize(1010,636)
  const canvas=document.createElement('canvas')
  canvas.width=w
  canvas.height=h
  const ctx=canvas.getContext('2d',{alpha:false})
  const fill=ctx.createRadialGradient(690,296,0,685,355,782)
  fill.addColorStop(0,'#fffdf6')
  fill.addColorStop(1,'#f1e9d9')
  const border=ctx.createLinearGradient(257,0,358,0)
  border.addColorStop(0,'#f7f1e5')
  border.addColorStop(1,'rgba(247,241,229,0)')
  const count=starts.at(-1)*fps
  let yardFrame
  for(let frame=0;frame<count;frame++){
    const t=frame/fps
    const section=starts.findIndex(s=>s>t)-1
    const u=Math.min(1,(t-starts[section])/(starts[section+1]-starts[section]-.54))
    const move=lerp(u,smoothstep(u,0,1),.24)
    const lift=smoothstep(t,19.7,21.18)-smoothstep(t,23.75,24.8)
    const cut=smoothstep(t,21.9,23.28)-smoothstep(t,23.75,24.8)
    const yard=section<9?0:section===9?move:1
    const step=Math.max(1,Math.min(7,section+move))+yard
    const town=smoothstep(t,28.5,31.65)
    const elev=.37+.31*(1-smoothstep(t,6.5,10.35))+.17*lift-.24*cut+.32*yard-.36*town
    const theta=lerp(lerp(.446+.182*Math.sin(t*.45),1.25,cut),.22,town)-.085*smoothstep(t,31.6,37)
    const dusk=smoothstep(t,32.15,33.65)-smoothstep(t,34.4,36.05)
    const storm=smoothstep(t,34.35,35.81)
    if(frame===28.5*fps){
      yardFrame=document.createElement('canvas')
      yardFrame.width=w
      yardFrame.height=h
      yardFrame.getContext('2d').drawImage(canvas,0,0)
      scene.resize(w,h)
    }
    ctx.fillStyle=fill
    ctx.fillRect(0,0,w,h)
    scene.draw({step,lift,cut,elev,theta,town,dusk,storm,time:t,zoom:1+.035*yard*(1-town)})
    if(section===10){
      ctx.drawImage(surface,0,0)
      const shade=ctx.createLinearGradient(0,0,0,h)
      shade.addColorStop(0,'#112335b0')
      shade.addColorStop(.3,'#11233500')
      shade.addColorStop(.72,'#11233500')
      shade.addColorStop(1,'#112335d9')
      ctx.fillStyle=shade
      ctx.fillRect(0,0,w,h)
    }else{
      ctx.drawImage(surface,257,40)
      ctx.fillStyle=border
      ctx.fillRect(257,40,101,636)
    }
    const accent=section===10?'#fff4d9':'#9a3d25'
    ctx.fillStyle=accent
    ctx.fillRect(56,64,4,75)
    ctx.font='bold 19px "Microsoft YaHei", sans-serif'
    ctx.fillText('固原传统民居    /    营造技艺',79,81)
    ctx.fillStyle=section===10?'#fff':'#382d23'
    ctx.font='bold 40px SimSun,serif'
    ctx.fillText((section<7?'0'+(section+1)+'  ':'')+labels[section],77,135)
    ctx.font='20px "Microsoft YaHei", sans-serif'
    ctx.fillText(captions[section],56,623)
    for(let i=0;i<labels.length;i++){
      ctx.fillStyle=i<=section?accent:'#d2c2aa'
      ctx.fillRect(56+i*36,650,29,3)
    }
    ctx.fillStyle=section===10?'#fff':'#746450'
    ctx.font='15px "Microsoft YaHei", sans-serif'
    if(section===10)ctx.fillText('村落布局示意 · 地形 Mapzen / USGS',943,659)
    else ctx.fillText('结构示意 · 比例未经测绘',1041,659)
    if(yardFrame&&t<29.17){
      ctx.globalAlpha=1-smoothstep(t,28.5,29.17)
      ctx.drawImage(yardFrame,0,0)
      ctx.globalAlpha=1
    }
    const image=await new Promise(r=>canvas.toBlob(r,'image/jpeg',.955))
    const res=await fetch('/frame',{method:'POST',body:image})
    if(!res.ok)throw Error('Frame '+frame)
  }
  await fetch('/finish',{method:'POST',body:String(count)})
}
record().catch(err=>fetch('/error',{method:'POST',body:String(err.stack||err)}))
