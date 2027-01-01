import {setup} from './studio.js'
import {pose,stages,launchStart} from './motion.js'

// Draw at fixed time samples so the export stays smooth on a software GPU.
async function film(){
  const source=document.createElement('canvas')
  const studio=await setup(source,'video')
  const frame=document.createElement('canvas')
  const w=frame.width=1280,h=frame.height=720
  studio.resize(w,h)
  const ctx=frame.getContext('2d',{alpha:false})
  const paper=ctx.createRadialGradient(605,275,22,605,275,800)
  paper.addColorStop(0,'#fffdf8')
  paper.addColorStop(1,'#efe7d8')
  const fps=30,count=fps*24
  for(let i=0;i<count;i++){
    const seconds=i/fps,step=pose(seconds),part=Math.max(1,Math.ceil(step))
    studio.draw({step,time:Math.max(0,seconds-launchStart),offset:12})
    ctx.fillStyle=paper
    ctx.fillRect(0,0,w,h)
    ctx.drawImage(source,0,0)
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(44,36,265,89,6)
    ctx.fillStyle='rgba(253,250,242,'+(.88*Math.max(0,step-4))+')'
    ctx.fill()
    ctx.fillStyle='#a13e24'
    ctx.fillRect(59,51,4,58)
    ctx.font='bold 17px "Microsoft YaHei",sans-serif'
    ctx.fillText('中卫羊皮筏子   /   '+(part===5?'黄河渡运':'0'+part+' · 04'),78,66)
    ctx.font='bold 31px SimSun,serif'
    ctx.fillStyle='#372f24'
    ctx.fillText(stages[part-1],77,106)
    ctx.restore()
    const blob=await new Promise(r=>frame.toBlob(r,'image/jpeg',.96))
    const response=await fetch('/frame',{method:'POST',body:blob})
    if(!response.ok)throw Error('Frame '+i+' failed')
  }
  await fetch('/finish',{method:'POST',body:String(count)})
}
film().catch(e=>fetch('/error',{method:'POST',body:String(e.stack)}))
