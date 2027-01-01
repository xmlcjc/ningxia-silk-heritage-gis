import * as T from 'three'
import {createPanel, clamp, mix, smooth, tip} from './panel.js'
import assets from 'assets'
import {architecture} from './architecture.js'
import {firing} from './firing.js'
import {at,tilePose} from './motion.js'

async function readMap(name) {
  const img = new Image()
  img.src=assets[name]
  await img.decode()
  const canvas=document.createElement('canvas')
  const w=canvas.width=img.naturalWidth, h=canvas.height=img.naturalHeight
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  ctx.drawImage(img,0,0)
  return ctx.getImageData(0,0,w,h)
}

function chisel(scene) {
  const stem=new T.Group()
  scene.add(stem)
  // Turned wooden grip, brass ferrules and a tapering, bevelled steel blade.
  const detail=(profile,color,metalness=0,roughness=.64,sides=28)=>{
    const geo=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),sides)
    const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness,metalness}))
    stem.add(mesh)
    return mesh
  }
  detail([[0,48],[9,48],[10,56],[8,66],[9.2,76],[11.4,92],[11,104],[9.4,108],[0,108]],0x864021)
  for (const y of [49,52,101,104,106]) detail([[0,y],[10.9,y],[11.15,y+.9],[10.6,y+1.7],[0,y+1.7]],0xbb8146,.32,.36)
  detail([[0,26],[5,35],[6,46],[8,47],[8,49],[0,49]],0x4d4b47,.4)
  detail([[0,0],[8,0],[8,2],[5,14],[5,42],[0,42]],0x626c73,.31,.33,4).scale.z=.52
  detail([[0,0],[8.2,0],[8,2.3],[0,2.3]],0xb6b6ac,.28,.3,4).scale.z=.52
  const bits=[]
  for(let k=0;k<23;k++){
    const m=new T.Mesh(new T.TetrahedronGeometry(1),new T.MeshLambertMaterial({color:[0x7a8181,0x535859,0x989993][k%3]}))
    scene.add(m)
    bits.push(m)
  }
  return (xy,z=0,t=0,amount=1)=>{
    stem.scale.setScalar(amount)
    stem.visible=!!xy
    bits.forEach(m=>m.visible=!!xy)
    if(!xy)return
    const [x,y]=xy
    stem.position.set(x,y,z+1+4*Math.abs(Math.sin(t*23)))
    stem.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(.53,.31,.79).normalize())
    bits.forEach((m,i)=>{
      const f=(t*2.9+i*.376)%1
      m.rotation.set(i+f*9,i*.46,f*13)
      m.scale.set(1.25,.72,1.9).multiplyScalar(amount*(1-f)*(1+i%4*.51))
      m.position.set(x+Math.sin(34*i)*f*46,y+Math.cos(34*i)*f*29-f*f*35,z+f*(1-f)*85+2)
    })
  }
}
function softShadow(){
  const canvas=document.createElement('canvas')
  canvas.width=384
  canvas.height=288
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#231a12'
  ctx.filter='blur(15px)'
  ctx.fillRect(52,52,280,184)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return new T.Mesh(new T.PlaneGeometry(410,308),new T.MeshBasicMaterial({map,opacity:.31,transparent:true,depthWrite:false}))
}

