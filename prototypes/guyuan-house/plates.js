import { studio } from './studio.js'
import { views } from './motion.js'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'

async function send(key,body) {
  const res=await fetch('/'+key,{method:'POST',body})
  if(!res.ok)throw Error('Failed to save '+key)
}
async function render() {
  const canvas=document.createElement('canvas')
  const {draw,resize,root}=await studio(canvas,HOUSE_ASSETS.maps,true)
  for(const key of ['home','frame','cut','1','2','3','4','5','6','village','dusk','snow','yard']){
    const town=Number(['village','dusk','snow'].includes(key))
    const step=Number(key)||(key==='yard'||town?8:7)
    const lift=Number(key==='frame'||key==='cut')
    const cut=Number(key==='cut')
    const {theta,elev}=town?views.village:views[key]||views.home
    const size=town?[1920,1080]:step===8||cut?[1680,1440]:[1800,1170]
    resize(...size)
    draw({step,lift,cut,theta,elev:step<4 ? .68:elev,town,dusk:Number(key==='dusk'),storm:Number(key==='snow')})
    await send(key,await new Promise(r=>canvas.toBlob(r,'image/png')))
  }
  root.userData={note:'固原传统民居营造结构示意，未经测绘。',source:'https://www.ihchina.cn/project_details/23607.html'}
  const glb=await new GLTFExporter().parseAsync(root,{binary:true,onlyVisible:true,trs:true})
  await send('model',glb)
}
render().catch(err=>send('error',String(err.stack||err)))
