import { MathUtils, BufferGeometry, Float32BufferAttribute, Color, Mesh, MeshStandardMaterial } from 'three'

const {smoothstep, lerp, clamp}=MathUtils
const {sin,cos,abs,floor,min,max}=Math
// All measurements are in metres. The central courtyard uses the actual
// construction model; the neighbours have different widths and depths.
const sites=[
  [0,4.25,0,1,1], [-20,2,.13,1.09,.92], [-39,6,.17,.93,1.01],
  [22,3,-.09,1.13,1.04], [42,0,-.12,.92,.91],
  [-33,-19,.23,1.09,1], [-13,-22,.055,.94,.93], [4,-21,-.08,.97,1.02],
  [24,-24,-.14,.95,1], [41,-25,-.24,1.02,.96],
  [-22,-44,.18,.95,.91], [-4,-45,-.04,1.1,.94],
  [-29,28,-.08,1.12,1.04], [-8,29,-.16,.98,.98], [25,27,-.12,1.06,.91]
]
const bench=(x,z)=>-.116*(z-4.25)+.0037*x*x+.55*sin(x*.13)
export const lots=sites.map(([x,z,yaw,w,d],index)=>{
  const c=cos(yaw),s=sin(yaw),y=bench(x,z)
  return {x,y,z,yaw,w,d,c,s,index,
    world:(u,v)=>[x+c*w*u+s*d*v,z-s*w*u+c*d*v]}
})
const spine=z=>12-3.1*sin(z*.082)+.045*max(0,-z)
const streets=[[-32,-31,16],[-9,-43,48],[16,-57,53],[41,-36,30]]
const lane=(x,z)=>z+1.6*sin(x*.093+.6)-.046*x
const segments=lots.map(lot=>{
  const [x,z]=lot.world(0,7.42)
  const end=lane(x,streets.find(([v])=>v>z)[0])
  return {x,z,dz:end-z,dx:lot.s*(end-z)}
})
function hash(x,z) {
  let h=Math.imul(x,374761393)+Math.imul(z,668265263)
  h=Math.imul(h^(h>>>13),1274126177)
  return ((h^(h>>>16))>>>0)/4294967296
}
function noise(x,z){
  const a=floor(x),b=floor(z)
  const i=smoothstep(x-a,0,1),j=smoothstep(z-b,0,1)
  return lerp(lerp(hash(a,b),hash(a+1,b),i),lerp(hash(a,b+1),hash(a+1,b+1),i),j)
}

// Native Terrarium grid, bilinear sampling at the latitude of the tile.
export function elevation(rgba) {
  const heights=new Float32Array(256*256)
  for(let i=0;i<heights.length;i++){
    const j=i*4
    heights[i]=rgba[j]*256+rgba[j+1]+rgba[j+2]/256-32768
  }
  const m=40075016.686/2**21/Math.cosh(Math.PI*(1-2*3213.5/8192))
  return (x,z)=>{
    const a=clamp(144+x/m,0,254.999),b=clamp(124+z/m,0,254.999)
    const i=floor(a)+256*floor(b),u=a%1,v=b%1
    return lerp(lerp(heights[i],heights[i+1],u),lerp(heights[i+256],heights[i+257],u),v)-1708
  }
}

