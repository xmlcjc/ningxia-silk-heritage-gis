import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Box3, OrthographicCamera, Raycaster, Vector3 } from 'three'
import sharp from 'sharp'
import { archiveData } from '../src/data/archiveData.js'
import { createHouse } from '../prototypes/guyuan-house/house.js'
import { arrange, flight, steps } from '../prototypes/guyuan-house/motion.js'
import { frameHouse } from '../prototypes/guyuan-house/studio.js'
import { lots, landscape, elevation } from '../prototypes/guyuan-house/landscape.js'
import { createVillage } from '../prototypes/guyuan-house/village.js'
import { pitch, mainRoof, wingRoof, gateRoof } from '../prototypes/guyuan-house/roof.js'

test('固原民居独立关联第 35 号档案，七道工序与档案一致', () => {
  const items=archiveData.filter(item=>item.assembly==='house')
  assert.deepEqual(items.map(item=>item.id),[35])
  assert.deepEqual(steps.map(step=>step[0]),items[0].process.split('→'))
  assert.match(items[0].evidence.modelCredit,/三合院/)
})

test('拖动旋转只改变视角，缩放与平移不随方位和俯仰漂移',()=>{
  const camera=new OrthographicCamera(-1,1,1,-1,.1,110)
  for(const aspect of [.72,1.4,2.78])for(const step of [1,2,3,4,5,6,7,7.15,8]){
    for(const cut of step===7?[0,1]:[0]){
      const pose={step,cut,dx:.13,dy:-.07,theta:0,elev:.4,zoom:1}
      const {pivot,h}=frameHouse(camera,aspect,pose)
      for(const elev of [.025,.4,1.1,Math.PI/2])for(let i=0;i<24;i++){
        frameHouse(camera,aspect,{...pose,elev,theta:i*Math.PI/12,zoom:1.75})
        const centre=new Vector3().copy(pivot).project(camera)
        assert.ok(Math.abs(centre.x-2*pose.dx/aspect)<1e-10)
        assert.ok(Math.abs(centre.y+2*pose.dy)<1e-10)
        assert.ok(Math.abs((camera.top-camera.bottom)*1.75-h)<1e-10)
        assert.ok(Math.abs((camera.right-camera.left)*1.75-h*aspect)<1e-10)
      }
    }
  }
})

test('俯视旋转一周保持地台长宽和直角，展开三合院时四角不出画',()=>{
  const camera=new OrthographicCamera(-1,1,1,-1,.1,110)
  const {layers,root}=createHouse()
  const base=layers.find(it=>it.group.name==='黄土地台').group
  const yard=layers.find(it=>it.group.name==='院落').group
  for(const step of [7,7.07,7.15,7.23,7.29,8]){
    arrange(layers,step)
    root.updateMatrixWorld(true)
    const box=new Box3().setFromObject(base)
    if(yard.visible)box.expandByObject(yard)
    const {min,max}=box
    for(const aspect of [.72,1.4,2.78]){
      const pose={step,cut:0,dx:0,dy:0,theta:0,elev:Math.PI/2,zoom:1}
      const {h}=frameHouse(camera,aspect,pose)
      for(let i=0;i<36;i++){
        frameHouse(camera,aspect,{...pose,theta:i*Math.PI/18})
        const corners=[]
        for(const x of [min.x,max.x])for(const z of [min.z,max.z]){
          const p=new Vector3(x,min.y,z).project(camera)
          assert.ok(Math.abs(p.x)<1&&Math.abs(p.y)<1)
          corners.push(p.set(p.x*aspect,p.y,0))
        }
        const along=corners[1].sub(corners[0]),across=corners[2].sub(corners[0])
        assert.ok(Math.abs(along.dot(across))<1e-10)
        assert.ok(Math.abs(along.length()*h/2-(max.z-min.z))<1e-9)
        assert.ok(Math.abs(across.length()*h/2-(max.x-min.x))<1e-9)
      }
    }
  }
})

