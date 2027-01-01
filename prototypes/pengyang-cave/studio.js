import * as T from 'three'
import { buildCave } from './model.js'
import { smooth, length, height, drainZ } from './terrain.js'
import { countryside } from './landscape.js'

export const views={
  outside:[.296,.064,1],
  front:[0,.043,1],
  section:[1.19,.205,1.016],
  drainage:[.12,1.16,1],
  glass:[1.03,.42,1],
  inside:[0,-.196,1]
}
// Direction marks are teaching aids, outside the exported architectural mesh.
function runoff(){
  const marks=new T.Group()
  const color=new T.MeshBasicMaterial({color:0x146578,side:T.DoubleSide})
  for(const sign of [-1,1])for(const start of [.38,2.08,3.78]){
    const points=[]
    for(const [dx,dz] of [[0,-.049],[.88,-.049],[.88,-.17],[1.27,0],[.88,.17],[.88,.049],[0,.049]]){
      const x=sign*(start+dx)
      points.push(x,height(x,drainZ)+.11,drainZ+dz)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(points,3))
    g.setIndex([0,1,5,0,5,6,2,3,4])
    marks.add(new T.Mesh(g,color))
  }
  return marks
}
const origin=new T.Vector3()
const clamp=T.MathUtils.clamp
export async function studio(canvas,maps,still=false){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:still})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.shadowMap.autoUpdate=false
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(27,1,.045,540)
  scene.fog=new T.FogExp2(0xe6d8bd,.009)
  const cave=buildCave()
  const flows=runoff()
  scene.add(cave.root,flows)
  const loader=new T.TextureLoader(),textures={}
  await Promise.all(Object.entries(maps).map(async ([key,url])=>{
    const tex=await loader.loadAsync(url)
    tex.wrapS=tex.wrapT=T.RepeatWrapping
    tex.colorSpace=T.SRGBColorSpace
    tex.anisotropy=Math.min(6,renderer.capabilities.getMaxAnisotropy())
    tex.flipY=false
    textures[key]=tex
    for(const m of cave.materials.values()){
      if(m.userData.map!==key)continue
      m.map=tex
      if(key==='fu'){
        // Keep the gilded lettering legible under the persimmon's shadow.
        m.emissiveMap=tex
        m.emissive.setRGB(.38,.33,.24)
      }else{
        m.bumpMap=tex
        m.bumpScale=key==='loess'?.046:.019
      }
    }
  }))
  const land=countryside(textures.loess)
  scene.add(land.root)
  const sun=new T.DirectionalLight(0xffe7c7,2.95)
  sun.position.set(-9,10,8)
  sun.target.position.set(0,1,-1)
  sun.castShadow=true
  sun.shadow.mapSize.setScalar(still?3072:1536)
  Object.assign(sun.shadow.camera,{left:-10,right:10,top:9,bottom:-9,near:.8,far:33})
  sun.shadow.camera.updateProjectionMatrix()
  Object.assign(sun.shadow,{bias:-.00018,normalBias:.012,radius:2.1})
  scene.add(sun,sun.target)
  const sky=new T.HemisphereLight(0xd6ebff,0xe7c7b4,1.61)
  const fill=new T.DirectionalLight(0xe9efff,.98)
  fill.position.set(4,3,-6)
  const lamp=new T.PointLight(0xffcf87,12,6,1.78)
  lamp.position.set(-.15,2.48,-3.1)
  const bounce=new T.PointLight(0xffebca,4,5,1.69)
  bounce.position.set(.6,1.78,-1.03)
  scene.add(sky,fill,lamp,bounce)
  const cast=new T.Raycaster()
  function pick(x,y){
    cast.setFromCamera(new T.Vector2(x,y),camera)
    const objects=[]
    cave.root.traverseVisible(o=>{if(o.isMesh&&!o.material.transparent)objects.push(o)})
    return cast.intersectObjects(objects,false)[0]?.object.name
  }
  function resize(w,h,pixelRatio=1){
    renderer.setPixelRatio(pixelRatio)
    renderer.setSize(w,h,false)
    camera.aspect=w/h
  }
  let last
  function draw({stage=4,mode='outside',angle=views[mode][0],elevation=views[mode][1],zoom=views[mode][2],door=0,panX=0,panY=0}={}){
    const key=[stage,mode,door].join('/')
    if(last!==key){
      cave.set(stage,mode,door)
      renderer.shadowMap.needsUpdate=true
      last=key
    }
    const section=mode==='section',indoors=mode==='inside',draining=mode==='drainage'
    flows.visible=draining&&stage>=1
    const depth=length*smooth(1,2,stage)
    lamp.intensity=(indoors?13:6)*smooth(2,5,depth)
    bounce.intensity=depth>1?(indoors?6:2):0
    sky.intensity=indoors?1.67:1.87
    if(indoors){
      camera.fov=clamp((camera.aspect<1?96:79)/zoom,33,105)
      const z=-Math.min(.265+3.68*smooth(-.15,.98,-Math.cos(angle)),depth*.78)
      camera.position.set(0,1.53,z)
      camera.rotation.order='YXZ'
      camera.rotation.set(elevation,-angle,0)
    }else{
      const front=mode==='front',courtyard=mode==='outside'||front
      camera.fov=mode==='outside'?44:front?39:30
      const dir=new T.Vector3().setFromSphericalCoords(1,Math.PI/2-elevation,angle)
      const right=new T.Vector3(Math.cos(angle),0,-Math.sin(angle))
      const up=new T.Vector3().crossVectors(dir,right)
      const center=courtyard?new T.Vector3(0,front?2.29:3.07,.32):
        draining?new T.Vector3(0,4.94,-1.33):new T.Vector3(section?-2.34:0,section?2.15:1.95,-1.59)
      // Fit a projected envelope of the bank and forecourt, allowing room
      // for the irregular ridge without shrinking the façade on tall screens.
      let distance=0
      const slope=Math.tan(camera.fov*Math.PI/360)
      const profile=draining?[[3.35,0],[6.14,0],[5.7,-3.6]]:[[-.95,4.9],[.1,4.9],[6.13,0],[6.02,-5.6],[5.65,-8.1],[-.94,-8.1]]
      for(const x of [-5.45,section?0:5.45])for(const [y,z] of profile){
        origin.set(x,y,z).sub(center)
        distance=Math.max(distance,origin.dot(dir)+Math.max(Math.abs(origin.dot(up)),Math.abs(origin.dot(right))/camera.aspect)/slope)
      }
      distance*=1.11
      if(courtyard){
        // Frame the facade and foreground at eye level, returning to the
        // full-bank envelope when the visitor flies over or behind the roof.
        const h=front?5.93:11.3,w=front?6.34:12.8
        const eye=Math.max(h,w/camera.aspect)/(2*slope)
        const wide=Math.max(smooth(.12,.68,elevation),smooth(.15,.95,1-Math.cos(angle)))
        distance=T.MathUtils.lerp(eye,distance,wide)
        center.z-=wide*1.91
      }
      center.addScaledVector(right,panX).addScaledVector(up,panY)
      camera.position.copy(center).addScaledVector(dir,distance/zoom)
      camera.lookAt(center)
    }
    land.update(stage,mode,camera)
    camera.updateProjectionMatrix()
    renderer.render(scene,camera)
  }
  return {draw,pick,resize,root:cave.root}
}
