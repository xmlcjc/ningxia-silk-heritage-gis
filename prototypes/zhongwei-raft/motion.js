import * as T from 'three'
import { partsOf } from './raft.js'

const smooth=(x,a=0,b=1)=>T.MathUtils.smoothstep(x,a,b)
const mix=T.MathUtils.lerp

// A continuous, reversible timeline. The final interval is the launch, not
// another construction step. Timings are in seconds, independent of refresh rate.
export const marks=[0,1.85,4.9,8.1,11.45,15.1]
const rests=[0,.34,.38,.36,.92]
export const duration=marks[5]
export const launchStart=marks[4]+rests[4]
export const stages=['皮囊充气','排布皮囊','搭设木架','绑扎成筏','顺流而下']
export function pose(time){
  for(let i=0;i<5;i++){
    if(time<=marks[i+1]){
      const start=marks[i]+rests[i]
      return i+T.MathUtils.clamp((time-start)/(marks[i+1]-start),0,1)
    }
  }
  return 5
}

export function timeAt(step){
  const i=Math.floor(step)
  if(i===step)return marks[i]
  return mix(marks[i]+rests[i],marks[i+1],step-i)
}

// Slice by the actual boundaries of merged geometry. No duplicate vertex data,
// no clipping planes, and no gradual ghosting of an entire assembled frame.
function separate(mesh,groupKey){
  const original=mesh.geometry,groups=[]
  for(const span of partsOf(mesh)){
    const key=groupKey(span,groups)
    if(!groups[key])groups[key]={...span}
    else {groups[key].count+=span.count;groups[key].n+=span.n}
  }
  const pieces=groups.map(({first,start,n,count},i)=>{
    const g=new T.BufferGeometry()
    for(const [k,a] of Object.entries(original.attributes)){
      const data=a.array.subarray(first*a.itemSize,(first+n)*a.itemSize)
      g.setAttribute(k,new T.BufferAttribute(data,a.itemSize,a.normalized))
    }
    g.setIndex(new T.BufferAttribute(original.index.array.slice(start,start+count).map(v=>v-first),1))
    g.computeBoundingBox()
    const pivot=g.boundingBox.getCenter(new T.Vector3())
    const m=new T.Mesh(g,mesh.material)
    m.name=mesh.name+' '+(i+1)
    m.castShadow=m.receiveShadow=true
    m.userData.part=mesh.name
    mesh.parent.add(m)
    return {m,pivot,count}
  })
  mesh.removeFromParent()
  return pieces
}
function fade(m,alpha){
  m.visible=alpha>.001
  if(!m.visible)return
  if(!m.userData.own){m.material=m.material.clone();m.userData.own=true}
  m.material.transparent=alpha<1
  m.material.opacity=alpha
  m.material.depthWrite=alpha>=.55
  m.castShadow=alpha>.6
}

