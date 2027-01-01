import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {Box3, Mesh, Scene} from 'three'
import {createRaft} from './raft.js'
import {assembly,duration,launchStart,marks,pose,timeAt} from './motion.js'
import {floatingPose,river,waveHeight} from './river.js'
import sharp from 'sharp'
const root=new URL('../../outputs/zhongwei-raft/',import.meta.url)
const file=await readFile(new URL('zhongwei-raft.glb',root))
assert.equal(file.readUInt32LE(8),file.length)
const info=JSON.parse(file.subarray(20,20+file.readUInt32LE(12)))
assert.equal(info.images.length,6)
assert.ok(info.bufferViews.every(v=>(v.byteOffset||0)+v.byteLength<=info.buffers[0].byteLength))
globalThis.self=globalThis
let textures=0
globalThis.createImageBitmap=async image=>{
  const pixels=await sharp(Buffer.from(await image.arrayBuffer())).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  textures++
  return {width:pixels.info.width,height:pixels.info.height,data:pixels.data}
}
const {scene}=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),'')
const model=scene.children[0]
const skins=model.children[0].children
assert.equal(skins.length,14)
const counts=[-1,0,1].map(k=>skins.filter(s=>Math.round(s.position.z)===k).length)
assert.deepEqual(counts,[5,4,5])
let triangles=0
const pieces=new Set()
model.traverse(o=>{
 if(!o.isMesh)return
 assert.ok(o.material.map&&o.material.normalMap)
 assert.ok(o.geometry.attributes.uv&&o.geometry.attributes.color)
 pieces.add(o.material.name)
 const {position,normal}=o.geometry.attributes
 assert.ok(position.array.every(Number.isFinite)&&normal.array.every(Number.isFinite))
 assert.ok(o.geometry.index.array.every(i=>i<position.count))
 triangles+=o.geometry.index.count/3
})
assert.equal(pieces.size,3)
assert.equal(textures,6)
const html=await readFile(new URL('index.html',root),'utf8')
assert.ok(!/\b(?:src|href)="https?:/i.test(html))
assert.ok(html.includes('data:image/webp;base64,'))
assert.ok(html.includes('data:video/mp4;base64,'))
assert.ok(html.includes('id="launch"')&&html.includes('id="replay"'))
console.log({counts,pieces,textures,triangles,bounds:new Box3().setFromObject(scene),page:html.length})

// Check the reversible timeline at both its exact joins and the intermediate poses.
marks.forEach((t,i)=>assert.equal(pose(t),i))
assert.equal(pose(launchStart),4)
assert.equal(pose(duration+12),5)
for(let i=0;i<=500;i++)assert.ok(Math.abs(pose(timeAt(i/100))-i/100)<1e-8)
const raft=createRaft()
const {arrange}=assembly(raft,()=>new Mesh())
const floor=new Mesh(),pool=new Mesh()
const set=(step,e=0)=>arrange(step,e,floor,pool)
const visible=group=>group.children.filter(m=>m.visible).length
set(0)
const initial=raft.skins.children[7].scale.y
set(1)
assert.equal(visible(raft.skins),1)
assert.ok(raft.skins.children[7].scale.y>initial*3)
set(1.53)
assert.ok(visible(raft.skins)>1&&visible(raft.skins)<14)
set(2)
assert.equal(visible(raft.skins),14)
assert.equal(raft.deck.visible,false)
set(2.24)
assert.equal(visible(raft.deck),5)
set(2.5)
assert.ok(visible(raft.deck)>5&&visible(raft.deck)<22)
set(3)
assert.equal(visible(raft.deck),5+17+17)
assert.equal(raft.lashings.visible,false)
set(3.17)
assert.ok(visible(raft.lashings)>0&&visible(raft.lashings)<14)
const tie=raft.lashings.children[0].geometry
assert.ok(tie.drawRange.count>0&&tie.drawRange.count<tie.index.count)
set(4)
assert.equal(visible(raft.lashings),14)
for(const obj of [...raft.deck.children,...raft.lashings.children]){
  const g=obj.geometry
  assert.ok(g.index.array.every(i=>i<g.attributes.position.count))
  if(g.drawRange.count!==Infinity)assert.equal(g.drawRange.count,g.index.count)
}
const base=new Box3().setFromObject(raft.root)
set(4,1)
assert.ok(new Box3().setFromObject(raft.root).max.y>base.max.y+.7)
set(1)
set(4)
assert.ok(new Box3().setFromObject(raft.root).equals(base))
const float=river(new Scene())
let lastY=0,peak=-Infinity,trough=Infinity
for(let k=0;k<3600;k++){
  const t=k/60
  const {x,y,z,yaw,roll,pitch}=floatingPose(t)
  assert.ok(Math.abs(roll)<.15&&Math.abs(pitch)<.15)
  assert.ok(Math.abs(y-waveHeight(x,z,t))<.085)
  if(k)assert.ok(Math.abs(lastY-y)<.005)
  lastY=y
  peak=Math.max(peak,y);trough=Math.min(trough,y)
  float(1,t,raft.root)
  assert.deepEqual(raft.root.position.toArray(),[x,y,z])
  assert.equal(raft.root.rotation.y,yaw)
}
assert.ok(peak-trough>.06)
float(0,60,raft.root)
assert.equal(raft.root.position.length(),0)
assert.equal(raft.root.quaternion.w,1)
console.log('Assembly, rewind, relaunch and 60 seconds of wave motion passed')