test('主房分层搭建、剖墙、揭瓦、展开三合院和回退', () => {
  const { layers,root }=createHouse()
  const names=()=>new Set(layers.filter(it=>it.group.visible).map(it=>it.group.name))
  const pose=(...args)=>{arrange(layers,...args);return names()}
  const bounds=()=>{
    root.updateMatrixWorld()
    const box=new Box3()
    for(const {group} of layers)if(group.visible)box.expandByObject(group)
    return box
  }
  assert.deepEqual([...pose(1)],['黄土地台','放线木桩'])
  assert.ok(pose(2).has('柱础')&&!names().has('放线木桩'))
  assert.ok(pose(3).has('胡墼木模')&&names().has('晾晒的胡墼'))
  assert.ok(pose(4).has('胡墼墙')&&!names().has('檩木'))
  assert.equal(layers.filter(it=>it.group.visible&&!it.cut&&it.group.name==='碱砖墙脚').length,4)
  assert.ok(pose(5).has('椽子')&&!names().has('青瓦'))
  assert.ok(pose(6).has('青瓦')&&!names().has('细草泥抹面'))
  assert.ok(pose(7).has('细草泥抹面')&&!names().has('东偏房'))
  const original=bounds()
  assert.ok(!pose(7,1).has('青瓦')&&names().has('椽子'))
  assert.ok(pose(7,1,1).has('碱砖墙脚'))
  assert.ok(layers.every(it=>!it.cut&&!it.peel||!it.group.visible))
  assert.ok(pose(8).has('东偏房单坡顶')&&names().has('西偏房单坡顶')&&names().has('砖门楼'))
  assert.ok(bounds().max.z>original.max.z+8)
  for(let k=160;k>=20;k--){
    pose(k/20)
    root.updateMatrixWorld()
    assert.ok(layers.every(it=>it.group.matrixWorld.elements.every(Number.isFinite)))
  }
  pose(7)
  assert.deepEqual(bounds(),original)
})

test('砖块错时落位、柱梁分批装配，往返后恢复所有顶点与法线',()=>{
  const {layers}=createHouse()
  const row=layers.find(layer=>layer.group.name==='碱砖墙脚')
  const frame=layers.find(layer=>layer.group.name==='檐柱与梁架')
  const pieces=layer=>[...new Set(layer.batches.flatMap(b=>b.spans.map(s=>s.motion)))]
  assert.ok(new Set(pieces(row).map(m=>m.start)).size>40)
  assert.ok(pieces(frame).length>=9)
  assert.ok(pieces(frame)[1].start<pieces(frame)[2].start)
  assert.equal(flight(0),1)
  assert.equal(flight(.79),0)
  assert.ok(flight(.91)>0&&flight(.91)<.05)
  assert.equal(flight(1),0)
  const batch=row.batches[0]
  const {first,end}=batch.spans[0]
  const xyz=()=>batch.geo.attributes.position.array.subarray(first,end)
  const final=batch.positions.subarray(first,end)
  arrange(layers,3.04)
  assert.notDeepEqual(xyz(),final)
  arrange(layers,3.10)
  assert.deepEqual(xyz(),final)
  assert.notDeepEqual(batch.geo.attributes.position.array,batch.positions)
  for(const t of [4.28,5.51,7.54,6.57,3.78,8])arrange(layers,t)
  for(const {group,batches} of layers)if(group.visible)for(const b of batches){
    assert.deepEqual(b.geo.attributes.position.array,b.positions)
    assert.deepEqual(b.geo.attributes.normal.array,b.normals)
    assert.ok(b.spans.every(s=>s.motion.start+s.motion.duration<=1.00001))
  }
})

test('三合院两侧转角、偏房与院墙在墙脚、墙身和墙顶都相接',()=>{
  const {root,layers}=createHouse()
  arrange(layers,8)
  root.updateMatrixWorld(true)
  const solids=layers.filter(({group})=>group.visible&&
    /^(夯土院墙|[东西]偏房|胡墼墙|碱砖墙脚|砖门楼|台基)$/.test(group.name)).flatMap(it=>it.group.children)
  const check=(from,dir,limit)=>{
    const ray=new Raycaster(new Vector3(...from),new Vector3(...dir),0,limit)
    assert.ok(ray.intersectObjects(solids,false).length,'有缝隙 '+from)
  }
  for(const s of [-1,1])for(const y of [.15,.87,1.51]){
    for(let i=0;i<=44;i++)check([s*(4.72+i*.02),y,3.65],[0,0,-1],1.56)
    for(let i=0;i<=100;i++){
      check([s*6.1,y,2.28+i*.02],[-s,0,0],.96)
      check([s*6.1,y,10.22+i*.015],[-s,0,0],.96)
    }
    for(let i=0;i<=92;i++)check([s*(1+i*.05),y,12.3],[0,0,-1],1)
  }
})

