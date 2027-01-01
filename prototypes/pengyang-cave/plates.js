import { studio } from './studio.js'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
async function render(){
  const canvas=document.createElement('canvas')
  const view=await studio(canvas,CAVE_ASSETS.maps,true)
  view.resize(1800,1180)
  for(const [name,options] of Object.entries({
    outside:{},section:{mode:'section',door:1},inside:{mode:'inside',door:1},
    front:{mode:'front'},door:{mode:'front',zoom:2.55,panY:-1.06},drainage:{mode:'drainage'},glass:{mode:'glass'},dig:{stage:1.62,mode:'section'},
    0:{stage:0},1:{stage:1},2:{stage:2},3:{stage:3}
  })){
    view.draw(options)
    const response=await fetch('/'+name,{method:'POST',body:await new Promise(resolve=>canvas.toBlob(resolve))})
    if(!response.ok)throw Error(name)
  }
  view.draw()
  view.root.userData={note:'彭阳靠崖式窑洞营造示意，比例及陈设未经测绘。',archive:14}
  const body=await new GLTFExporter().parseAsync(view.root,{binary:true,onlyVisible:true,trs:true})
  await fetch('/finish',{method:'POST',body})
}
render().catch(e=>fetch('/error',{method:'POST',body:e.stack||String(e)}))
