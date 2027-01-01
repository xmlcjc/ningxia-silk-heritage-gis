import { execFileSync } from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import {fileURLToPath} from 'node:url'
import path from 'node:path'
import sharp from 'sharp'
import * as T from 'three'
import {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js'
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {base,pose,rad,perform,actions,pieces,stick,rods} from './rig.js'

const dir=path.dirname(fileURLToPath(import.meta.url))
export const out=path.resolve(dir,'../../outputs/yanchi-puppet')
for(const rival of [false,true]){
const scratch=await fs.mkdtemp(path.join(os.tmpdir(),'yanchi-'))
await fs.mkdir(out,{recursive:true})
const images={}
const scale=3
const profile=rival?undefined:await sharp(path.join(dir,'profile.svg')).png().toBuffer()
const patterns=JSON.parse(execFileSync('python',[path.join(dir,'trace.py'),scratch,rival?'xiji':'main'],{input:profile,encoding:'utf8',windowsHide:true}))
for(const key of Object.keys(patterns)){
  const png=await sharp(path.join(scratch,key+'.png')).png({palette:true,colours:224,dither:.22}).toBuffer()
  images[key]=png
}
const rings=JSON.parse(execFileSync('python',[path.join(dir,'contours.py'),scratch],{encoding:'utf8',windowsHide:true}))
for(const key in images)await fs.unlink(path.join(scratch,key+'.png'))
await fs.rmdir(scratch)
const mat=(name,color,metalness=0,roughness=.76)=>new T.MeshStandardMaterial({name,color,metalness,roughness,side:T.DoubleSide})
const edge=mat('切口',0x5e2916)
const gold=mat('铜钉',0xe29b43,.51,.32)
const black=mat('缀线',0x4e1812)
const bamboo=mat('竹签',0x855326,.04)
const surfaces={}
for(const [key,loops] of Object.entries(rings)){
  const [x,y,w,h]=patterns[key].box
  const [outer,...holes]=loops.map(loop=>loop.map(([u,v])=>new T.Vector2(x+(u+.5)/scale,-y-(v+.5)/scale)))
  const shape=new T.Shape(outer)
  shape.holes=holes.map(hole=>new T.Path(hole))
  const depth=2.1
  const geometry=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false,steps:1})
  geometry.translate(0,0,-depth/2)
  const {uv,position}=geometry.attributes
  // The original PNG is inserted directly. glTF's texture origin is top-left.
  for(let i=0;i<uv.count;i++)uv.setXY(i,(position.getX(i)-x)/w,(-position.getY(i)-y)/h)
  const surface=new T.Mesh(mergeVertices(geometry),[mat(key,0xffffff),edge])
  surface.name='skin-'+key
  surface.userData={pattern:key,box:patterns[key].box,piercings:holes.length,contours:loops}
  surfaces[key]=surface
}
const root=new T.Group(),joints={},sticks={}
root.name=rival?'西吉皮影 · 图版右一':'皮影戏偶 · 名录插图'
root.userData={source:'《宁夏非物质文化遗产名录》皮影，图 '+(rival?'06a3':'06a5'),note:(rival?'':'侧脸和五官为教学补绘。')+'依照片提取并镜像，关节、遮挡处与操演配器为教学补配。未测绘，非盐池实物认定。'}
root.scale.setScalar(.00062)
function mesh(parent,name,g,m,z=0){
  const o=new T.Mesh(g,m);o.name=name;o.position.z=z;parent.add(o);return o
}
const cap=new T.SphereGeometry(4.8,16,10),hub=new T.CylinderGeometry(5.9,5.9,1.5,20).rotateX(Math.PI/2)
const pin=new T.CylinderGeometry(2.2,2.2,1,14).rotateX(Math.PI/2)
const end=new T.TorusGeometry(3.1,.63,6,18)
const initial=pose(base)
for(const [id,type,z,,,parent] of pieces){
  const joint=joints[id]=new T.Group()
  joint.name=id
  ;(parent?joints[parent]:root).add(joint)
  const plate=surfaces[type].clone()
  plate.name='skin-'+id
  joint.add(plate)
  if(!parent)continue
  const rel=initial[parent].z-z
  const top=Math.max(0,rel)+1.4
  const bottom=Math.min(0,rel)-1.4
  const rivet=new T.Group()
  rivet.name='pin-'+id
  joint.add(rivet)
  mesh(rivet,'axle-'+id,pin,gold,rel*.5).scale.z=top-bottom
  mesh(rivet,'base-'+id,hub,black,top)
  mesh(rivet,'button-'+id,cap,gold,top+.6).scale.z=.51
  mesh(rivet,'ring-'+id,end,black,top+2.4)
  mesh(rivet,'back-'+id,cap,gold,bottom).scale.set(.87,.87,.42)
}
for(const key of rods){
  const group=sticks[key]=new T.Group()
  group.name='rod-'+key
  root.add(group)
  const {length,z}=stick(key,initial)
  const r=key==='body'?3.5:2.4
  mesh(group,'bamboo-'+key,new T.CylinderGeometry(r*.69,r,length,12).translate(0,-length/2,0),bamboo)
  mesh(group,'link-'+key,pin,black,(initial[key].z-z)/2).scale.z=initial[key].z-z
  const thread=new T.CylinderGeometry(r+.55,r+.55,2.4,12)
  for(let i=0;i<6;i++)mesh(group,'thread-'+key+i,thread,i%3?black:gold).position.y=-5-i*3
  for(let i=0;i<3;i++)mesh(group,'joint-'+key+i,thread,bamboo).position.y=-95-122*i
}
// The animation tracks are in the local frame of each pivot, so clips remain editable.
function update(p){
  const q=pose(p)
  for(const [id,,,,,parent] of pieces){
    const a=q[id],b=parent?q[parent]:{x:0,y:0,z:0,a:0}
    const c=Math.cos(b.a*rad),s=Math.sin(b.a*rad),dx=a.x-b.x,dy=a.y-b.y
    const j=joints[id]
    j.position.set(dx*c+dy*s,dx*s-dy*c,a.z-b.z)
    j.rotation.z=-(a.a-b.a)*rad
  }
  for(const key of rods){
    const r=stick(key,q)
    sticks[key].position.set(r.x,-r.y,r.z)
    sticks[key].rotation.z=-r.a
  }
}
const clips=actions.map((name,index)=>{
  const time=[],frames=new Map()
  for(let i=0;i<=72;i++){
    time.push(i/24)
    update(perform(index,i/72))
    for(const obj of [...Object.values(joints),...Object.values(sticks)]){
      if(!frames.has(obj))frames.set(obj,{pos:[],rot:[]})
      const f=frames.get(obj)
      if(obj.parent===root)f.pos.push(...obj.position.toArray())
      f.rot.push(...obj.quaternion.toArray())
    }
  }
  const tracks=[]
  for(const [obj,f] of frames){
    if(f.pos.length)tracks.push(new T.VectorKeyframeTrack(obj.name+'.position',time,f.pos))
    tracks.push(new T.QuaternionKeyframeTrack(obj.name+'.quaternion',time,f.rot))
  }
  return new T.AnimationClip(name,3,tracks).optimize()
})
update(base)
globalThis.FileReader=class{
  readAsArrayBuffer(blob){blob.arrayBuffer().then(v=>{this.result=v;this.onloadend?.()})}
}
const bytes=Buffer.from(await new GLTFExporter().parseAsync(root,{binary:true,trs:true,animations:clips}))
// Bind original PNGs to the exported geometry without a browser image re-encode.
const offset=bytes.readUInt32LE(12)+20
const doc=JSON.parse(bytes.subarray(20,offset))
const chunks=[bytes.subarray(offset+8)]
let length=chunks[0].length
doc.images=[];doc.textures=[];doc.samplers=[{magFilter:9729,minFilter:9987,wrapS:33071,wrapT:33071}]
for(const [key,data] of Object.entries(images)){
  const bufferView=doc.bufferViews.push({buffer:0,byteOffset:length,byteLength:data.length})-1
  const source=doc.images.push({name:key,mimeType:'image/png',bufferView})-1
  const index=doc.textures.push({sampler:0,source})-1
  const material=doc.materials.find(m=>m.name===key)
  ;(material.pbrMetallicRoughness??={}).baseColorTexture={index}
  const pad=Buffer.alloc((4-data.length%4)%4)
  chunks.push(data,pad)
  length+=data.length+pad.length
}
doc.buffers[0].byteLength=length
const json=Buffer.from(JSON.stringify(doc))
const body=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)])
const u32=(...v)=>Buffer.from(new Uint32Array(v).buffer)
const file=Buffer.concat([u32(0x46546c67,2,28+length+body.length,body.length,0x4e4f534a),body,u32(length,0x004e4942),...chunks])
await fs.writeFile(path.join(out,rival?'xiji-puppet.glb':'yanchi-puppet.glb'),file)
console.log('GLB',file.length,'bytes',doc.animations.map(o=>o.name),'cuts',Object.fromEntries(Object.entries(rings).map(([k,r])=>[k,r.length-1])))
}
