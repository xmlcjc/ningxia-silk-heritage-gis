import * as T from 'three'
import { workshop } from './parts.js'
import { landscape, ground, lots, elevation } from './landscape.js'
import { pitch, mainRoof, wingRoof, gateRoof, wingHead } from './roof.js'

const both=[-1,1],angle=Math.atan(pitch),slope=Math.hypot(1,pitch)
const snow=0xe5ecf6, wood=0x653823, tile=0x4b5058, grey=0x72685b
const orb=new T.SphereGeometry(1,8,6),rock=new T.IcosahedronGeometry(1)

// Keep the close-up model in the centre. Build lighter neighbours with
// the same gables, inward-facing lean-tos and tiled south entrance.
function homestead(kit,lot,chimneys){
  const {layer,box,place,part,random,flush,panel}=kit
  const {index,x,y,z,w,d,yaw,world}=lot
  const plaster=[0xd6a36f,0xe8c996,0xd2a06d,0xc09061,0xe5b77e][index%5]
  layer('第'+(index+1)+'户',0,0)
  place(0,0,-4.25)
  const solid=(...args)=>box('plain',...args)
  const clay=(...args)=>box('loess',...args)
  const pane=index%4===0?0xffc063:0xb98955
  function facade(cx,cz,width,h,side=0){
    const rot=side?[0,-side*Math.PI/2,0]:null
    const face=(color,u,v,depth,a,b,c)=>solid(color,cx+(side?-side*depth:u),v,cz+(side?u:depth),a,b,c,rot)
    face(wood,0,h*.5,0,width*.205,h,.13)
    face(0x3c251d,0,h*.5,.071,.042,h,.04)
    for(const s of both){
      face(0xc0371e,s*width*.112,h*.54,.094,.088,h*.91,.038)
      face(wood,s*width*.301,h*.67,0,width*.259,h*.53,.13)
      face(pane,s*width*.301,h*.67,.071,width*.224,h*.429,.025)
      for(let j=-2;j<=2;j++)face(wood,s*width*.301+width*.039*j,h*.67,.093,.047,h*.47,.027)
      face(wood,s*width*.301,h*.68,.093,width*.238,.044,.027)
    }
  }
  function roof(width,top,length,sign,cx,cz,wing=false){
    const count=Math.ceil(width/.32)
    const strip=(color,u,v,up,a,b,c)=>{
      const px=cx+(wing?-sign*v:u),pz=cz+(wing?u:sign*v)
      solid(color,px,top-v*pitch+up,pz,wing?c:a,b,wing?a:c,
        wing?[0,0,sign*angle]:[sign*angle,0,0])
    }
    if(index){
      strip(tile,0,length/2,-.063,width,.168,length*slope)
      strip(wood,0,length-.06,-.17,width,.142,.16)
    }
    const limit=index%4===1&&sign===1?.74:.94
    const phase=random()*6.28
    for(let j=0;j<count;j++){
      const u=width*((j+.5)/count-.5)
      const cover=Math.min(.997,limit+.054*Math.sin(u*2+phase)+.07*(random()-.52))
      if(index)strip(0x60646b,u,length/2,.025,.079,.053,length*slope)
      const depth=length*cover
      // Sink the bottom of the snow into the pans. Its upper face clears
      // the curved rolls even on the detailed central house.
      strip(snow,u,depth/2,.055,width/count,.112+random()*.021,depth*slope)
    }
    if(sign===1||wing){
      // A horizontal cap spans the ridge. Inclining it with one of the
      // slopes exposed the opposite edge through the snow.
      const cap=(color,h,span,thick,depth)=>solid(color,cx,top+h,cz,
        wing?depth:span,thick,wing?span:depth)
      if(index)cap(tile,.112,width+.11,.21,.24)
      cap(snow,index?.25:wing?.18:.363,width+.07,.084,wing?.232:.299)
    }
  }
  if(index){
    clay(plaster,0,1.835,0,9.84,3.22,5)
    solid(grey,0,.24,0,9.91,.51,5.08)
    for(const s of both) {
      place(s*4.74,0,-4.25,Math.PI/2)
      panel('loess',plaster,[[-2.5,3.36],[0,4.59],[2.5,3.36]],0,.35)
    }
    place(0,0,-4.25)
    facade(0,2.5,9.8,2.74)
    for(const x of [-4.56,-1.52,1.52,4.56])solid(wood,x,1.54,3,.17,3.05,.17)
    solid(0xb1997d,0,.126,2.985,10.12,.26,.97)
    for(const s of both){
      solid(grey,s*4.23,.21,7.27,2.73,.43,6.47)
      // One sloping prism instead of nine steps whose uphill corners
      // broke through the thin roof, especially where snow had melted.
      place(s*wingRoof.x,0,wingRoof.z-4.25,s>0?0:Math.PI)
      const head=u=>wingHead(u)-.105
      panel('loess',plaster,[[-1.335,.321],[1.335,.321],[1.335,head(1.335)],
        [-1.335,head(-1.335)]],0,6.38)
      place(0,0,-4.25)
      facade(s*2.9,7.27,6.38,1.87,s)
      for(const [a,b,c,d] of [[5.23,2.29,.91,.37],[5.5,3.29,.35,1.85],
        [5.5,10.96,.35,1.29],[3.37,11.72,4.65,.36]]){
        clay(0xbd8e5d,s*a,.818,b,c,1.636,d)
        solid(snow,s*a,1.657,b,c+.07,.098,d+.07)
      }
      solid(grey,1.105*s,1.107,11.72,.42,2.21,.54)
      solid(0xb73627,s*.84,1.1,11.886,.103,1.83,.039)
    }
    solid(wood,0,1.09,gateRoof.z,1.91,2.18,.26)
    solid(wood,0,2.251,gateRoof.z,gateRoof.width-.26,.236,.47)
    for(let j=0;j<16;j++)solid(0xba9c7d,0,.037,3.56+j*.52,1.41,.044,.484)
  }
  const {width,ridge,z:gateZ,run,capHeight}=gateRoof
  for(const s of both){
    roof(mainRoof.width,mainRoof.ridge,mainRoof.run,s,0,0)
    roof(wingRoof.width,wingRoof.ridge,wingRoof.run,s,(wingRoof.x+wingRoof.back)*s,wingRoof.z,true)
    if(index){
      solid(tile,0,ridge-pitch*run/2-.055,gateZ+s*run/2,width,.14,run*slope,[s*angle,0,0])
      for(const [cx,cy,cz,r] of [[1.205,1.84,12.09,.158],[1.94,2.56,3.14,.214]]){
        part(orb,'plain',0xcf2d13,s*cx,cy,cz,r,r*1.16,r)
        solid(0xd58d30,s*cx,cy-r*1.25,cz,.07,.21,.066)
      }
    }
    const cover=run-.03
    solid(snow,0,ridge-pitch*cover/2+.05,gateZ+s*cover/2,width+.03,.11,cover*slope,[s*angle,0,0])
  }
  if(index)solid(tile,0,ridge+capHeight-.076,gateZ,width+.07,.152,.169)
  solid(snow,0,ridge+capHeight+.028,gateZ,width+.09,.078,.188)
  const chimney=(index%3?1:-1)*(2.9+random())
  clay(0x865744,chimney,4.88,-1.05,.5,1.87,.48)
  solid(grey,chimney,5.798,-1.05,.61,.14,.58)
  solid(snow,chimney,5.89,-1.05,.6,.06,.57)
  if(index%3!==1){
    const [cx,cz]=world(chimney,-5.3)
    chimneys.push([cx,y+5.91,cz])
  }
  flush()
  const {group}=kit.layers.at(-1)
  group.position.set(x,y,z)
  group.scale.set(w,1,d)
  group.rotation.y=yaw
  group.userData.lot=index
}

