import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import sharp from 'sharp'
import {fighters,duration} from '../prototypes/yanchi-puppet/duel.js'
import {offset,pieces} from '../prototypes/yanchi-puppet/rig.js'

test('两件影偶保留各自图版来源、分片轮廓和可独立活动的关节',async()=>{
  const dir=new URL('../outputs/yanchi-puppet/',import.meta.url)
  const html=await readFile(new URL('index.html',dir),'utf8')
  for(const [file,id] of [['yanchi-puppet.glb','06a5'],['xiji-puppet.glb','06a3']]){
    const bytes=await readFile(new URL(file,dir))
    const gltf=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)))
    assert.ok(gltf.nodes.some(n=>n.extras?.source?.includes(id)))
    assert.equal(gltf.nodes.filter(n=>n.extras?.contours?.[0]?.length>2).length,15)
    assert.equal(gltf.nodes.filter(n=>n.name?.startsWith('pin-')).length,14)
    assert.ok(html.includes(bytes.toString('base64')))
  }
  assert.ok(html.includes((await readFile(new URL('stage.mp3',dir))).toString('base64')))
})

test('主影偶的额头、眼睛、鼻尖、嘴唇和下颌同时保留在头茬轮廓和贴图中',async()=>{
  const bytes=await readFile(new URL('../outputs/yanchi-puppet/yanchi-puppet.glb',import.meta.url))
  const end=20+bytes.readUInt32LE(12)
  const doc=JSON.parse(bytes.subarray(20,end))
  const {contours}=doc.nodes.find(n=>n.extras?.pattern==='head').extras
  const view=doc.bufferViews[doc.images.find(i=>i.name==='head').bufferView]
  const start=end+8+view.byteOffset
  const {data,info}=await sharp(bytes.subarray(start,start+view.byteLength)).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  // Sample plate 06a5 in the original photo coordinates, before mirroring.
  function sample(x,y){
    const u=Math.round(3*(124+(720-x)*.47)),v=Math.round(3*(254+(y-552)*.46))
    let inside=false
    for(const loop of contours){
      let [a,b]=loop.at(-1)
      for(const [c,d] of loop){
        if((b>v)!==(d>v)&&u<a+(v-b)*(c-a)/(d-b))inside=!inside
        a=c;b=d
      }
    }
    const pos=4*(v*info.width+u)
    assert.equal(data[pos+3],inside?255:0,`轮廓与贴图不一致 (${x},${y})`)
    return inside?data.subarray(pos,pos+3):null
  }
  for(const point of [[619,342],[622,380],[589,413],[601,433],[620,470]])assert.ok(sample(...point))
  assert.ok(sample(622,380)[0]+100<sample(633,411)[0])
  const [r,g]=sample(601,433)
  assert.ok(r>g+90)
  assert.equal(sample(571,410),null)
})

test('双人操演的每帧都保持臂长、腿长和持械手的间距',()=>{
  for(let frame=0;frame<duration*24;frame++){
    const pair=fighters(frame/24)
    const wrists=pair.map(({x,sign,q})=>x+q.farHand.x*sign)
    assert.ok(wrists[1]-wrists[0]>60)
    for(const {q} of pair){
      for(const [id] of pieces)assert.ok(Object.values(q[id]).every(Number.isFinite))
      for(const side of ['near','far']){
        for(const [start,end,length] of [['Arm','Elbow',94],['Elbow','Hand',98],['Leg','Knee',125],['Knee','Foot',119]]){
          const a=q[side+start],b=q[side+end]
          assert.ok(Math.abs(Math.hypot(a.x-b.x,a.y-b.y)-length)<1e-6)
        }
      }
    }
  }
})

test('十三个交锋时刻的交点均落在兵器上',()=>{
  for(const t of [4.2,5.65,6.65,7.65,8.8,10.85,11.5,12.9,15.45,16.25,16.85,18.15,19.9]){
    const [[x,y,a,b],[u,v,c,d]]=fighters(t).map(({q,x,sign})=>{
      const h=q.farHand,l=offset(h,0,1)
      return [x+h.x*sign,h.y,(l.x-h.x)*sign,l.y-h.y]
    })
    const det=a*d-b*c
    for(const distance of [((u-x)*d-(v-y)*c)/det,((u-x)*b-(v-y)*a)/det]){
      assert.ok(distance>30&&distance<185,t+' s, '+distance)
    }
  }
})
