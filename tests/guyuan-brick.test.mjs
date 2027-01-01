import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,PerspectiveCamera,MathUtils,Raycaster} from 'three'
import {archiveData} from '../src/data/archiveData.js'
import {ends,duration,progress,secondsAt} from '../prototypes/guyuan-brick/panel.js'
import {steps} from '../prototypes/guyuan-brick/steps.js'
import {processCaption,shot,gateStep,narratedPose,tilePose} from '../prototypes/guyuan-brick/motion.js'
import {courtyard,inset,anchors} from '../prototypes/guyuan-brick/courtyard.js'

test('固原砖雕仅关联第 5 号档案，先烧制再雕刻，拼合后嵌进影壁',()=>{
  const items=archiveData.filter(item=>item.assembly==='brick')
  assert.deepEqual(items.map(item=>item.id),[5])
  assert.match(items[0].evidence.modelCredit,/影壁/)
  assert.equal(steps.length,8)
  assert.equal(ends.length,steps.length+1)
  assert.equal(progress(duration),steps.length)
  for(const i of ends.keys())assert.equal(progress(ends[i]),i)
  const stops=[.18,.38,.637,1,2,3,4,5,6,6.397,7,gateStep,8]
  for(const s of stops)assert.ok(Math.abs(progress(secondsAt(s))-s)<1e-6)
  assert.deepEqual(stops.map(s=>(processCaption(s)||steps[Math.ceil(s)-1])[0]),
    ['和泥入模','脱模晾坯','入窑焙烧','选砖打磨','构图','打坯','起底','细刻','修整拼装','对准壁心','嵌入影壁','站在院门口','院落全景'])
})

test('九砖拼合后保持对缝，沿墙面法线落入预留的壁心凹槽',()=>{
  for(let id=0;id<9;id++){
    assert.equal(tilePose(id,5).visible,id===4)
    const {x,y,z,visible,lift}=tilePose(id,6)
    assert.equal(visible,true)
    assert.equal(lift,0)
    assert.ok(x===(id%3-1)*300&&y===(1-Math.floor(id/3))*200&&z===0)
    assert.ok(Math.abs(x)+149.075<456&&Math.abs(y)+99.075<307)
    assert.deepEqual(tilePose(id,8),tilePose(id,6))
  }
  let distance=Infinity
  for(let i=0;i<=200;i++){
    const s=6+i/100
    const {yaw,pitch,zoom}=narratedPose(s)
    const {extrusion}=shot(s,1.5,yaw,pitch,zoom)
    assert.ok(extrusion<=distance&&extrusion>=0)
    distance=extrusion
  }
  assert.equal(distance,0)
  assert.ok(inset[2]-.049>=9.07)
})

test('砖雕院落中东西偏房的前后墙和山墙均收在斜瓦面下方',()=>{
  const yard=courtyard().root.getObjectByName('三合院')
  const roof=yard.children.find(m=>m.material.name==='stone')
  const walls=yard.children.find(m=>m.material.name==='loess')
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0))
  // Measure the actual merged surfaces. Sample both edges of each long
  // wall, including the inward edge of the rear wall that used to protrude.
  for(const side of [-1,1]){
    for(const z of [4.23,5.68,7.37,8.86,10.29]){
      const xs=[2.95,3.19,5.25,5.53]
      if(z===4.23||z===10.29)xs.push(3.54,4.23,4.88)
      for(const x of xs){
        ray.ray.origin.set(side*x,6,z)
        const wall=ray.intersectObject(walls)[0]
        const tile=ray.intersectObject(roof)[0]
        assert.ok(wall?.point.y>2 && tile,`偏房缺墙或瓦片 x=${side*x}, z=${z}`)
        const cover=tile.point.y-wall.point.y
        assert.ok(cover>.04&&cover<.16,`瓦面与墙顶高度差 ${cover} m, x=${side*x}, z=${z}`)
      }
    }
  }
})

test('院门、影壁、正房按纵深排列，横屏与竖屏均完整取景',()=>{
  const {root}=courtyard()
  assert.equal(root.children.filter(o=>o.name==='影壁').length,1)
  assert.ok(anchors.gate[2]>anchors.wall[2]&&anchors.wall[2]>anchors.hall[2])
  // Start inside the tile bed so the first upward-facing surface below the
  // ray is the pitched support, rather than the ridge or a rounded tile.
  const down=new Raycaster(new Vector3(),new Vector3(0,-1,0))
  for(const [name,z,top,slope] of [['影壁',8.935,2.552,.43],['敞开的院门',11.72,2.735,.438]]){
    for(const x of [-1.1,0,1.1])for(const dz of [-.24,-.08,.08,.24]){
      const surface=top-Math.abs(dz)*slope
      down.ray.origin.set(x,surface-.03,z+dz)
      const support=down.intersectObject(root.getObjectByName(name))[0]
      assert.ok(support && surface-support.point.y<.07,`${name} 瓦下空隙过大 x=${x}, dz=${dz}`)
    }
  }
  const origin=new Vector3(...inset)
  for(const ratio of [.7,1.5,2.4]){
    for(const [step,target] of [[7,'影壁'],[gateStep,'敞开的院门'],[8,'三合院']]){
      const {yaw,pitch,zoom}=narratedPose(step)
      const s=shot(step,ratio,yaw,pitch,zoom)
      const camera=new PerspectiveCamera(MathUtils.radToDeg(2*Math.atan(s.span/(2*s.radius))),ratio,8,180000)
      const focus=new Vector3(...s.focus)
      camera.position.setFromSphericalCoords(s.radius,Math.PI/2-s.pitch,s.yaw).add(focus)
      camera.lookAt(focus)
      camera.updateMatrixWorld()
      const v=new Vector3()
      let max=0
      root.getObjectByName(target).traverse(obj=>{
        if(!obj.isMesh)return
        const points=obj.geometry.attributes.position
        for(let i=0;i<points.count;i++){
          v.fromBufferAttribute(points,i).sub(origin).multiplyScalar(1000).project(camera)
          max=Math.max(max,Math.abs(v.x),Math.abs(v.y))
        }
      })
      assert.ok(max>.4&&max<.98,target+' projected bounds '+max+' at ratio '+ratio)
    }
  }
})
