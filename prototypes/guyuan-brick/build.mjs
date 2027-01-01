import fs from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import sharp from 'sharp'
import {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js'
import {AnimationClip,VectorKeyframeTrack} from 'three'
import {courtyard,inset} from './courtyard.js'
import {shot} from './motion.js'
import {createPanel} from './panel.js'

export const cwd=path.dirname(fileURLToPath(import.meta.url))
export const out=path.resolve(cwd,'../../outputs/guyuan-brick')
await fs.mkdir(out,{recursive:true})
const plates=['mould','release','kiln','polish','fit','wall','gate','yard','front','hero','side','apart','select','ink','rough','ground','fine','flat2','flat3','flat4','flat5']
export async function bundle(name,dir){
  const assets={}
  async function image(file,key,type){
    if(dir){
      assets[key]=path.basename(file)
      await fs.copyFile(file,path.join(dir,assets[key]))
    }else assets[key]='data:image/'+type+';base64,'+(await fs.readFile(file)).toString('base64')
  }
  for(const id of ['panel','stages'])await image(path.join(cwd,id+'.png'),id,'png')
  for(const key of ['loess','wood','stone'])await image(path.join(cwd,'../guyuan-house/textures',key+'.jpg'),key,'jpeg')
  await image(path.join(cwd,'clay.jpg'),'clay','jpeg')
  if(name==='viewer')for(const id of plates)await image(path.join(cwd,'plates',id+'.webp'),id,'webp')
  const result=await build({entryPoints:[path.join(cwd,name+'.js')],bundle:true,minify:true,write:false,target:'es2020',format:'iife',
    plugins:[{name:'maps',setup(b){
      b.onResolve({filter:/^assets$/},()=>({path:'assets',namespace:'brick'}))
      b.onLoad({filter:/.*/,namespace:'brick'},()=>({loader:'json',contents:JSON.stringify(assets)}))
    }}]})
  return result.outputFiles[0].text.replaceAll('</script','<\\/script')
}

export async function raw(name){
  const {data,info}=await sharp(path.join(cwd,name+'.png')).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  return {...info,data}
}
async function glb(){
  const {root}=createPanel({panel:await raw('panel'),stages:await raw('stages')},252)
  // Convert the drawing coordinates to an illustrative scale in metres.
  root.scale.setScalar(.001)
  globalThis.FileReader=class {
    readAsArrayBuffer(blob){blob.arrayBuffer().then(r=>{this.result=r;this.onloadend?.()})}
  }
  const textures={'青砖':await fs.readFile(path.join(cwd,'clay.jpg'))}
  prepareModel(root)
  await writeModel(root,'guyuan-brick',textures)
  const {root:yard}=courtyard()
  prepareModel(yard)
  for(const id of ['loess','stone','wood']){
    textures[id]=await fs.readFile(path.join(cwd,'../guyuan-house/textures',id+'.jpg'))
  }
  root.position.set(...inset)
  yard.add(root)
  const times=[],positions=[]
  for(let frame=0;frame<=96;frame++){
    const {extrusion}=shot(6+frame/96,1.5,-.246,.295,1)
    times.push(frame/24)
    positions.push(inset[0],inset[1],inset[2]+extrusion/1000)
  }
  const track=new VectorKeyframeTrack(root.uuid+'.position',times,positions)
  await writeModel(yard,'brick-courtyard',textures,[new AnimationClip('嵌入影壁',4,[track])])
}
function prepareModel(root){
  root.traverse(obj=>{
    if(!obj.isMesh)return
    const {uv,color}=obj.geometry.attributes
    for(let i=0;i<uv.count;i++)uv.setY(i,1-uv.getY(i))
    for(let i=0;i<color.array.length;i++)color.array[i]=Math.min(color.array[i],1)
  })
}
async function writeModel(root,name,textures,animations=[]){
  const bytes=Buffer.from(await new GLTFExporter().parseAsync(root,{binary:true,trs:true,animations}))
  const offset=20+bytes.readUInt32LE(12)
  const json=JSON.parse(bytes.subarray(20,offset))
  const geometry=bytes.subarray(offset+8)
  const pad=(b,fill)=>Buffer.concat([b,Buffer.alloc((4-b.length%4)%4,fill)])
  const chunks=[geometry]
  let length=geometry.length
  json.images=[]
  json.textures=[]
  for(const material of json.materials){
    const image=textures[material.name]
    if(!image)continue
    const bufferView=json.bufferViews.push({buffer:0,byteOffset:length,byteLength:image.length})-1
    const source=json.images.push({mimeType:'image/jpeg',bufferView})-1
    const index=json.textures.push({source})-1
    material.pbrMetallicRoughness.baseColorTexture={index}
    chunks.push(pad(image,0))
    length+=chunks.at(-1).length
  }
  json.buffers[0].byteLength=length
  const body=pad(Buffer.from(JSON.stringify(json)),32)
  const ints=(...n)=>Buffer.from(new Uint32Array(n).buffer)
  const file=Buffer.concat([ints(0x46546c67,2,28+length+body.length,body.length,0x4e4f534a),body,ints(length,0x004e4942),...chunks])
  await fs.writeFile(path.join(out,name+'.glb'),file)
  console.log(name,file.length,json.meshes.length,json.images.length)
}
export async function syncBrickViewer(dir){
  if(dir)await fs.mkdir(dir,{recursive:true})
  const script=await bundle('viewer',dir)
  const html=await fs.readFile(path.join(cwd,'template.html'),'utf8')
  const license=await fs.readFile(path.join(cwd,'../../node_modules/three/LICENSE'),'utf8')
  const source='/*! '+license+' */\n'+script
  if(dir)await fs.writeFile(path.join(dir,'viewer.js'),source)
  await fs.writeFile(path.join(dir||out,'index.html'),html.replace('<script>/*SCRIPT*/</script>',()=>
    dir?'<script src="./viewer.js"></script>':'<script>'+source+'</script>'))
  console.log(dir?'[sync-viewer] 已同步固原砖雕到 public/viewer/brick/':'Offline page '+script.length)
}

if (path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const mode=process.argv[2]||'all'
  if(mode==='glb'||mode==='all')await glb()
  if(mode==='plates'||mode==='film'||mode==='all'){
    const {renderFrames}=await import('./render.mjs')
    await renderFrames(await bundle(mode==='film'?'film':'plates'),cwd,out,mode==='film')
  }
  if(mode==='web'||mode==='all')await syncBrickViewer()
}
