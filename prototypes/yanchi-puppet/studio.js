import {workshop,prepare} from './workshop.js'
import {showDuel} from './duel.js'
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {clamp,mix,ease,pieces,pose,rods,stick,rad} from './rig.js'

const layer=(w,h)=>{
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  return canvas.getContext('2d',{willReadFrequently:false})
}
const rect=(ctx,x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
function circle(ctx,x,y,r,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()
}
function stain(image,color){
  const c=layer(image.width,image.height)
  c.drawImage(image,0,0)
  c.globalCompositeOperation='source-in'
  rect(c,0,0,image.width,image.height,color)
  return c.canvas
}
// The mask is also the hit surface. Narrow perforations must not select the
// front leather when another piece shows through the opening.
async function masks(data,work=false){
  const len=new DataView(data).getUint32(12,true)
  const gltf=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,len)))
  const sets={}
  await Promise.all(gltf.images.map(async image=>{
    const v=gltf.bufferViews[image.bufferView]
    const url=URL.createObjectURL(new Blob([new Uint8Array(data,28+len+(v.byteOffset||0),v.byteLength)],{type:'image/png'}))
    const map=new Image()
    map.src=url
    await map.decode()
    URL.revokeObjectURL(url)
    const {box,contours}=gltf.nodes.find(n=>n.extras?.pattern===image.name).extras
    const [,,w,h]=box,c=layer(map.width,map.height)
    c.drawImage(map,0,0)
    const px=c.getImageData(0,0,map.width,map.height)
    const alpha=new Uint8Array(w*h)
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)alpha[y*w+x]=px.data[((y*3+1)*map.width+x*3+1)*4+3]
    const edge=stain(map,'#52230f')
    const pixels=px.data
    for(let i=0;i<pixels.length;i+=4){
      const amount=(pixels[i]*.4+pixels[i+1]*.5+pixels[i+2]*.1)/255
      pixels[i]=153+amount*99;pixels[i+1]=78+amount*119;pixels[i+2]=28+amount*86
    }
    c.putImageData(px,0,0)
    const shadow=layer(map.width,map.height)
    shadow.drawImage(map,0,0)
    shadow.globalCompositeOperation='source-atop'
    rect(shadow,0,0,map.width,map.height,'rgba(42,9,8,.23)')
    sets[image.name]={box,map,raw:c.canvas,edge,lit:shadow.canvas,alpha}
    if(work)prepare(sets[image.name],contours)
  }))
  return sets
}
async function solid(data,invalidate){
  const canvas=document.createElement('canvas')
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true})
  if(!gl)return
  const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true,alpha:true})
  let lost=false
  canvas.addEventListener('webglcontextlost',()=>{lost=true;invalidate()})
  canvas.addEventListener('webglcontextrestored',()=>{lost=false;invalidate()})
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,1,7000)
  camera.position.z=3300
  const {scene:model}=await new GLTFLoader().parseAsync(data,'')
  const root=model.children[0]
  root.scale.setScalar(1)
  const nodes={}
  root.traverse(o=>{
    nodes[o.name]=o
    if(o.isMesh&&o.material.map){
      o.material.map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
      o.material.roughness=.93
      o.material.alphaTest=.14
    }
  })
  const key=new T.DirectionalLight(0xffefd9,1.85)
  key.position.set(-5,8,11)
  const rim=new T.DirectionalLight(0xffe6c9,1.34)
  rim.position.set(6,3,-10)
  scene.add(root,new T.HemisphereLight(0xfff7ed,0xffe5dd,1.91),key,rim)
  return (q,v,pins,length)=>{
    if(lost)return
    const {yaw,pitch,cx,cy,k,w,h}=v
    if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false)
    Object.assign(camera,{left:-cx/k,right:(w-cx)/k,top:cy/k,bottom:-(h-cy)/k})
    camera.updateProjectionMatrix()
    root.rotation.set(pitch,yaw,0,'XYZ')
    for(const [id,,,,,parent] of pieces){
      const o=nodes[id],a=q[id],b=parent?q[parent]:{x:0,y:0,z:0,a:0}
      const c=Math.cos(b.a*rad),s=Math.sin(b.a*rad),dx=a.x-b.x,dy=a.y-b.y
      o.position.set(dx*c+dy*s,dx*s-dy*c,a.z-b.z)
      o.rotation.z=-(a.a-b.a)*rad
      if(parent){
        const pin=nodes['pin-'+id]
        pin.visible=pins>.001;pin.scale.setScalar(pins)
      }
    }
    for(const id of rods){
      const r=stick(id,q),o=nodes['rod-'+id]
      o.visible=length>.001
      o.position.set(r.x,-r.y,r.z);o.rotation.z=-r.a;o.scale.y=Math.max(.001,length)
    }
    renderer.render(scene,camera)
    return canvas
  }
}
function hide(c,fade){
  c.save()
  c.globalAlpha=fade
  const outline=new Path2D('M-363 -326Q-286 -363 -194 -342Q-126 -333 -36 -354Q95 -366 150 -346Q232 -338 350 -354 Q385 -338 367 -216Q381 -70 364 6Q351 78 371 134Q401 230 358 331 Q252 355 126 341Q75 332 -8 352Q-96 363 -161 340Q-212 322 -329 351 Q-391 358 -369 237 Q-344 152 -377 72 Q-396 30 -371 -58 Q-362 -87 -377 -191Q-390 -268 -363 -326Z')
  const dye=c.createRadialGradient(-100,-92,12,0,0,511)
  dye.addColorStop(0,'#ffe5b7');dye.addColorStop(.85,'#d59957');dye.addColorStop(1,'#a35c33')
  c.fillStyle=dye;c.strokeStyle='#9d552f';c.lineWidth=3;c.fill(outline);c.stroke(outline)
  c.clip()
  let n=317
  const rand=()=>((n=(n*16807)%2147483647)/2147483647)
  for(let i=0;i<5400;i++)rect(c,rand()*780-390,rand()*736-368,rand()*3,rand()*2,'#7b3f1818')
  c.restore()
}
function brass(c,x,y,r){
  circle(c,x,y,r*1.28,'#381d11')
  const cap=c.createRadialGradient(x-r*.33,y-r*.45,.2,x,y,r)
  cap.addColorStop(0,'#ffefb5');cap.addColorStop(.7,'#d88c2e');cap.addColorStop(1,'#934413')
  circle(c,x,y,r,cap);circle(c,x,y,r*.28,'#572d18')
}
function pole(c,r,length){
  c.save();c.translate(r.x,r.y);c.rotate(r.a)
  const d=r.length*length,w=r.length>450?6:4.4
  rect(c,-w/2,0,w,d,'#613816');rect(c,-w*.36,0,w*.42,d,'#bc8543')
  for(let i=1;i<=3;i++)if(d>i*120)rect(c,-w*.65,i*120,w*1.3,3,'#492818')
  for(let i=1;i<=5;i++)if(d>i*3)rect(c,-w*.7,i*3,w*1.4,2,i%2?'#451b10':'#dc963d')
  c.restore()
}
function affine(v,z){
  const {cx,cy,k,yaw,pitch,screen,light}=v
  const factor=screen?(light+36)/(light+z):1
  const c=Math.cos(yaw),s=Math.sin(yaw),b=Math.sin(pitch),t=k*factor
  return new DOMMatrix([c*t,-s*b*t,0,Math.cos(pitch)*t,cx+s*z*t,cy+c*b*z*t-(factor-1)*115*k])
}
export async function studio(canvas,bytes,refresh,software=false){
  const ctx=canvas.getContext('2d'),overlay=layer(1,1)
  const [maps,render]=await Promise.all([masks(bytes,true),software?null:solid(bytes,refresh).catch(e=>{console.warn('使用皮片投影绘制',e);return null})])
  const craft=workshop(overlay,maps,hide)
  let cache=[],opponent
  async function loadOpponent(data){
    opponent=await masks(data)
  }
  function draw(opts){
    const {step,p,screen,light=750,zoom=1,yaw=0,pitch=0,panX=0,panY=0,selected='',pad=0,marks=false}=opts
    const {width:w,height:h}=canvas
    if(opts.duel!=null){
      showDuel(ctx,maps,opponent,opts.duel,w,h,pad)
      return
    }
    const assembly=opts.work!=null?0:ease((step-2)/.86)
    const pins=ease((step-2.84)/.16),length=ease(step-3)
    const q=pose(p,assembly)
    // Use a fixed camera for the screen so moving the lamp actually changes
    // the size of the projected image rather than refitting it to the frame.
    const scale=screen?1.096:1
    const k=zoom*Math.min((h-pad)/mix(774,810,assembly),w/mix(865,882,assembly))/scale
    const cy=(h+pad)/2+k*assembly*66+h*panY,cx=w*(.5+panX)-k*assembly*56
    const v={cx,cy,k,w,h,yaw:screen?0:yaw,pitch:screen?0:pitch,screen,light}
    const order=pieces.slice().sort((a,b)=>(a[2]-b[2])*Math.sign(Math.cos(v.yaw)))
    cache=order.map(([id,key])=>{
      const part=q[id]
      const m=affine(v,part.z).translate(part.x,part.y).rotate(part.a)
      return {id,key,map:maps[key],m}
    })
    if(overlay.canvas.width!==w||overlay.canvas.height!==h){overlay.canvas.width=w;overlay.canvas.height=h}
    const c=overlay
    c.resetTransform();c.clearRect(0,0,w,h)
    const mesh=opts.work==null&&step>=2&&!screen&&render?.(q,v,pins,length)
    let progress
    if(opts.work!=null)progress=craft(step,opts.work,affine(v,0))
    else if(mesh)c.drawImage(mesh,0,0)
    else{
      const bamboo=()=>{
        for(const key of rods){
          const r=stick(key,q)
          c.setTransform(affine(v,r.z));pole(c,r,length)
        }
      }
      if(length>0&&!screen&&Math.cos(v.yaw)>0)bamboo()
      for(const {id,map,m} of cache){
        const {box,map:image,edge,lit}=map
        c.save()
        if(!screen){
          const dz=affine(v,q[id].z-2*Math.sign(Math.cos(v.yaw)))
          const off=affine(v,q[id].z)
          c.setTransform(m.a,m.b,m.c,m.d,m.e+dz.e-off.e,m.f+dz.f-off.f)
          c.globalAlpha=.4+.6*ease(step)
          c.drawImage(edge,...box)
        }
        c.setTransform(m)
        c.globalAlpha=1
        if(screen)c.drawImage(lit,...box)
        else c.drawImage(image,...box)
        c.restore()
      }
      if(length>0&&!screen&&Math.cos(v.yaw)<0)bamboo()
      if(pins&&!screen)for(const {id,m} of cache)if(id!=='body'){
        c.setTransform(m);brass(c,0,0,4.9*pins)
      }
    }
    if(selected){
      const obj=cache.find(o=>o.id===selected)
      if(obj){
        c.save();c.setTransform(obj.m);c.globalAlpha=.18
        c.drawImage(stain(obj.map.map,'#fff5ad'),...obj.map.box);c.restore()
      }
    }
    ctx.clearRect(0,0,w,h)
    ctx.save()
    if(!screen){
      ctx.shadowBlur=k*(6+Math.abs(Math.sin(yaw))*7)
      ctx.shadowOffsetX=k*5;ctx.shadowOffsetY=k*8;ctx.shadowColor='#53230052'
    }else{
      ctx.filter='blur('+Math.max(.25,k*440/light)+'px)'
      ctx.globalAlpha=.95
    }
    ctx.drawImage(c.canvas,0,0);ctx.restore()
    if(marks&&step===4&&!screen){
      for(const item of cache.filter(o=>o.key==='hand'||o.key==='weapon')){
        const {e:x,f:y}=item.m,r=clamp(15*k,w/150,w/25)
        ctx.strokeStyle='#fff7cf';ctx.lineWidth=Math.max(1.6,k*1.6)
        ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke()
        ctx.strokeStyle='#a02c18';ctx.beginPath();ctx.arc(x,y,r+ctx.lineWidth,0,Math.PI*2);ctx.stroke()
      }
    }
    return {q,v,length,progress}
  }
  function pick(x,y,{q,v,length},radius){
    const pt=new DOMPoint(x,y)
    for(const {id,key,m} of cache){
      if((key==='hand'||key==='weapon'||key==='boot')&&Math.hypot(x-m.e,y-m.f)<radius)return id
    }
    for(let i=cache.length-1;i>=0;i--){
      const {id,map,m}=cache[i],pos=pt.matrixTransform(m.inverse())
      const [l,t,w,h]=map.box,u=Math.floor(pos.x-l),v=Math.floor(pos.y-t)
      if(u>=0&&v>=0&&u<w&&v<h&&map.alpha[v*w+u]>90)return id
    }
    if(!v.screen&&length>0)for(const key of rods){
      const r=stick(key,q),pos=pt.matrixTransform(affine(v,r.z).translate(r.x,r.y).rotate(r.a/rad).inverse())
      if(pos.y>0&&pos.y<r.length*length&&Math.abs(pos.x)<radius*.55/v.k)return key
    }
  }
  return {draw,pick,maps,loadOpponent,local:(v,x,y,z)=>new DOMPoint(x,y).matrixTransform(affine(v,z).inverse())}
}
