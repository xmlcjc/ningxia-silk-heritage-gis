import * as T from 'three'
import {at} from './motion.js'
import {mix} from './panel.js'

// The broad working face points up in the mould and toward the viewer for carving.
export function firing(scene,center,woodMap,loessMap){
  const mould=new T.Group(), chamber=new T.Group(),float=new T.Group(), rule=new T.Group()
  scene.add(mould,chamber,float,rule)
  const cube=new T.BoxGeometry()
  const material=(color,map=null)=>new T.MeshStandardMaterial({map,color,roughness:.94})
  const timber=material(0x88421d,woodMap), end=material(0xc2854f,woodMap)
  const clamp=material(0x55412f), sandstone=material(0xb0a58e,loessMap)
  const dirt=material(0x9c6040,loessMap)
  const wall=[0x814531,0x6e3929,0x9f5740,0x633827].map(c=>material(c,loessMap))
  const dark=material(0x39231c)
  function put(parent,geo,mat,x,y,z,w=1,h=1,d=1){
    const obj=new T.Mesh(geo,mat)
    obj.position.set(x,y,z)
    obj.scale.set(w,h,d)
    parent.add(obj)
    return obj
  }
  const block=(parent,mat,...args)=>put(parent,cube,mat,...args)
  for(const s of [-1,1]){
    block(mould,timber,0,s*109,-5,350,18,92)
    block(mould,end,s*159,0,-5,18,200,92)
    block(mould,timber,s*189,0,-6,47,39,25)
    for(const t of [-1,1]){
      block(mould,clamp,s*159,t*109,42,20,18,4)
      put(mould,new T.SphereGeometry(4,8,5),end,s*159,t*109,43)
    }
  }
  block(rule,end,0,0,0,13,236,17)
  block(float,sandstone,0,0,0,62,51,24)
  block(float,timber,0,0,18,48,34,17)
  const clods=new T.Group()
  scene.add(clods)
  const lump=new T.IcosahedronGeometry(1,1)
  for(let i=0;i<35;i++){
    const r=1+Math.sin(i*23.1)*.16
    put(clods,lump,dirt,((i%7)-3)*40,(Math.floor(i/7)-2)*37,0,27*r,23*r,11*r)
  }
  // Sectional kiln shown from the open end so the blank stays in view.
  block(chamber,dark,0,-67,0,542,40,435)
  block(chamber,dark,0,39,-200,491,190,18)
  for(const s of [-1,1]){
    for(let n=0;n<4;n++)for(let j=0;j<4;j++){
      block(chamber,wall[(n+j)%4],s*232,-31+n*32,(j-1.5)*101,58,30.5,99)
    }
  }
  for(let j=0;j<19;j++){
    const a=(j+.5)*Math.PI/19
    for(let k=0;k<4;k++){
      const x=Math.cos(a)*231,y=79+Math.sin(a)*231
      const m=block(chamber,wall[(j+2*k)%4],x,y,(k-1.5)*103,61,36.5,101)
      m.rotation.z=a
    }
  }
  const back=put(chamber,new T.CircleGeometry(208,38,0,Math.PI),dark,0,79,-191)
  back.material.side=T.DoubleSide
  const heat=new T.PointLight(0xff6e26,0,750,1.7)
  heat.position.set(0,41,132)
  chamber.add(heat)
  const embers=[]
  for(let k=0;k<28;k++){
    const flame=put(chamber,new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:k%3?0xff8f29:0xffd275}),k%2?179:-179,-27,Math.sin(k*20)*147,10,12,12)
    embers.push(flame)
  }
  const fired=center.mesh.material
  const wet=fired.clone()
  const clay=new T.Color(0xe5a26d), gray=new T.Color(0xffffff)
  const wood=new T.Color(0xffb985)
  const list=[...wall,dark,clamp,timber,end,sandstone,dirt]
  list.forEach(mat=>{mat.transparent=true})
  return (p,t)=>{
    const mesh=center.mesh
    mesh.material=p<1?wet:fired
    mesh.scale.set(1,1,1)
    mould.visible=rule.visible=chamber.visible=float.visible=clods.visible=false
    if(p>=1)return 0
    const fill=at(p,.018,.226),slip=at(p,.185,.307),dry=at(p,.306,.463)
    const fire=at(p,.476,.589)*(1-at(p,.705,.825))
    const cool=at(p,.674,.849)
    const angle=-1.14-.43*at(p,.35,.524)+1.57*at(p,.738,.96)
    const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),angle)
    mesh.quaternion.copy(q)
    mesh.scale.z=.22+.78*fill
    mesh.position.set(0,0,-49*(1-mesh.scale.z)).applyQuaternion(q)
    wet.color.copy(clay).lerp(wood,dry).multiplyScalar(.93).lerp(gray,cool)
    wet.emissive.set(0xff5c23).multiplyScalar(.21*fire)
    const place=(obj,x,y,z)=>{
      obj.visible=true
      obj.quaternion.copy(q)
      obj.position.set(x,y,z).applyQuaternion(q)
    }
    if(dry<1){
      place(mould,0,0,137*dry)
      const alpha=1-at(dry,.35,.98)
      timber.opacity=end.opacity=clamp.opacity=alpha
    }
    if(p<.304){
      place(clods,0,0,87*mesh.scale.z-49)
      clods.children.forEach((part,i)=>{
        const s=1-at(slip,(i%7)/9,(i%7)/9+.32)
        part.scale.z=Math.max(.01,s*11)
        part.visible=s>.02
      })
      dirt.opacity=1-at(slip,.8,1)
    }
    if(p>.174&&p<.326){
      place(rule,-178+356*slip,0,47+24*(1-at(p,.174,.194)+at(p,.302,.326)))
    }
    if(fire>0){
      chamber.visible=true
      chamber.position.set(0,0,-428*(1-fire))
      for(const m of [...wall,dark])m.opacity=fire
      heat.intensity=fire*(18640+1200*Math.cos(16*t))
      embers.forEach((e,i)=>{
        e.scale.y=fire*(24+Math.sin(i*14+t*15)*11)
        e.scale.x=e.scale.z=fire*10
        e.position.y=-46+e.scale.y
      })
    }
    if(p>.825&&p<.991){
      const f=at(p,.834,.978)
      const a=at(p,.825,.846)*(1-at(p,.966,.991))
      place(float,-112*Math.cos(f*3*Math.PI),63-126*f,51+43*(1-a))
      sandstone.opacity=timber.opacity=a
    }
    return 1-at(p,.788,1)
  }
}

