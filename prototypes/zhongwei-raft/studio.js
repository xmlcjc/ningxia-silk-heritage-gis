import * as T from 'three'
import { createRaft } from './raft.js'
import { assembly } from './motion.js'
import { river } from './river.js'
import textures from 'textures'
const lerp=T.MathUtils.lerp
const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
export const views=[[.89,.496],[0,Math.PI/2-.002],[0,-Math.PI/2+.002],[Math.PI/2,.064]]
export async function setup(canvas,offline=false){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:offline,powerPreference:'high-performance'})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.shadowMap.autoUpdate=false
  const scene=new T.Scene()
  const ortho=new T.OrthographicCamera(-2,2,1.5,-1.5,.1,40)
  const perspective=new T.PerspectiveCamera(36,1,.06,160)
  let camera=ortho
  scene.fog=new T.FogExp2(0xf4ddba,.024)
  const model=createRaft(Uint8Array.from(atob(textures.contact),c=>c.charCodeAt(0)))
  const {root,skins,materials,gear,deck,lashings}=model
  scene.add(root)
  const loader=new T.TextureLoader()
  await Promise.all(Object.entries(textures).map(async ([n,url])=>{
    if(n==='contact')return
    const tex=await loader.loadAsync(url)
    tex.wrapS=tex.wrapT=T.RepeatWrapping
    tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
    const [m,normal]=n.split('-')
    materials[m].fog=false
    tex.flipY=false
    if(normal){
      materials[m].normalMap=tex
      materials[m].normalScale.setScalar(m==='twine'?.92:.84)
    }else{
      tex.colorSpace=T.SRGBColorSpace
      materials[m].map=tex
    }
  }))
  scene.add(new T.HemisphereLight(0xfff9f1,0xffeada,1.43))
  const sun=new T.DirectionalLight(0xfff2df,2.94)
  sun.position.set(-2.5,5.1,2.9)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-2.6,right:2.6,top:2.6,bottom:-2.6,near:.2,far:14})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.setScalar(offline===true?3072:1024)
  sun.shadow.normalBias=.0024
  sun.shadow.bias=-.00015
  sun.shadow.radius=2
  root.add(sun,sun.target)
  const edge=new T.DirectionalLight(0xdde9ff,1.14)
  edge.position.set(1.7,2,-4)
  scene.add(edge)
  const fill=new T.DirectionalLight(0xfff5e7,.88)
  fill.position.set(3,-3,1.5)
  scene.add(fill)
  const ground=new T.Mesh(new T.PlaneGeometry(18,18),new T.ShadowMaterial({opacity:.105,color:0x69411f,transparent:true,depthWrite:false}))
  ground.rotation.x=-Math.PI/2
  ground.position.y=-.264
  ground.receiveShadow=true
  ground.material.fog=false
  scene.add(ground)
  const mapCanvas=document.createElement('canvas')
  mapCanvas.width=mapCanvas.height=128
  const ctx=mapCanvas.getContext('2d')
  const fade=ctx.createRadialGradient(64,64,0,64,64,64)
  ;[1,.87,.61,.29,.1,.02,0].forEach((a,i)=>fade.addColorStop(i/6,'rgba(255,255,255,'+a+')'))
  ctx.fillStyle=fade
  ctx.fillRect(0,0,128,128)
  const shade=new T.CanvasTexture(mapCanvas)
  const shadow=(w,d,opacity)=>{
    const mat=new T.MeshBasicMaterial({map:shade,color:0x4e2a0a,transparent:true,opacity,depthWrite:false})
    const o=new T.Mesh(new T.PlaneGeometry(w,d),mat)
    o.rotation.x=-Math.PI/2
    scene.add(o)
    return o
  }
  const pool=shadow(4.5,4.45,.2)
  const {arrange,saved}=assembly(model,shadow)
  const float=river(scene)
  let width,height
  function resize(w,h,pixelRatio=1){
    width=w;height=h
    renderer.setPixelRatio(pixelRatio)
    renderer.setSize(w,h,false)
  }
  function draw({step=4,e=0,theta=views[0][0],elev=views[0][1],zoom=1,panX=0,panY=0,offset=0,time=0}={}){
    const amount=T.MathUtils.clamp(step-4,0,1)
    const enter=smooth(0,1,amount)
    const changed=arrange(Math.min(step,4),e,ground,pool)
    if(changed)renderer.shadowMap.needsUpdate=true
    float(amount,time,root)
    root.updateMatrixWorld(true)
    // The sun and shadow frustum move rigidly with the vessel. Reuse the
    // shadow texture at sea and update only its projection into world space.
    if(!changed)sun.shadow.updateMatrices(sun)
    const ratio=width/height
    const y=.038+e*.205+.04*enter
    const top=smooth(.54,1.45,Math.abs(elev))
    const mid=smooth(.54,1.05,Math.abs(elev))*(1-smooth(1.15,1.5,Math.abs(elev)))
    const broad=lerp(2.84,3.48,top)+mid*.61+.85*e*(1-top*.5)
    const factor=lerp(.78,1,smooth(1,1.51,step))
    const dry=Math.max(broad,4.18/ratio)*factor/zoom
    const baseRiver=Math.max(3.22+top*.88,4.82/ratio)
    const wet=baseRiver/T.MathUtils.clamp(zoom,.8,1.63)
    const H=lerp(dry,wet,enter)
    const extra=offset/height*H
    const inRiver=amount>0
    camera=inRiver?perspective:ortho
    let distance=8
    if(inRiver){
      const focus=1.49-.41*smooth(4.9,9.4,wet)
      // Converge from a nearly parallel projection into a low tracking shot.
      distance=H/lerp(.002,1/focus,smooth(0,.54,amount))
      distance=lerp(distance,Math.min(8.75,distance),smooth(.41,.78,amount))
      camera.fov=2*Math.atan(.5*H/distance)*180/Math.PI
      camera.aspect=ratio
      camera.far=distance+120
      camera.near=Math.max(.065,distance-8)
      camera.updateProjectionMatrix()
      camera.projectionMatrix.elements[8]=(-panX*2)/(H*ratio)
      camera.projectionMatrix.elements[9]=2*(extra-panY)/H
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    }else{
      camera.left=-H*ratio*.5-panX
      camera.right=H*ratio*.5-panX
      camera.top=.5*H+extra-panY
      camera.bottom=-.5*H+extra-panY
      camera.updateProjectionMatrix()
    }
    const pitch=lerp(elev,Math.max(.128,elev*(.409+.591*top)),enter)
    camera.position.set(distance*Math.sin(theta)*Math.cos(pitch),distance*Math.sin(pitch)+y,distance*Math.cos(theta)*Math.cos(pitch))
    camera.lookAt(0,y,0)
    const floor=1-smooth(0,.49,amount)
    ground.visible=elev>.10&&floor>0
    ground.material.opacity=.105*smooth(.10,.31,elev)*floor
    pool.visible=elev>.045&&floor>0
    pool.material.opacity=.21*smooth(1,1.51,step)*floor
    for(const {shade} of saved){
      shade.visible=shade.userData.opacity>0&&elev>.045&&floor>0
      shade.material.opacity=shade.userData.opacity*floor
    }
    renderer.render(scene,camera)
    return H
  }
  const ray=new T.Raycaster()
  function pick(nx,ny){
    ray.setFromCamera({x:nx,y:ny},camera)
    const hit=ray.intersectObject(root,true).find(h=>{
      let o=h.object
      while(o){if(!o.visible)return false;o=o.parent}
      return true
    })
    if(!hit)return null
    const obj=hit.object
    if(obj.parent.parent===skins)return 'skin'
    if(obj.parent===lashings)return 'tie'
    if(obj.parent===deck)return obj.userData.part==='交叉绑结'?'willow':'wood'
    return obj.parent===gear?'rope':'oar'
  }
  return {resize,draw,pick}
}

