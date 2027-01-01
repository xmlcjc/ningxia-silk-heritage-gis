import * as T from 'three'

const {lerp,smoothstep}=T.MathUtils
const skyVertex=`
  varying vec3 direction;
  void main(){
    direction=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    gl_Position.z=gl_Position.w;
  }`
const skyFragment=`
  varying vec3 direction;
  uniform vec3 haze, sky, light;
  uniform float dusk, storm;
  void main(){
    vec3 d=normalize(direction);
    float gradient=1.-exp(-max(d.y,0.)*4.);
    vec3 color=mix(haze,sky,gradient);
    float halo=pow(max(dot(light,d),0.),12.);
    color+=vec3(1.,.79,.54)*halo*(.37+.76*dusk)*(1.-storm);
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
  }`
const tint=(a,b,c,dusk,storm)=>new T.Color(a).lerp(new T.Color(b),dusk).lerp(new T.Color(c),storm)

function softDot(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=64
  const ctx=canvas.getContext('2d')
  const g=ctx.createRadialGradient(32,32,0,32,32,32)
  g.addColorStop(0,'white')
  g.addColorStop(.4,'rgba(255,255,255,.56)')
  g.addColorStop(1,'rgba(255,255,255,0)')
  ctx.fillStyle=g
  ctx.fillRect(0,0,64,64)
  return new T.CanvasTexture(canvas)
}

export function winterSky(scene,village,light,hemi,side) {
  const haze=new T.Color(),sky=new T.Color(),sun=new T.Vector3()
  const uniforms={haze:{value:haze},sky:{value:sky},light:{value:sun},dusk:{value:0},storm:{value:0}}
  const dome=new T.Mesh(new T.SphereGeometry(1900,32,16),new T.ShaderMaterial({
    vertexShader:skyVertex,fragmentShader:skyFragment,uniforms,side:T.BackSide,depthWrite:false
  }))
  dome.renderOrder=-10
  village.root.add(dome)
  const fog=new T.Fog(0xffffff,52,900)
  const dot=softDot()
  let seed=712
  const random=()=>(seed=seed*16807%2147483647)/2147483647
  const flakes=Array.from({length:5200},()=>[random()*124,random()*75,random()*124])
  const smoke=village.chimneys.flatMap(pos=>Array.from({length:12},(_,i)=>[...pos,(i+random())/12]))
  function particles(n,size,opacity){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(n*3),3))
    const mat=new T.PointsMaterial({size,opacity,map:dot,transparent:true,depthWrite:false})
    const points=new T.Points(geo,mat)
    points.frustumCulled=false
    village.root.add(points)
    return points
  }
  const snow=particles(flakes.length,.24,.95),steam=particles(smoke.length,3.07,.17)
  const paper=new T.Color(0xf8f3e9)
  function update(camera,amount,dusk,storm,time) {
    const distance=camera.position.length()
    dome.position.copy(camera.position)
    const fade=smoothstep(amount,.01,.34)
    scene.fog=fog
    haze.copy(paper).lerp(tint(0xf5eddd,0xffce94,0xc0cbd5,dusk,storm),fade)
    sky.copy(paper).lerp(tint(0x517aae,0x78799b,0x738598,dusk,storm),fade)
    fog.color.copy(haze)
    fog.near=Math.max(0,distance-46)
    fog.far=distance+lerp(25,lerp(700,134,storm),fade)
    sun.set(lerp(-.85,.96,dusk),lerp(.61,.28,dusk),lerp(.58,.24,dusk)).normalize()
    light.position.copy(sun).multiplyScalar(155)
    light.target.position.set(0,0,0)
    light.color.copy(tint(0xffecd1,0xffaa64,0xd8e6f4,dusk,storm))
    light.intensity=lerp(lerp(3.02,3.38,dusk),.39,storm)
    hemi.color.copy(tint(0xbad6ff,0xaebbe8,0xd7e4f5,dusk,storm))
    hemi.groundColor.copy(tint(0xe7d8c7,0xd59f73,0x9aa6b7,dusk,storm))
    hemi.intensity=lerp(lerp(1.84,1.49,dusk),2.53,storm)
    side.intensity=.27
    uniforms.dusk.value=dusk
    uniforms.storm.value=storm
    snow.visible=storm>.001
    snow.material.opacity=storm
    if(snow.visible){
      const p=snow.geometry.attributes.position
      for(let i=0;i<flakes.length;i++){
        const [x,y,z]=flakes[i]
        p.setXYZ(i,((x+time*.814)%124)-62+.47*Math.sin(1.54*time+y),
          65-((y+time*(2.02+.018*z))%75),z-62+.21*Math.sin(time+x))
      }
      p.needsUpdate=true
    }
    const p=steam.geometry.attributes.position
    for(let i=0;i<smoke.length;i++){
      const [x,y,z,s]=smoke[i],t=(time*.15+s)%1
      p.setXYZ(i,x+(1+storm)*t*t*4+.46*t*Math.sin(t*9+x+time),y+.5+t*5.4,z+t*.92)
    }
    p.needsUpdate=true
    steam.material.opacity=fade*(.131-.065*storm)
  }
  return update
}