export function assembly(model,shadow){
  const {skins,deck,lashings,gear}=model
  const [long,across,wrap]=deck.children
  const unique=(_,groups)=>groups.length
  const beams=separate(long,unique),boards=separate(across,unique)
  const knots=separate(wrap,({first})=>Math.round(wrap.geometry.attributes.position.getZ(first)/.154)+8)
  const ties=separate(lashings.children[0],({start,count})=>Math.floor(start/(2*count)))
  const [paddle,coil]=gear.children
  const home=paddle.position.clone(),yaw=paddle.rotation.y
  const saved=skins.children.map(s=>({pos:s.position.clone(),scale:s.scale.clone(),rot:s.rotation.y,shade:shadow(.84,1.18,.37)}))
  // The original bag remains visible as the camera pulls away. Neighbouring
  // bags arrive in three staggered rows without growing out of the centre.
  const order=[6,4,2,0,1,8,7,5,3,9,10,11,12,13]
  const rank=i=>order.indexOf(i)
  const offset=new T.Vector3()
  let prev=-1,explode=-1
  function arrange(step,e,ground,pool){
    if(step===prev&&explode===e)return false
    prev=step;explode=e
    const pack=step-1, widen=smooth(pack,0,.51)
    const inflate=smooth(step,0,.97),frames=step-2,finish=step-3
    const floor=-.25-e*.45-(1-widen)*.265
    skins.children.forEach((s,i)=>{
      const a=saved[i],focus=i===7
      const begin=.175+rank(i)*.036
      const v=focus?1:smooth(pack,begin,begin+.35)
      s.visible=v>.001
      a.shade.userData.opacity=.37*v
      if(!s.visible)return
      const size=focus?mix(2.37,1,widen):mix(.78,1,v)
      const expansion=focus?widen:1+(1-v)*.43
      const vertical=.26+.74*inflate
      s.position.set(a.pos.x*(1+e*.115)*expansion,
        a.pos.y-e*.45+(1-widen)*.05-(1-vertical)*size*.216+(1-v)*.33,
        a.pos.z*(1+e*.115)*expansion)
      s.rotation.set(.16*(1-v),a.rot+.17*(1-widen)+(1-v)*.25*(i%2?1:-1),.14*(1-v))
      s.scale.copy(a.scale).multiplyScalar(size)
      s.scale.y*=vertical
      s.scale.x*=.84+.16*inflate
      s.scale.z*=1+.038*(1-inflate)
      if(!focus)for(const part of s.children)fade(part,smooth(v,0,.52))
      a.shade.position.set(s.position.x,floor,s.position.z)
      a.shade.scale.setScalar(size)
      a.shade.material.opacity=a.shade.userData.opacity
    })
    pool.position.y=floor-.001
    pool.material.opacity=.21*widen
    ground.position.y=floor-.013
    deck.visible=frames>0
    if(deck.visible){
      const place=({m,pivot},v,upper)=>{
        fade(m,smooth(v,0,.4))
        if(!m.visible)return
        const h=1-v
        m.rotation.set(upper?.045*h:0,(upper?-.105:.06)*h,upper?.092*h:-.055*h)
        offset.copy(pivot).applyQuaternion(m.quaternion)
        m.position.subVectors(pivot,offset)
        m.position.y+=e*(upper?.51:.32)+h*(upper?.56:.45)
        m.position.x+=h*(upper?.21:-.07)
        m.position.z+=h*(upper?-.05:.24)
      }
      beams.forEach((b,i)=>{
        const start=i*.038
        place(b,smooth(frames,start,start+.29),false)
      })
      boards.forEach((b,i)=>{
        const start=.30+i*.021
        place(b,smooth(frames,start,start+.26),true)
        // Reveal each loop along its centreline after the timber has landed.
        const {m,count}=knots[i]
        const v=smooth(frames,start+.235,start+.364)
        m.visible=v>0
        m.geometry.setDrawRange(0,Math.floor(count*v/3)*3)
        m.position.y=e*.51
      })
    }
    lashings.visible=gear.visible=finish>0
    if(finish>0){
      ties.forEach(({m,pivot,count},i)=>{
        const start=i*.032
        const v=smooth(finish,start,start+.29)
        m.visible=v>0
        m.geometry.setDrawRange(0,Math.floor(v*count/3)*3)
        const slack=1-smooth(finish,start+.13,start+.39)
        m.scale.set(1+.48*slack,1+.22*slack,1+.22*slack)
        m.position.copy(pivot).sub(offset.copy(pivot).multiply(m.scale))
        m.position.y+=e*.10+slack*.026
      })
      const blade=smooth(finish,.63,1),rope=smooth(finish,.54,.91)
      paddle.position.copy(home)
      paddle.position.x-=.26*(1-blade)
      paddle.position.y+=.46*(1-blade)+e*.84
      paddle.rotation.set(.10*(1-blade),yaw+.32*(1-blade),0)
      for(const obj of paddle.children)fade(obj,smooth(blade,0,.39))
      coil.position.y=.24*(1-rope)+e*.84
      coil.visible=rope>0
      coil.geometry.setDrawRange(0,Math.floor(coil.geometry.index.count*rope/3)*3)
    }
    return true
  }
  return {arrange,saved}
}

