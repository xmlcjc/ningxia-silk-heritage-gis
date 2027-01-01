import {studio} from './studio.js'
import {duration,progress} from './panel.js'
import {steps} from './steps.js'
import {at,narratedPose,processCaption} from './motion.js'
import {landmarks} from './labels.js'

async function record(){
  const source=document.createElement('canvas')
  const model=await studio(source,true)
  const canvas=document.createElement('canvas')
  const w=canvas.width=1280, h=canvas.height=720
  const column=316
  model.resize(w-column,h)
  const ctx=canvas.getContext('2d',{alpha:false})
  const bg=ctx.createRadialGradient(750,300,32,730,340,790)
  bg.addColorStop(0,'#fffdf6')
  bg.addColorStop(1,'#eee5d6')
  const frames=(duration+3)*24
  let marks
  for(let i=0;i<frames;i++){
    const t=i/24
    const step=progress(t)
    const idx=Math.max(0,Math.ceil(step)-1)
    const [title,,caption]=processCaption(step)||steps[idx]
    if(t<=duration)marks=model.draw({step,time:t,...narratedPose(step)})
    ctx.fillStyle=bg
    ctx.fillRect(0,0,w,h)
    ctx.save()
    ctx.translate(column,0)
    ctx.drawImage(source,0,0)
    ctx.globalAlpha=1-at(t,duration+1,duration+1.5)
    landmarks(ctx,w-column,h,marks,step,20)
    ctx.restore()
    ctx.fillStyle='#f8f4eb'
    ctx.fillRect(0,0,column,h)
    ctx.fillStyle='#dbcbb6'
    ctx.fillRect(column-1,0,1,h)
    ctx.fillStyle='#40332a'
    ctx.font='bold 43px SimSun,serif'
    ctx.fillText('固原砖雕',48,94)
    ctx.fillStyle='#89553a'
    ctx.font='18px "Microsoft YaHei"'
    ctx.fillText('缠枝牡丹  /  刻活',50,135)
    ctx.fillStyle='#963c24'
    ctx.fillRect(50,282,42,3)
    ctx.font='italic 24px Georgia'
    ctx.fillText('0'+(idx+1)+'  /  0'+steps.length,50,329)
    ctx.font='bold 34px SimSun,serif'
    ctx.fillStyle='#40332a'
    ctx.fillText(title,48,390)
    ctx.font='20px "Microsoft YaHei"'
    ctx.fillText(caption,50,435)
    ctx.font='16px "Microsoft YaHei"'
    ctx.fillStyle='#78634e'
    ctx.fillText('原创纹样  ·  教学示意',50,659)
    ctx.fillStyle='#a54126'
    ctx.fillRect(0,h-4,w*i/(frames-1),4)
    const blob=await new Promise(r=>canvas.toBlob(r,'image/jpeg',.945))
    if(!(await fetch('/frame',{method:'POST',body:blob})).ok)throw Error('Failed at frame '+i)
  }
  await fetch('/finish',{method:'POST',body:String(frames)})
}
record().catch(e=>fetch('/error',{method:'POST',body:String(e.stack)}))
