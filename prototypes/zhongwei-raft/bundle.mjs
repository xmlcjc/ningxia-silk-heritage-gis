import fs from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'

const cwd=path.dirname(fileURLToPath(import.meta.url))
const out=path.resolve(cwd,'../../outputs/zhongwei-raft')
const contact=await fs.readFile(path.join(cwd,'textures/contact.bin'))
const maps={contact:contact.toString('base64')},files=[]
for(const m of ['wood','hide','twine'])for(const suffix of ['','-n']){
  const key=m+suffix
  const buffer=await fs.readFile(path.join(cwd,'textures',key+'.jpg'))
  maps[key]='data:image/jpeg;base64,'+buffer.toString('base64')
  files.push({key,buffer})
}
async function bundle(entry,extra={},textures=maps){
  const result=await build({stdin:{contents:entry,resolveDir:cwd},bundle:true,write:false,minify:true,format:'iife',target:'es2020',legalComments:'inline',
    plugins:[{name:'model-maps',setup(b){
      b.onResolve({filter:/^(textures|previews)$/},a=>({path:a.path,namespace:'images'}))
      b.onLoad({filter:/.*/,namespace:'images'},a=>({loader:'json',contents:JSON.stringify(a.path==='textures'?textures:extra)}))
    }}]})
  return result.outputFiles[0].text.replaceAll('</script','<\\/script')
}
const copyright=await fs.readFile(path.join(cwd,'../../node_modules/three/LICENSE'),'utf8')

export const views=['hero','bottom','top','side','skin','pack','deck','apart','river']
export {bundle,contact,files,out,cwd,copyright}

// The website shares the offline model and controls, but fetches textures and
// fallback media separately. Only the offline export needs the embedded video.
export async function syncRaftViewer(dir){
  await fs.mkdir(dir,{recursive:true})
  const textures={contact:maps.contact}
  const previews={film:'preview.mp4'}
  for(const {key,buffer} of files){
    textures[key]=key+'.jpg'
    await fs.writeFile(path.join(dir,textures[key]),buffer)
  }
  for(const name of views)previews[name]=name+'.webp'
  for(const asset of Object.values(previews)){
    await fs.copyFile(path.join(out,'plates',asset),path.join(dir,asset))
  }
  const script=await bundle("import './viewer.js'",previews,textures)
  const html=await fs.readFile(path.join(cwd,'template.html'),'utf8')
  await fs.writeFile(path.join(dir,'viewer.js'),'/*! '+copyright+' */\n'+script)
  await fs.writeFile(path.join(dir,'index.html'),html.replace('<script>/*BUNDLE*/</script>','<script src="./viewer.js"></script>'))
}
