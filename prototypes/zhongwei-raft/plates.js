import {setup,views} from './studio.js'
async function render(){
  const canvas=document.createElement('canvas')
  const studio=await setup(canvas,true)
  studio.resize(1780,1200)
  const list={hero:{},apart:{e:1,elev:.435},bottom:{theta:0,elev:views[2][1]},top:{theta:0,elev:views[1][1]},side:{theta:Math.PI/2,elev:.07,zoom:1.08},skin:{step:1},pack:{step:2},deck:{step:3}}
  for(const [n,o] of Object.entries({river:{step:5,time:3.2},...list})){
    studio.draw(o)
    const blob=await new Promise(r=>canvas.toBlob(r,'image/png'))
    const saved=await fetch('/'+n,{method:'POST',body:blob})
    if(!saved.ok)throw Error(saved.statusText)
  }
}
render().catch(e=>fetch('/error',{method:'POST',body:String(e.stack)}))
