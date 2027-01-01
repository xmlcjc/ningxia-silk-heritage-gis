import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {out,raw,cwd} from './build.mjs'
import {createPanel,brushAt,progress,ends,secondsAt} from './panel.js'
import {steps} from './steps.js'
import {courtyard,inset} from './courtyard.js'
import {AnimationMixer,LoopOnce,Vector3} from 'three'

const {center,pieces}=createPanel({panel:await raw('panel'),stages:await raw('stages')},252)
const z=(piece,i)=>piece.mesh.geometry.attributes.position.getZ(i)
const heights=()=>Float32Array.from({length:center.count},(_,i)=>z(center,i))
const color=()=>center.mesh.geometry.attributes.color.array.slice()
let worstSeam=0
for(let id=0;id<9;id++){
  const a=pieces[id],stride=a.nx+1
  if(id%3<2){
    for(let j=0;j<=a.ny;j++)worstSeam=Math.max(worstSeam,Math.abs(z(a,j*stride+a.nx)-z(pieces[id+1],j*stride)))
  }
  if(id<6){
    for(let i=0;i<=a.nx;i++)worstSeam=Math.max(worstSeam,Math.abs(z(a,a.ny*stride+i)-z(pieces[id+3],i)))
  }
}
assert.ok(worstSeam<.001)
const finished=heights()
center.cut(1)
const plain=heights(),baseColor=color()
center.cut(2)
assert.deepEqual(plain,heights())
assert.notDeepEqual(baseColor,color())
let before=plain
for(let pass=3;pass<=5;pass++){
  const mask=new Float32Array(center.count)
  brushAt(mask,center,-75,34)
  center.cut(pass,1,mask)
  const result=heights()
  assert.ok(result.some((h,i)=>mask[i]&&h<before[i]-.01))
  assert.ok(result.every((h,i)=>mask[i]||h===before[i]))
  for(let frame=0;frame<=8;frame++){
    center.cut(pass,frame/8)
    const after=heights()
    assert.ok(after.every((h,i)=>h<=before[i]+1e-4))
    before=after
  }
}
assert.deepEqual(before,finished)
assert.ok(Math.max(...finished)-Math.min(...finished)>33)
assert.equal(ends.length,steps.length+1)
for(let i=0;i<=steps.length;i++)assert.equal(progress(ends[i]),i)
for(let s=0;s<=steps.length;s+=.025)assert.ok(Math.abs(progress(secondsAt(s))-s)<1e-6)
const bytes=await readFile(path.join(out,'guyuan-brick.glb'))
assert.equal(bytes.readUInt32LE(8),bytes.length)
globalThis.self=globalThis
globalThis.createImageBitmap=async blob=>{
  const {data,info}=await sharp(Buffer.from(await blob.arrayBuffer())).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  return {width:info.width,height:info.height,data}
}
const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
const nodes=scene.children[0].children
assert.equal(nodes.length,9)
let triangles=0
for(const [id,obj] of nodes.entries()){
  assert.equal(obj.userData.id,id)
  assert.ok(obj.material.map.image.width>0)
  assert.ok(obj.position.distanceTo(pieces[id].mesh.position)<.01)
  const g=obj.geometry
  for(const a of ['position','normal','color','uv'])assert.ok(g.attributes[a].array.every(Number.isFinite))
  assert.ok(g.attributes.color.array.every(x=>x>=0&&x<=1))
  if(id===4)center.cut(5)
  assert.deepEqual(g.attributes.position.array,pieces[id].mesh.geometry.attributes.position.array)
  triangles+=g.index.count/3
  assert.ok(g.index.array.every(i=>i<g.attributes.position.count))
  // Match coincident perimeter duplicates, then verify oriented manifold edges.
  const pos=g.attributes.position
  const points=new Map(),edges=new Map(),indices=[]
  for(let i=0;i<pos.count;i++){
    const key=[pos.getX(i),pos.getY(i),pos.getZ(i)].join(',')
    if(!points.has(key))points.set(key,i)
    indices.push(points.get(key))
  }
  const edge=(a,b)=>{
    assert.notEqual(a,b)
    const k=Math.min(a,b)*pos.count+Math.max(a,b)
    const cnt=edges.get(k)??0
    const oriented=a<b?1:-1
    if(cnt)assert.equal(cnt,-oriented)
    edges.set(k,cnt+oriented)
  }
  for(let k=0;k<g.index.count;k+=3){
    const a=indices[g.index.getX(k)],b=indices[g.index.getX(k+1)],c=indices[g.index.getX(k+2)]
    edge(a,b);edge(b,c);edge(c,a)
  }
  assert.ok([...edges.values()].every(n=>n===0))
  assert.equal(points.size-edges.size+g.index.count/3,2)
}
const siteFile=await readFile(path.join(out,'brick-courtyard.glb'))
const site=await new GLTFLoader().parseAsync(siteFile.buffer.slice(siteFile.byteOffset,siteFile.byteOffset+siteFile.length),'')
const maps=new Set()
site.scene.traverse(obj=>{
  if(!obj.isMesh)return
  if(obj.material.map?.image.width)maps.add(obj.material.name)
  assert.ok(obj.geometry.index.array.every(i=>i<obj.geometry.attributes.position.count))
})
assert.deepEqual(maps,new Set(['青砖','loess','stone','wood']))
assert.ok(site.scene.getObjectByName('影壁')&&site.scene.getObjectByName('敞开的院门'))
// The shared house can change independently of the brick demo. Check that
// the exported roof and walls still match the geometry used by the viewer.
for(const group of courtyard().root.children){
  const exported=site.scene.getObjectByName(group.name)
  for(const mesh of group.children){
    const saved=exported.children.find(m=>m.material.name===mesh.material.name)
    const coords=mesh.geometry.attributes.position.array
    const actual=saved.geometry.attributes.position.array
    assert.ok(coords.length===actual.length&&coords.every((x,i)=>x===actual[i]),
      '院落 GLB 与当前模型不一致，请重新导出 '+mesh.name)
  }
}
const panel=site.scene.children[0].children.find(obj=>obj.children.length===9)
const installed=new Vector3(...inset)
assert.ok(panel.position.distanceTo(installed)<1e-5)
const mixer=new AnimationMixer(site.scene)
const action=mixer.clipAction(site.animations[0])
action.clampWhenFinished=true
action.setLoop(LoopOnce,1).play()
mixer.update(0)
assert.ok(Math.abs(panel.position.z-installed.z-.392)<1e-5)
for(let n=0;n<96;n++){
  const z=panel.position.z
  mixer.update(1/24)
  assert.ok(panel.position.z<=z+1e-6)
}
assert.ok(panel.position.distanceTo(installed)<1e-5)
console.log('Courtyard GLB: 4 embedded textures and 96 installation frames checked')
const page=await readFile(path.join(out,'index.html'),'utf8')
assert.ok(!/\b(?:src|href)="https?:/i.test(page))
assert.ok(!page.includes('/*SCRIPT*/'))
assert.equal((await sharp(path.join(cwd,'plates','front.webp')).metadata()).width,1260)
const unique=new Set()
const stops=['mould','release','kiln','polish','select','ink','rough','ground','fine','hero','fit','wall','gate','yard']
for(const file of stops){
  const bytes=await readFile(path.join(cwd,'plates',file+'.webp'))
  const data=bytes.toString('base64')
  assert.ok(page.includes(data),file+' is missing from offline page')
  unique.add(data)
}
assert.equal(unique.size,stops.length)
console.log({bricks:nodes.length,triangles,worstSeam,stages:steps.length,views:unique.size,offline:true,brush:true,monotonic:true,closed:true})

