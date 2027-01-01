import * as T from 'three'
import { createHouse } from './house.js'
import { arrange, focus, plinthDepth } from './motion.js'
import { createVillage, loadTerrain } from './village.js'
import { winterSky } from './weather.js'
import { lots } from './landscape.js'

const { smoothstep, lerp } = T.MathUtils
const v = new T.Vector3()
const signs = [1,-1]

// The plinth must fit through a full turn, including its diagonal in plan.
// Use its furthest corner from the pivot, independent of yaw and pitch.
function orbitHeight({y,z,extent},aspect) {
  const radius=Math.hypot(5.96,z+3.68)
  const full=Math.max(2.06*Math.hypot(radius,y+.58),2.16*radius/aspect)
  return full*extent
}

// Only the pre-composed stills and film use a tight silhouette crop.
function shotBounds(camera,step,yard,extent,aspect) {
  let min=Infinity,max=-Infinity,wide=0
  function include(a,b,c) {
    v.set(a,b,c).applyMatrix4(camera.matrixWorldInverse)
    min=Math.min(min,v.y)
    max=Math.max(max,v.y)
    wide=Math.max(wide,Math.abs(v.x))
  }
  const rise=smoothstep(step,3,4)
  for(const s of signs){
    for(const t of signs) {
      const end=t>0 ? 3.99+8.35*yard : -3.65
      include(s*5.95,-.58,end)
      include(s*5.95,0,end)
      include(s*5.28,.77+rise*2.46,t*3.56)
    }
    include(s*5.35,.77+rise*4.38,0)
    if(yard) {
      include(s*5.86,3.86*yard,3.96)
      include(s*5.86,3.86*yard,3.96+6.87*yard)
    }
  }
  return {height:Math.max((max-min)*1.125,wide*2.32/aspect)*extent,shift:(max+min)/2}
}

export function frameHouse(camera,aspect,{step,cut,theta,elev,zoom,dx,dy},print=false) {
  const pivot=focus(step,cut,print)
  // A fixed yaw/pitch basis also works directly overhead, where lookAt's
  // default up vector would be parallel to the viewing direction.
  camera.rotation.set(-elev,theta,0,'YXZ')
  camera.position.set(0,0,40).applyQuaternion(camera.quaternion).add(pivot)
  camera.updateMatrixWorld()
  const bounds=print ? shotBounds(camera,step,smoothstep(step,7,8),pivot.extent,aspect)
    : {height:orbitHeight(pivot,aspect),shift:0}
  const h=lerp(bounds.height,Math.max(7.13,8.15/aspect),cut)/zoom
  const shift=lerp(bounds.shift,0,cut)
  camera.left=h*(-aspect*.5-dx)
  camera.right=h*(aspect*.5-dx)
  camera.top=shift+h*(.5+dy)
  camera.bottom=shift+h*(-.5+dy)
  camera.updateProjectionMatrix()
  return {pivot,h,shift}
}

function contactMap() {
  // Soft contact below the display plinth. This layer stays out of the GLB.
  const tex=document.createElement('canvas')
  tex.width=tex.height=256
  const ctx=tex.getContext('2d')
  ctx.filter='blur(10px)'
  ctx.fillRect(17,17,222,222)
  return new T.CanvasTexture(tex)
}