test('屋面合拢后墙头、檐板和椽子不出瓦面，瓦垄与山墙压边间无透缝',()=>{
  const {root,layers}=createHouse()
  arrange(layers,8)
  root.updateMatrixWorld(true)
  const tiles=[]
  let checked=0
  for(const {group} of layers)if(group.visible)for(const mesh of group.children){
    if(group.name==='青瓦'&&mesh.material.name==='stone'){tiles.push(mesh);continue}
    if(group.name==='砖瓦脊'||group.name.endsWith('单坡顶'))continue
    const p=mesh.geometry.attributes.position
    for(let i=0;i<p.count;i++){
      const x=Math.abs(p.getX(i)),y=p.getY(i),z=p.getZ(i)
      if(y<2)continue
      let surface
      if(x<=mainRoof.width/2+.03&&Math.abs(z)<=mainRoof.run)
        surface=mainRoof.ridge-pitch*Math.abs(z)
      else if(Math.abs(z-wingRoof.z)<=wingRoof.width/2)
        surface=wingRoof.ridge-pitch*(wingRoof.x+wingRoof.back-x)
      else if(group.name==='砖门楼'&&mesh.material.name!=='stone')
        surface=gateRoof.ridge-pitch*Math.abs(z-gateRoof.z)
      else continue
      checked++
      assert.ok(surface-y>.015,mesh.name+' 穿出屋面 '+[x,y,z])
    }
  }
  assert.ok(checked>1000)
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0))
  for(const side of [-1,1])for(const sign of [-1,1])for(const d of [-.003,.003]){
    const x=side*((mainRoof.width-mainRoof.verge)/2+d)
    for(const run of [.22,1.28,2.55,3.53]){
      ray.ray.origin.set(x,6,sign*run)
      const hit=ray.intersectObjects(tiles,false)[0]
      const above=hit?.point.y-(mainRoof.ridge-pitch*run)
      assert.ok(above>0&&above<.06,'缺瓦或压边错位 '+[x,sign*run])
    }
  }
})

test('挂灯和从主房直接剖墙时，往返动画中吊绳和土坯都不穿瓦',()=>{
  const {layers}=createHouse()
  const lamps=layers.filter(l=>l.group.name==='檐下灯笼'||l.group.name==='砖门楼')
  const corners=layers.filter(l=>l.cut)
  const check=(group,roof,z0,lift=0)=>{
    for(const mesh of group.children){
      if(group.name==='砖门楼'&&mesh.material.name!=='plain')continue
      const p=mesh.geometry.attributes.position
      let gap=Infinity
      for(let i=0;i<p.count;i++){
        const run=Math.abs(p.getZ(i)-z0)
        if(run<=roof.run)gap=Math.min(gap,roof.ridge+lift-pitch*run-p.getY(i))
      }
      assert.ok(gap>.04,group.name+' 与瓦面间距 '+gap)
    }
  }
  const roof=layers.find(l=>l.roof).group
  for(let i=0;i<=100;i++){
    const t=1-Math.abs(i-50)/50
    for(const {group,start,end} of lamps){
      const gate=group.name==='砖门楼'
      // The red door papers share the lamp material. They fly in before
      // the gate has a roof, so check this layer from its first tile onward.
      if(gate&&t<.55)continue
      arrange(layers,start+(end-start)*t)
      if(group.visible)check(group,gate?gateRoof:mainRoof,gate?gateRoof.z:0)
    }
    arrange(layers,7,t,t)
    if(roof.visible)for(const {group} of corners)if(group.visible)check(group,mainRoof,0,roof.position.y)
  }
})