function grove(kit,sample) {
  const {random,place,part,layer,rod,flush}=kit
  place()
  layer('冬树与田埂',0,0)
  const twigs=[]
  function branch(x,y,z,dx,dy,dz,r,depth){
    const end=[x+dx,y+dy,z+dz]
    if(depth>1)rod('plain',0x483626,[x,y,z],end,r,5,.58)
    else twigs.push(x,y,z,...end)
    if(depth===0)return
    for(let j=0;j<3;j++){
      const a=random()*Math.PI*2,b=(.36+random()*.46)*dy
      branch(...end,.49*dx+b*Math.cos(a),dy*(.45+random()*.43),
        .49*dz+b*Math.sin(a),r*.58,depth-1)
    }
  }
  const pine=new T.ConeGeometry(1,1,8)
  function tree(x,z,h,evergreen=false){
    const {pad,y,path}=sample(x,z)
    if(pad<1.05||path<2.27)return
    const foot=y-.25
    const trunk=h*.87
    rod('plain',0x584332,[x,foot,z],[x+.12,foot+trunk,z-.07],h*.023,6,.28)
    if(evergreen){
      for(let j=0;j<4;j++){
        const r=h*(.238-.032*j),b=foot+h*(.425+j*.133)
        part(pine,'plain',0x364637,x,b,z,r,h*.421,r)
        part(pine,'plain',0xbfcfd5,x,b+h*.042,z,r*.892,h*.374,r*.892)
      }
    }else{
      const wide=random()>.58
      for(let i=0;i<8;i++){
        const a=i*2.4+random()*.75
        const r=h*(wide?.28:.117)*(1-i*.078)
        branch(x+.065,foot+h*(.31+.064*i),z-.03,Math.cos(a)*r,
          h*(.14+.091*random()),Math.sin(a)*r,h*.012,2)
      }
    }
  }
  for(const lot of lots)for(const s of both) {
    const [cx,cz]=lot.world(s*8.41,random()*9-3)
    tree(cx,cz,4+random()*5.7)
    const [u,v]=lot.world(4*s,10)
    tree(u,v,3+random()*3.7)
    for(let j=0;j<7;j++){
      const x=u+random()*4-2,z=v+random()*2-1,{y,pad,path}=sample(x,z)
      if(pad<.28||path<1.82)continue
      const r=random()*.39+.16
      part(rock,'plain',0x82705d,x,y,z,r,r*.76,r*.91)
      part(rock,'plain',snow,x,y+.31*r,z,r*.79,r*.59,r*.72)
    }
  }
  for(let i=0;i<57;i++){
    const a=random()*Math.PI*2,r=51+random()*101
    const x=r*Math.sin(a),z=r*Math.cos(a),evergreen=random()>.42
    for(let j=0;j<4;j++)tree(x+random()*11,z+random()*7,4+random()*7,evergreen)
  }
  // Interrupted wooden fences mark the edges of fields.
  for(const [x,z,len] of [[-55,22,19],[34,23,17],[-25,43,24],[-9,-58,21],[19,39,16],[-48,-20,17]]){
    let prev
    for(let i=0;i<len;i++){
      const u=x+i*1.47,v=z+Math.sin(i*.26)*1.4
      const {y,path,pad}=sample(u,v)
      if(path<2.48||pad<1.7){prev=null;continue}
      rod('plain',wood,[u,y-.23,v],[u+.052,y+1.03,v],.071,5)
      for(const h of [.35,.83])if(prev)rod('plain',0x987458,[prev[0],prev[1]+h,prev[2]],[u,y+h,v],.053,5)
      prev=[u,y,v]
    }
  }
  flush()
  const lines=new T.BufferGeometry()
  lines.setAttribute('position',new T.Float32BufferAttribute(twigs,3))
  kit.root.add(new T.LineSegments(lines,new T.LineBasicMaterial({color:0x523e30,transparent:true,opacity:.64})))
}

export async function loadTerrain(url){
  const img=new Image()
  img.src=url
  await img.decode()
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=256
  const ctx=canvas.getContext('2d')
  ctx.drawImage(img,0,0)
  return elevation(ctx.getImageData(0,0,256,256).data)
}

export function createVillage(dem,materials) {
  const sample=landscape(dem)
  const kit=workshop(),chimneys=[]
  kit.materials.loess=materials.loess
  for(const lot of lots)homestead(kit,lot,chimneys)
  const homes=kit.root.children.slice()
  grove(kit,sample)
  kit.root.name='冬日村落'
  kit.root.add(ground(sample,materials.loess.map))
  return {root:kit.root,homes,chimneys}
}