// Cut level pads into the local hillside. Beyond the village the broad
// ridges and gullies follow the elevation raster, with narrower field banks.
export function landscape(dem) {
  function sample(x,z){
    const r=Math.hypot(x,z)
    const field=noise(.063*x,.051*z)
    const drift=noise(.29*x,.29*z)
    const rough=noise(1.3*x,z*1.3)
    let pad=1000,level=0,trail=1000,road=abs(x-spine(z))
    if(r<100){
      for(const {x:cx,y,z:cz,w,d,c,s} of lots) {
        const dx=x-cx,dz=z-cz
        const gap=max(abs(c*dx-s*dz)-5.98*w,abs(s*dx+c*dz)-8.09*d)
        if(gap<pad){pad=gap;level=y}
      }
      for(const seg of segments){
        const t=clamp((z-seg.z)/seg.dz,0,1)
        trail=min(trail,Math.hypot(x-seg.x-t*seg.dx,z-seg.z-t*seg.dz))
      }
    }
    for(const [v,left,right] of streets){
      const a=clamp(x,left,right)
      road=min(road,Math.hypot(z-lane(a,v),x-a)*1.31)
    }
    const around=smoothstep(r,47,155)
    const wave=1.9*noise(x*.034,z*.026)+.45*field-1
    const local=bench(clamp(x,-88,88),z)+wave
    const land=lerp(local,dem(x,z)+wave*2,around)
    const f=land/2.25,band=f-floor(f)
    const bank=smoothstep(band,.63,.99)
    const path=min(road,trail*2.25)
    const tillage=smoothstep(pad,.6,7)*smoothstep(path,2,6)*(1-smoothstep(r,128,380))
    const h=land+2.25*tillage*.82*(bank-band)+(.11*drift+.08*rough)*smoothstep(path,1,3)
    const y=lerp(level+.024,h,smoothstep(pad,.16,4.85))
    return {y,pad,road,trail,path,rough,field,drift,tillage,band}
  }
  return sample
}

export function ground(sample,texture) {
  // Concentrate triangles around paths and foundations, then progressively
  // widen the spacing until it matches the source relief in the distance.
  const axis=[0]
  for(let x=.66;x<1610;x+=max(.66,min(21,(x-44)*.068)))axis.push(x)
  axis.unshift(...axis.slice(1).reverse().map(n=>-n))
  const n=axis.length,points=[],faces=[],uv=[],colors=[]
  const snow=new Color(0xdbe2ed),soil=new Color(0xa48365),grass=new Color(0x99734e)
  const path=new Color(0xb49677),ice=new Color(0xc0c3c6),color=new Color()
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=axis[i],z=axis[j],k=j*n+i
    const {y,pad,road,trail,rough,field,drift,tillage,band}=sample(x,z)
    points.push(x,y,z)
    uv.push(x/10,z/10)
    if(i&&j)faces.push(k-n-1,k-1,k,k-n-1,k,k-n)
    const bank=tillage*smoothstep(band,.54,.72)*(1-smoothstep(band,.96,1))
    const dust=.26*field+.45*drift+.29*rough+.41*bank
    color.copy(snow).lerp(grass,smoothstep(dust,.63,.96)*.87)
    const edge=road+.55*(drift-.5)+.31*(rough-.5)
    const rut=1-smoothstep(abs(road-.82),.08,.39)
    color.lerp(ice,.63*(1-smoothstep(edge,1.95,2.73)))
    color.lerp(path,(1-smoothstep(edge,1.28,2.26))*(.39+.39*rut+.2*rough))
    color.lerp(soil,.72*(1-smoothstep(trail+.29*(rough-.5),.45,1.16)))
    const shade=.76+.24*smoothstep(abs(pad),0,1.45)
    color.multiplyScalar(shade*(.99+.16*field+.14*rough))
    colors.push(color.r,color.g,color.b)
  }
  const geometry=new BufferGeometry()
  for(const [key,values] of Object.entries({position:points,color:colors,uv})){
    geometry.setAttribute(key,new Float32BufferAttribute(values,key==='uv'?2:3))
  }
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  const {normal,color:attr}=geometry.attributes
  for(let k=0;k<normal.count;k++){
    color.fromBufferAttribute(attr,k)
    const steep=1-smoothstep(normal.getY(k),.67,.97)
    color.lerp(soil,.78*steep)
    attr.setXYZ(k,color.r,color.g,color.b)
  }
  const mesh=new Mesh(geometry,new MeshStandardMaterial({vertexColors:true,map:texture,roughness:1}))
  mesh.receiveShadow=true
  mesh.name='黄土坡地与村路'
  return mesh
}
