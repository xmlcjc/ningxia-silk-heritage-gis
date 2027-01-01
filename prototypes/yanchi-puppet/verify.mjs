import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {AnimationMixer,Vector3} from 'three'
import {actions,pose,base,perform,stick,rods,pieces,bend} from './rig.js'
import sharp from 'sharp'

const folder=new URL('../../outputs/yanchi-puppet/',import.meta.url)
const html=await readFile(new URL('index.html',folder),'utf8')
assert.ok(!/<(?:script|link|img) [^>]*(?:src|href)=/i.test(html))
assert.ok(html.includes((await readFile(new URL('stage.mp3',folder))).toString('base64')))
for(const file of ['yanchi-puppet.glb','xiji-puppet.glb']){
const bytes=await readFile(new URL(file,folder))
assert.equal(bytes.readUInt32LE(8),bytes.length)
const doc=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)))
const plates=doc.nodes.filter(n=>n.extras?.pattern)
assert.equal(plates.length,15)
assert.equal(doc.nodes.filter(n=>n.name?.startsWith('pin-')).length,14)
assert.equal(doc.nodes.filter(n=>n.name?.startsWith('rod-')).length,3)
assert.equal(doc.images.length,10)
const holes=plates.reduce((s,n)=>s+n.extras.piercings,0)
assert.ok(holes>200)
assert.ok(doc.bufferViews.every(v=>(v.byteOffset||0)+v.byteLength<=doc.buffers[0].byteLength))
globalThis.self=globalThis
globalThis.createImageBitmap=async blob=>{
  const {data,info}=await sharp(Buffer.from(await blob.arrayBuffer())).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  return {width:info.width,height:info.height,data}
}
const {scene,animations}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
const root=scene.children[0]
assert.deepEqual(animations.map(a=>a.name),actions)
const origin=new Vector3()
root.scale.setScalar(1)
let triangles=0
root.traverse(obj=>{
  if(!obj.isMesh)return
  const {position,uv,normal}=obj.geometry.attributes
  assert.ok(position.array.every(Number.isFinite)&&normal.array.every(Number.isFinite))
  assert.ok(obj.geometry.index.array.every(i=>i<position.count))
  triangles+=obj.geometry.index.count/3
  if(!obj.material.map)return
  const [x,y,w,h]=plates.find(n=>n.extras.pattern===obj.material.name).extras.box
  for(let i=0;i<position.count;i++){
    assert.ok(Math.abs(uv.getX(i)*w+x-position.getX(i))<.0001)
    assert.ok(Math.abs(uv.getY(i)*h+y+position.getY(i))<.0001)
  }
})
function checkPose(p){
  const q=pose(p)
  function close(name,b){
    const a=root.getObjectByName(name).getWorldPosition(origin)
    const d=Math.hypot(a.x-b.x,a.y+b.y,a.z-b.z)
    assert.ok(d<.001,name+' pivot offset '+d)
  }
  for(const [id] of pieces)close(id,q[id])
  for(const id of rods)close('rod-'+id,stick(id,q))
}
checkPose(base)
const mixer=new AnimationMixer(scene)
for(const [a,clip] of animations.entries()){
  mixer.clipAction(clip).play()
  for(let i=0;i<72;i++){
    mixer.setTime(i/24)
    checkPose(perform(a,i/72))
  }
  mixer.stopAllAction()
}
for(const side of ['near','far'])for(const arm of [true,false]){
  for(let i=0;i<64;i++){
    const p={...base},x=145*Math.cos(i/10),y=145*Math.sin(i/10)
    bend(p,side,arm,x,y)
    const q=pose(p),from=q[side+(arm?'Arm':'Leg')],to=q[side+(arm?'Hand':'Foot')]
    assert.ok(Math.hypot(to.x-from.x-x,to.y-from.y-y)<1e-6)
  }
}
assert.ok(html.includes(bytes.toString('base64')))
console.log({triangles,holes,clips:actions,animationFrames:216,dragTargets:256,offline:true})
}
