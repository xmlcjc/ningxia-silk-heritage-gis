import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Box3, Raycaster, Vector3 } from 'three'
import { archiveData } from '../src/data/archiveData.js'
import { buildCave } from '../prototypes/pengyang-cave/model.js'
import { length, spring, R, drainZ, height, width } from '../prototypes/pengyang-cave/terrain.js'
import { startAt, advance } from '../prototypes/pengyang-cave/work.js'
import { countryside, field } from '../prototypes/pengyang-cave/landscape.js'

const output = new URL('../outputs/pengyang-cave/', import.meta.url)

test('靠崖式窑洞只关联彭阳第 14 号档案', () => {
  const items = archiveData.filter(item => item.assembly === 'cave')
  assert.deepEqual(items.map(item => item.id), [14])
  assert.match(items[0].evidence.modelCredit, /靠崖式窑洞/)
  assert.equal(items[0].process, '选址→整理崖面→开挖洞室→砖石加固→院落布局')
})

test('开挖形成连续的拱形洞室，纵剖、透视和进度回退可还原', () => {
  const { root, set, halves, cut } = buildCave()
  const visible = () => {
    const meshes = []
    root.traverseVisible(child => { if(child.isMesh) meshes.push(child) })
    return meshes
  }
  const hit = (from, direction) => {
    root.updateMatrixWorld(true)
    const ray = new Raycaster(new Vector3(...from), new Vector3(...direction))
    return ray.intersectObjects(visible(), false)[0]
  }
  const rear = () => hit([.32,1.2,4.8],[0,0,-1]).point.z
  set(0)
  assert.ok(rear()>1)
  set(1)
  assert.ok(Math.abs(rear())<.001)
  assert.equal(set(1.5), length/2)
  const halfDepth = rear()
  assert.ok(Math.abs(halfDepth+length/2)<.3)
  set(2)
  assert.ok(Math.abs(rear()+length)<.3)
  const crown = hit([.001,1.2,-3],[0,1,0])
  assert.equal(crown.object.name,'窑拱')
  assert.ok(Math.abs(crown.point.y-spring-R)<.005)
  assert.equal(hit([0,1.2,-3],[1,0,0]).object.name,'窑壁')
  assert.equal(hit([.5,1.2,-3],[0,-1,0]).object.name,'窑内地面')
  const has = name => visible().some(o => o.name===name)
  assert.ok(!has('砖券窑脸'))
  set(3)
  assert.ok(has('砖券窑脸')&&!has('木门'))
  set(4)
  assert.ok(has('木门')&&has('木格窗')&&has('土炕与铺盖')&&has('陶瓮'))
  assert.equal(hit([.32,1.2,4.8],[0,0,-1]).object.name,'木门')
  set(4,'inside',1)
  assert.ok(rear() < -5)
  set(4,'glass')
  assert.ok(visible().some(o=>o.material.transparent))
  set(1.5,'section')
  assert.ok(cut.visible&&!halves[1].half.visible&&has('覆土'))
  set(1.5)
  assert.ok(!cut.visible&&halves[1].half.visible)
  assert.equal(rear(),halfDepth)
  assert.ok(!has('木门')&&!has('陶瓮')&&!has('砖券窑脸'))
  assert.ok(visible().every(o=>!o.material.transparent))
})

test('按住任一工序连续施工，中途换向不跳步，选址与完工处停止',()=>{
  assert.equal(startAt(4,null,1),1)
  assert.equal(startAt(4,null,-1),4)
  assert.equal(startAt(4,0,1),0)
  for(let i=0;i<4;i++){
    assert.equal(startAt(4,i+1,1),i)
    assert.equal(startAt(i+.55,i+1,-1),i+.55)
    const up=advance(i,1,.75)
    assert.ok(up>i&&up<i+1)
    assert.ok(Math.abs(advance(up,-1,.75)-i)<1e-8)
    assert.equal(advance(i,1,20),i+1)
    assert.equal(advance(i+1,-1,20),i)
  }
  assert.equal(advance(4,1,1),4)
  assert.equal(advance(0,-1,1),0)
})