export async function studio(canvas, maps, print=false) {
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:print})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.shadowMap.autoUpdate=false
  renderer.outputColorSpace=T.SRGBColorSpace
  const scene=new T.Scene()
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,110)
  const panorama=new T.PerspectiveCamera(46,1,.29,3000)
  const terrain=await loadTerrain(HOUSE_ASSETS.terrain)
  let village,weather,active=camera
  const model=createHouse()
  const {root,materials,layers}=model
  scene.add(root)
  const loader=new T.TextureLoader()
  await Promise.all(Object.entries(maps).map(async ([key,url])=>{
    const map=await loader.loadAsync(url)
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
    map.colorSpace=T.SRGBColorSpace
    materials[key].map=map
    materials[key].bumpMap=map
    materials[key].bumpScale=key==='wood' ? .016:.029
  }))
  const hemi=new T.HemisphereLight(0xfff9eb,0xe0bc97,1.43)
  scene.add(hemi)
  const sun=new T.DirectionalLight(0xffebc9,2.54)
  sun.position.set(-6,12,10)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-12,right:12,bottom:-12,top:12,near:.5,far:42})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.setScalar(print===true?4096:2048)
  sun.shadow.normalBias=.012
  sun.shadow.bias=-.00012
  sun.shadow.radius=2.5
  scene.add(sun,sun.target)
  const side=new T.DirectionalLight(0xc5ddff,1.04)
  side.position.set(4,4,-6)
  scene.add(side)
  const shadow=new T.Mesh(new T.PlaneGeometry(1,1),
    new T.MeshBasicMaterial({map:contactMap(),transparent:true,opacity:.29,depthWrite:false}))
  shadow.rotation.x=-Math.PI/2
  shadow.position.y=-.579
  scene.add(shadow)
  const floor=new T.Mesh(new T.PlaneGeometry(60,60),
    new T.ShadowMaterial({opacity:.104,color:0x6c4928,transparent:true,depthWrite:false}))
  floor.rotation.x=-Math.PI/2
  floor.position.y=-.584
  floor.receiveShadow=true
  scene.add(floor)
  const roof=layers.filter(it=>it.roof).flatMap(it=>it.group.children)
  const fading=new Map()
  const solid=new Map()
  for(const mesh of roof){
    const original=mesh.material
    solid.set(mesh,original)
    if(!fading.has(original)){
      const transparent=original.clone()
      transparent.transparent=true
      fading.set(original,transparent)
    }
  }
  let width=1,height=1,previous=''
  function resize(w,h,ratio=1) {
    width=Math.max(1,w)
    height=Math.max(1,h)
    renderer.setPixelRatio(ratio)
    renderer.setSize(width,height,false)
  }

  function prepareVillage(){
    if(village)return
    village=createVillage(terrain,materials)
    village.root.visible=false
    scene.add(village.root)
    weather=winterSky(scene,village,sun,hemi,side)
  }
  function environment(outside){
    if(outside===(active===panorama))return
    if(outside)prepareVillage()
    active=outside?panorama:camera
    shadow.visible=floor.visible=!outside
    village.root.visible=outside
    const radius=outside?76:12
    Object.assign(sun.shadow.camera,{left:-radius,right:radius,bottom:-radius,top:radius,far:outside?340:42})
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.normalBias=outside?.055:.012
    sun.shadow.radius=outside?1.65:2.5
    if(!outside){
      scene.fog=null
      sun.color.set(0xffebc9)
      sun.intensity=2.54
      sun.position.set(-6,12,10)
      hemi.color.set(0xfff9eb)
      hemi.groundColor.set(0xe0bc97)
      hemi.intensity=1.43
      side.intensity=1.04
    }
    renderer.shadowMap.needsUpdate=true
  }
  function draw({step=7, lift=0, cut=0, theta=.51, elev=.392, zoom=1, dx=0, dy=0,
    town=0,dusk=0,storm=0,cx=0,cy=0,cz=0,time=0}) {
    environment(town>0)
    const key=[step,lift,cut,dusk].join('/')
    if(key!==previous){
      arrange(layers,step,lift,cut)
      const opacity=1-smoothstep(lift,.20,1)
      for(const mat of fading.values())mat.opacity=opacity
      for(const mesh of roof){
        const material=solid.get(mesh)
        mesh.material=opacity<1?fading.get(material):material
        mesh.castShadow=lift<.43
      }
      renderer.shadowMap.needsUpdate=true
      previous=key
    }
    const yard=smoothstep(step,7,8)
    const extension=print?8.35*yard:plinthDepth(step)
    shadow.scale.set(13.63,1.14*(7.64+extension),1)
    shadow.position.z=.17+extension/2
    sun.position.z=10+4*yard
    sun.target.position.z=4*yard
    const aspect=width/height
    const {pivot:{x,y,z},h,shift}=frameHouse(camera,aspect,{step,cut,theta,elev,zoom,dx,dy},print)
    if(town>0){
      const vertical=Math.max(73,126/aspect)/zoom
      const angle=lerp(7,45,smoothstep(town,0,.85))
      const distance=h*Math.pow(vertical/h,town)/2/Math.tan(T.MathUtils.degToRad(angle/2))
      const target=v.set(lerp(x,cx,town),lerp(y,cy+3.45,town),lerp(z,cz+3,town))
      panorama.position.set(Math.sin(theta)*Math.cos(elev),Math.sin(elev),
        Math.cos(theta)*Math.cos(elev)).multiplyScalar(distance).add(target)
      panorama.lookAt(target)
      panorama.fov=angle
      panorama.aspect=aspect
      panorama.updateProjectionMatrix()
      panorama.projectionMatrix.elements[8]=-2*dx/aspect
      panorama.projectionMatrix.elements[9]=2*(dy+shift*(1-town)/h)+.095*town*(1-smoothstep(zoom,1,2))
      panorama.projectionMatrixInverse.copy(panorama.projectionMatrix).invert()
      weather(panorama,town,dusk,storm,time)
      renderer.render(scene,panorama)
      return
    }
    renderer.render(scene,camera)
  }
  const ray=new T.Raycaster()
  function pick(x,y) {
    ray.setFromCamera({x:x/width*2-1,y:1-2*y/height},active)
    if(active===panorama){
      const hit=ray.intersectObjects([...village.homes,root],true).find(hit=>hit.object.parent.visible)
      if(!hit)return
      return lots[hit.object.parent.userData.lot??0]
    }
    const hit=ray.intersectObjects(layers.filter(it=>it.group.visible).map(it=>it.group),true)[0]
    return hit?.object.parent.name
  }
  function project(point) {
    v.set(...point).project(active)
    return [(1+v.x)*width/2,(1-v.y)*height/2]
  }
  return {resize,draw,pick,project,root,prepareVillage}
}