export const views={hero:[-.246,.295],front:[0,0],side:[-1.17,.155],apart:[-.31,.34]}
export async function studio(canvas,render=false){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:render,powerPreference:'high-performance'})
  const [panel, stages, map]=await Promise.all([readMap('panel'),readMap('stages'),new T.TextureLoader().loadAsync(assets.clay)])
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),8)
  renderer.autoClear=false
  renderer.setClearColor(0,0)
  const surfaces={}
  await Promise.all(['stone','wood','loess'].map(async key=>{
    const tex=surfaces[key]=await new T.TextureLoader().loadAsync(assets[key])
    tex.wrapS=tex.wrapT=T.RepeatWrapping
    tex.anisotropy=map.anisotropy
    tex.colorSpace=T.SRGBColorSpace
  }))
  const scene=new T.Scene()
  let yard
  const prepare=()=>{yard??=architecture(renderer,surfaces,render===true)}
  if(!render) (window.requestIdleCallback||window.setTimeout)(prepare)
  
  const camera=new T.OrthographicCamera(-1,1,1,-1,1,6000)
  const {root,pieces,center}=createPanel({panel,stages,map},render===true?252:render?153:window.innerWidth<600?144:198)
  scene.add(root)
  const blank=firing(scene,center,surfaces.wood,surfaces.loess)
  const tracing=new T.Group()
  const pen=(r0,r1,h,y,color)=>{
    const m=new T.Mesh(new T.CylinderGeometry(r1,r0,h,12),new T.MeshStandardMaterial({color}))
    m.position.y=y
    tracing.add(m)
  }
  pen(.7,3.5,12,6,0x8b3423)
  pen(3.5,4.2,55,39.5,0xb77334)
  pen(4.25,4.25,7,15.5,0x482621)
  pen(4.25,4.25,4,65,0x714320)
  tracing.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(.36,.56,.82).normalize())
  scene.add(tracing)
  for(const [i,p] of pieces.entries())if(i!==4)p.mesh.material=p.mesh.material.clone()
  let activeCamera=camera
  const sun=new T.DirectionalLight(0xfff1de,4.56)
  sun.position.set(-.8,.85,.73)
  const fill=new T.DirectionalLight(0xcfe1f2,.49)
  fill.position.set(.75,.38,.18)
  const rim=new T.DirectionalLight(0xfff1dd,2.1)
  rim.position.set(1,.43,-.84)
  scene.add(new T.HemisphereLight(0xf6faff,0xf5e1c6,.87),sun,fill,rim)
  const tool=chisel(scene)
  const shadow=softShadow()
  const shadows=pieces.map(()=>{
    const s=shadow.clone()
    scene.add(s)
    return s
  })
  const caster=new T.Raycaster()
  let width,height,ratio,previous
  function resize(w,h,dpr=1){
    width=w
    height=h
    ratio=w/h
    renderer.setPixelRatio(dpr)
    renderer.setSize(width,height,false)
  }
  function hit(x,y,plane=false){
    const box=canvas.getBoundingClientRect()
    caster.setFromCamera(new T.Vector2((x-box.left)/box.width*2-1,1-(y-box.top)/box.height*2),activeCamera)
    if(plane)return caster.ray.intersectPlane(new T.Plane(new T.Vector3(0,0,1),-22),new T.Vector3())
    return caster.intersectObjects(pieces.map(p=>p.mesh).filter(m=>m.visible),false)[0]
  }
  function draw({step=6,yaw=views.hero[0],pitch=views.hero[1],spread=0,zoom=1,focus=-1,hand=null,board=null,time=0,pan=[0,0]}={}){
    const phase=Math.min(5,Math.max(1,Math.ceil(step)))
    const f=clamp(step-phase+1)
    const pass=hand?.pass??phase
    if(hand?.dirty || (!hand && previous!==Math.min(step,5))){
      center.cut(pass,f,hand?.mask)
      previous=hand?.mask?null:Math.min(step,5)
      if(hand)hand.dirty=false
    }
    const early=1-at(step,.78,1)
    const kiln=at(step,.387,.525)*(1-at(step,.752,.913))
    const reveal=board?1:at(step,5,5.33)
    const placing=board?0:smooth((step-5.77)/.23)
    const apart=board?0:Math.max(spread, (1-placing)*reveal)

    const w=(board?board.width:mix(357+181*early+205*kiln,1088,reveal))*(1+apart*.19)
    const h=(board?board.height:mix(288+107*early+288*kiln,790,reveal))*(1+apart*.19)
    const view=Math.max(h,w/ratio)/zoom
    Object.assign(camera,{left:-view*ratio/2,right:view*ratio/2,top:view/2,bottom:-view/2})
    camera.updateProjectionMatrix()
    const target=new T.Vector3(pan[0],pan[1]+115*kiln,-5)
    if(focus>=0){
      target.x+=pieces[focus].col*(300+58*apart)
      target.y-=pieces[focus].row*(200+43*apart)
    }
    camera.position.set(2000*Math.sin(yaw)*Math.cos(pitch),2000*Math.sin(pitch),2000*Math.cos(yaw)*Math.cos(pitch)).add(target)
    camera.lookAt(target)
    camera.updateMatrixWorld()
    renderer.clear()
    let marks={}
    if(step>6){
      prepare()
      const v=yard({step,ratio,yaw,pitch,zoom})
      activeCamera=v.camera
      marks=v.marks
      root.position.z=v.s.extrusion
    }else{
      activeCamera=camera
      root.position.z=0
    }
    const turn=Math.cos(yaw)*Math.cos(pitch)
    shadows[0].material.opacity=board?0:.29*smooth((turn-.08)/.74)*(1-early)*(1-at(step,6,6.32))
    for(let i=0;i<9;i++){
      const {mesh,col,row}=pieces[i]
      const s=shadows[i]
      if(i!==4){mesh.material.opacity=1;mesh.material.transparent=false}
      if(board){
        const [x,y,z]=board.positions[i]
        mesh.visible=true
        mesh.position.set(x,y,z)
        mesh.rotation.set(0,0,0)
        s.visible=false
        continue
      }
      const pose=tilePose(i,step,spread)
      mesh.visible=pose.visible
      s.visible=mesh.visible && turn>0 && !board && pose.opacity>.7 && step<6.32
      if(!mesh.visible) continue
      if(pose.opacity<1){
        mesh.material.transparent=true
        mesh.material.opacity=pose.opacity
      }
      const {lift}=pose
      mesh.position.set(pose.x,pose.y,pose.z)
      mesh.rotation.set(lift*row*.28,lift*col*.35,lift*col*.13)
      s.position.copy(mesh.position).add(new T.Vector3(10,-15,-70))

    }
    blank(step,time)
    tracing.visible=step>1&&step<2
    if(tracing.visible){
      const a=at(f,0,.065)*(1-at(f,.936,1))
      tracing.scale.setScalar(a)
      tracing.position.set(-149+298*f,77*Math.sin(11*Math.PI*f),38+15*(1-a))
    }
    const auto = !hand && phase>=3 && step<5 && f>.001 && f<.999
    const xy=hand?.xy || (auto?tip(f,phase):null)
    let z=38
    if(xy){
      const i=Math.round(clamp(.5+xy[0]/298.15)*center.nx)
      const j=Math.round(clamp(.5-xy[1]/198.15)*center.ny)
      z=center.mesh.geometry.attributes.position.getZ(i+j*(center.nx+1))
    }
    tool(xy,z,time,hand?1:at(f,0,.046)*(1-at(f,.958,1)))
    renderer.render(scene,activeCamera)
    return marks
  }
  return {resize,draw,hit,center}
}