test('十五户屋顶的积雪覆盖瓦面和门脊，偏房两端的墙头均收在瓦下',()=>{
  const {materials}=createHouse()
  const {root,homes}=createVillage(()=>0,materials)
  root.updateMatrixWorld(true)
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0))
  assert.equal(homes.length,15)
  for(const lot of lots){
    const home=homes[lot.index]
    function snowAt(u,v,roof){
      const [x,z]=lot.world(u,v-4.25)
      ray.ray.origin.set(x,lot.y+7,z)
      const hit=ray.intersectObject(home,true)[0]
      const rise=hit?.point.y-lot.y-roof
      assert.ok(rise>.04&&rise<.15,'第'+(lot.index+1)+'户积雪高度 '+[u,v,rise])
      assert.ok(hit.object.geometry.attributes.color.getZ(hit.face.a)>.8,'瓦片露出雪面')
    }
    snowAt(.23,gateRoof.z,gateRoof.ridge+gateRoof.capHeight)
    for(const s of [-1,1]){
      snowAt(.23,gateRoof.z+s*.32,gateRoof.ridge-.32*pitch)
      snowAt(.31,s*1.7,mainRoof.ridge-1.7*pitch)
      snowAt(s*wingRoof.x,wingRoof.z+.13,wingRoof.ridge-wingRoof.back*pitch)
      if(!lot.index)continue // The central courtyard uses the detailed model above.
      const walls=home.children.find(mesh=>mesh.material.name==='loess')
      const p=walls.geometry.attributes.position
      let ends=0
      for(let i=0;i<p.count;i++){
        const x=p.getX(i)*s,z=p.getZ(i)+4.25,y=p.getY(i)
        if(y<2||x<2.8||Math.abs(z-wingRoof.z)>3.2)continue
        const clearance=wingRoof.ridge-pitch*(wingRoof.x+wingRoof.back-x)-y
        assert.ok(clearance>.05&&clearance<.15,'偏房墙顶偏差 '+clearance)
        ends++
      }
      assert.ok(ends>=4)
    }
  }
})

test('十五户院落的台地平整、院门通路，高程瓦片解码与边缘插值有效',async()=>{
  const img=new URL('../prototypes/guyuan-house/textures/terrarium-13-6514-3213.png',import.meta.url)
  const rgba=await sharp(await readFile(img)).ensureAlpha().raw().toBuffer()
  const dem=elevation(rgba)
  assert.equal(dem(0,0),0)
  assert.ok(Number.isFinite(dem(-3000,3000)))
  assert.ok(dem(880,0)>120)
  const sample=landscape(dem)
  assert.equal(lots.length,15)
  for(const lot of lots){
    for(const x of [-5.7,0,5.7])for(const z of [-7.8,0,7.8]){
      const {y}=sample(...lot.world(x,z))
      assert.ok(Math.abs(y-lot.y-.024)<1e-6)
    }
    assert.ok(sample(...lot.world(0,7.47)).trail<.1)
  }
})

test('核验导出模型的材质、贴图、几何范围与离线资源', async () => {
  const path=new URL('../outputs/guyuan-house/',import.meta.url)
  const file=await readFile(new URL('guyuan-house.glb',path))
  assert.equal(file.toString('ascii',0,4),'glTF')
  assert.equal(file.readUInt32LE(8),file.length)
  const gltf=JSON.parse(file.subarray(20,20+file.readUInt32LE(12)))
  assert.equal(gltf.images.length,3)
  assert.ok(gltf.images.every(img=>Number.isInteger(img.bufferView)&&!img.uri))
  assert.ok(gltf.materials.filter(m=>m.pbrMetallicRoughness.baseColorTexture).length>=3)
  assert.ok(gltf.nodes.some(obj=>obj.name==='东偏房'))
  assert.ok(!gltf.nodes.some(obj=>obj.name==='放线木桩'))
  assert.ok(gltf.bufferViews.every(v=>(v.byteOffset||0)+v.byteLength<=gltf.buffers[0].byteLength))
  for(const mesh of gltf.meshes)for(const {attributes,indices} of mesh.primitives){
    const positions=gltf.accessors[attributes.POSITION]
    assert.ok(positions.min.concat(positions.max).every(Number.isFinite))
    assert.ok(gltf.accessors[indices].max[0]<positions.count)
    assert.equal(gltf.accessors[attributes.TEXCOORD_0].count,positions.count)
    assert.equal(gltf.accessors[attributes.COLOR_0].count,positions.count)
  }
  const html=await readFile(new URL('index.html',path),'utf8')
  assert.doesNotMatch(html,/<(?:script|img)\b[^>]*\bsrc=/i)
  assert.equal(html.match(/data:image\/webp;base64,/g)?.length,14)
  assert.equal(html.match(/data:image\/png;base64,/g)?.length,1)
  assert.equal(html.match(/data:image\/jpeg;base64,/g)?.length,3)
})
