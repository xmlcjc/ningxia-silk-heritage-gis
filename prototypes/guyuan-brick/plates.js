import {studio,views} from './studio.js'

import {narratedPose,gateStep} from './motion.js'
async function plates(){
  const canvas=document.createElement('canvas')
  const model=await studio(canvas,true)
  for(const [name,step] of Object.entries({mould:.18,release:.38,kiln:.637,polish:.916,fit:6.397,wall:7,gate:gateStep,yard:8,hero:6,apart:6,side:6,front:6,select:1,ink:2,rough:3,ground:4,fine:5,flat2:2,flat3:3,flat4:4,flat5:5,carve:4.56})){
    const flat=name.startsWith('flat')
    const [yaw,pitch]=flat?[0,0]:views[name]||[.19,.33]
    model.resize(1728,1152)
    model.draw({step,yaw,pitch,...(step>6||step<1?narratedPose(step):{}),spread:name==='apart'?1:0,zoom:step>6||step<1?1:flat?1.44:name==='front'?790/600:1.055,time:1.6})
    const blob=await new Promise(r=>canvas.toBlob(r,'image/png'))
    const response=await fetch('/'+name,{method:'POST',body:blob})
    if(!response.ok)throw new Error(name)
  }
}
plates().catch(e=>fetch('/error',{method:'POST',body:String(e.stack)}))
