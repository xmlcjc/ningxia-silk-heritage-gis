import * as T from 'three'
import {courtyard,inset,anchors} from './courtyard.js'
import {shot} from './motion.js'

const placeOnSite=([x,y,z])=>new T.Vector3(x-inset[0],y-inset[1],z-inset[2]).multiplyScalar(1000)
export function architecture(renderer,maps,isPrint){
  const yard=new T.Scene()
  const camera=new T.PerspectiveCamera(38,1,8,180000)
  const {root,materials}=courtyard()
  root.scale.setScalar(1000)
  root.position.copy(placeOnSite([0,0,0]))
  for(const key of ['loess','stone','wood']){
    materials[key].map=maps[key]
    materials[key].bumpMap=maps[key]
    materials[key].bumpScale=key==='wood'?3.5:6
  }
  yard.add(root)
  const sun=new T.DirectionalLight(0xffe9cb,2.68)
  const target=placeOnSite([0,0,6.2])
  sun.position.set(-6000,13000,8500).add(target)
  sun.target.position.copy(target)
  sun.castShadow=true
  // Bake the static architecture's shadows once for all camera positions.
  Object.assign(sun.shadow.camera,{left:-10100,right:10100,bottom:-10400,top:10400,near:80,far:42000})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.setScalar(isPrint?3072:2048)
  sun.shadow.normalBias=7
  sun.shadow.bias=-.00009
  sun.shadow.radius=2.5
  const rim=new T.DirectionalLight(0xd4e2ff,.94)
  rim.position.set(4,6,-7)
  yard.add(new T.HemisphereLight(0xfff9ec,0xd8b592,1.98),sun,sun.target,rim)
  const shadow=new T.Mesh(new T.PlaneGeometry(41000,40000),new T.ShadowMaterial({color:0x684325,opacity:.15,depthWrite:false}))
  shadow.rotation.x=-Math.PI/2
  shadow.position.copy(placeOnSite([0,-.58,4.4]))
  shadow.receiveShadow=true
  yard.add(shadow)
  const paper=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{alpha:{value:1}},depthWrite:false,depthTest:false,transparent:true,
    vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:'uniform float alpha;void main(){gl_FragColor=vec4(0.974,0.957,0.922,alpha);}'
  }))
  paper.renderOrder=99
  paper.frustumCulled=false
  yard.add(paper)
  let baked=false
  return (params)=>{
    const {step,ratio,yaw,pitch,zoom}=params
    const s=shot(step,ratio,yaw,pitch,zoom)
    const point=new T.Vector3(...s.focus)
    camera.aspect=ratio
    // Keep depth precision on the tiles as the camera retreats from the wall.
    // The complete yard fits within 19 m of the target in the aerial shot.
    camera.near=Math.max(s.radius*.02,s.radius-19000)
    camera.far=s.radius+35000
    camera.fov=T.MathUtils.radToDeg(2*Math.atan(s.span/(2*s.radius)))
    camera.updateProjectionMatrix()
    camera.position.setFromSphericalCoords(s.radius,Math.PI/2-s.pitch,s.yaw).add(point)
    camera.lookAt(point)
    camera.updateMatrixWorld()
    if(s.visibility>0){
      paper.visible=s.visibility<1
      paper.material.uniforms.alpha.value=1-s.visibility
      renderer.shadowMap.enabled=true
      renderer.shadowMap.type=T.PCFShadowMap
      renderer.shadowMap.autoUpdate=false
      renderer.shadowMap.needsUpdate=!baked
      renderer.render(yard,camera)
      renderer.shadowMap.enabled=false
      baked=true
    }
    const marks={}
    if(step>=6.7){
      for(const [id,a] of Object.entries(anchors)){
        if(step<7.7&&id!=='wall')continue
        const v=placeOnSite(a).project(camera)
        if(v.z>1||v.z< -1)continue
        marks[id]=[(v.x+1)/2,(1-v.y)/2]
      }
    }
    return {camera,marks,s}
  }
}
