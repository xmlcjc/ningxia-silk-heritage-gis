import { workshop } from './pieces.js'
import { terrain, length, smooth } from './terrain.js'
import { architecture, room } from './architecture.js'
import { courtyard } from './courtyard.js'

export function buildCave(){
  const w=workshop()
  const {root,materials,moves}=w
  const land=terrain(root,w.material)
  const {halves,cut}=land
  architecture(w,halves)
  courtyard(w,halves)
  room(w,halves)

  // Only the shell fades in X-ray mode. The furniture and the opposite
  // interior wall stay opaque so the depth of the excavated space is visible.
  const ghost=[]
  for(const [i,{shell,hollow}] of halves.entries()){
    const obscure=(mesh,opacity)=>{
      if(!mesh.isMesh)return
      const original=mesh.material
      const faded=original.clone()
      Object.assign(faded,{transparent:true,opacity,depthWrite:false,forceSinglePass:true})
      ghost.push(on=>{
        mesh.material=on?faded:original
        faded.map=original.map
        mesh.castShadow=!on
      })
    }
    shell.traverse(o=>obscure(o,i?.125:.24))
    if(i)hollow.traverse(o=>obscure(o,.085))
  }
  let previous
  function set(stage,mode='outside',door=0){
    const depth=length*smooth(1,2,stage)
    land.update(smooth(0,1,stage),depth)
    for(const motion of moves)motion(stage,door)
    if(previous!==mode){
      const section=mode==='section'
      halves[1].half.visible=!section
      cut.visible=section
      ghost.forEach(f=>f(mode==='glass'))
      previous=mode
    }
    return depth
  }
  set(4)
  return {root,materials,set,halves,cut}
}