test('土墙在整崖时成形，墙后沟底从中心向两侧连续降低，室内留出过道',()=>{
  const {root,set}=buildCave()
  const box=name=>new Box3().setFromObject(root.getObjectByName(name))
  const visible=name=>{
    let found=false
    root.traverseVisible(obj=>{if(obj.name===name)found=true})
    return found
  }
  set(0)
  assert.ok(!visible('崖畔挡水土墙'))
  set(1)
  assert.ok(visible('崖畔挡水土墙')&&visible('崖顶排水沟'))
  assert.ok(box('崖畔挡水土墙').min.z>drainZ)
  for(const sign of [-1,1])for(let i=1;i<=48;i++){
    const x=width*sign*i/48
    const h=height(x,drainZ)
    assert.ok(h<height(x-sign*width/48,drainZ))
    assert.ok(h<height(x,drainZ-.35)&&h<height(x,drainZ+.35))
  }
  set(4)
  const bed=box('土炕与铺盖'),stove=box('连炕锅灶'),grain=box('窑掌粮囤')
  assert.ok(bed.max.z>-.5&&bed.max.x<-.5)
  assert.ok(Math.abs(bed.min.z-stove.max.z)<.05)
  assert.ok(box('木桌与板凳').min.x>.7&&box('水缸与案板').max.x<-.4)
  assert.ok(grain.max.z<-5&&box('窑掌面袋').max.z<-5)
  assert.ok(box('院中柿树').max.x < -R)
  set(4,'section')
  assert.ok(visible('崖畔挡水土墙')&&visible('连炕锅灶')&&!visible('木桌与板凳'))
  set(.1)
  assert.ok(!visible('崖畔挡水土墙')&&!visible('院中柿树')&&!visible('连炕锅灶'))
})

test('福字贴在两门扇的中线，避开门梃和铜环，随门扇一起转动',()=>{
  const {root,set}=buildCave()
  const papers=[]
  root.traverseVisible(o=>{if(o.isMesh&&o.material.userData.map==='fu')papers.push(o)})
  assert.equal(papers.length,2)
  for(const open of [0,.5,1]){
    set(4,'outside',open)
    root.updateMatrixWorld(true)
    for(const [i,paper] of papers.entries()){
      const side=i*2-1
      const bounds=new Box3().setFromObject(paper)
      const p=bounds.getCenter(new Vector3())
      assert.equal(paper.parent.name,'木门')
      const local=paper.parent.parent.worldToLocal(p.clone())
      assert.ok(Math.abs(local.x+.301*side)<1e-5)
      assert.ok(Math.abs(local.z-.042)<1e-5)
      assert.ok(bounds.min.y>1.12&&bounds.max.y<1.75)
      if(!open)assert.ok(Math.abs(p.x-side*.30)<1e-5&&bounds.max.x-bounds.min.x<.43)
      else assert.ok(p.z<0)
    }
  }
})

test('秋塬地形衔接院前小路，侧坡随整崖变化，剖切时不遮住洞室',()=>{
  const {root,update}=countryside(null)
  const eye={position:new Vector3(3,4,13)}
  const visible=name=>{let found=false;root.traverseVisible(o=>{if(o.name===name)found=true});return found}
  update(0,'outside',eye)
  const cliff=root.getObjectByName('黄土沟壑').geometry.attributes.position
  const raw=cliff.getZ(0)
  assert.equal(field(0,4.9).path,0)
  assert.ok(Math.abs(field(0,4.9).y)<.03)
  update(1,'outside',eye)
  assert.ok(cliff.getZ(0)<raw)
  for(const mode of ['outside','front','drainage','section','glass','inside','outside']){
    update(4,mode,eye)
    assert.ok(visible('秋日天空')&&visible('远山')&&visible('塬下梯田与土路'))
    assert.equal(visible('崖畔坡地'),!['section','glass'].includes(mode))
    assert.equal(visible('柴篱与草丛'),!['section','glass'].includes(mode))
  }
  update(0,'outside',eye)
  assert.equal(cliff.getZ(0),raw)
})

test('彭阳离线页自带贴图、分步图，GLB 内嵌模型材质与几何', async () => {
  const html = await readFile(new URL('index.html',output),'utf8')
  assert.doesNotMatch(html, /<(?:script|img)\b[^>]*\bsrc=/i)
  assert.equal(html.match(/data:image\/webp;base64,/g)?.length,11)
  assert.equal(html.match(/data:image\/jpeg;base64,/g)?.length,5)
  const file = await readFile(new URL('pengyang-cave.glb',output))
  assert.equal(file.toString('ascii',0,4),'glTF')
  assert.equal(file.readUInt32LE(8),file.length)
  const gltf=JSON.parse(file.subarray(20,20+file.readUInt32LE(12)))
  assert.equal(gltf.images.length,5)
  assert.ok(gltf.images.every(image=>image.bufferView!==undefined&&!image.uri))
  assert.ok(gltf.nodes.some(node=>node.name==='砖券窑脸'))
  for(const name of ['崖畔挡水土墙','崖顶排水沟','院中柿树','连炕锅灶','窑掌粮囤']){
    assert.ok(gltf.nodes.some(node=>node.name===name),name)
  }
  for(const mesh of gltf.meshes)for(const {attributes,indices} of mesh.primitives){
    const positions=gltf.accessors[attributes.POSITION]
    assert.ok(positions.min.concat(positions.max).every(Number.isFinite))
    assert.ok(gltf.accessors[indices].max[0]<positions.count)
    for(const key of ['TEXCOORD_0','COLOR_0','NORMAL'])assert.equal(gltf.accessors[attributes[key]].count,positions.count)
  }
})
