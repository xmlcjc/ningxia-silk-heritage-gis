import {build} from 'esbuild'
import {readFile,writeFile,copyFile,mkdir} from 'node:fs/promises'
import {dirname,join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
const dir=dirname(fileURLToPath(import.meta.url))
export const output=resolve(dir,'../../outputs/yanchi-puppet')
export async function bundle(entry,inline=true){
  const asset=async (name,type,online)=>inline?'data:'+type+';base64,'+(await readFile(join(output,name))).toString('base64'):online
  const inlineModel=async name=>inline?(await readFile(join(output,name+'.glb'))).toString('base64'):''
  const define={
    PUPPET_DATA:JSON.stringify(await inlineModel('yanchi-puppet')),
    RIVAL_DATA:JSON.stringify(await inlineModel('xiji-puppet')),
    SCORE_URL:JSON.stringify(await asset('stage.mp3','audio/mpeg','./stage.mp3')),
    PHOTO_URLS:JSON.stringify(await Promise.all(['04','02'].map(i=>asset('../../public/heritage/06/'+i+'.jpg','image/jpeg','../../heritage/06/'+i+'.jpg'))))
  }
  const built=await build({entryPoints:[join(dir,entry)],bundle:true,format:'iife',minify:true,write:false,
    define,target:'es2020',legalComments:'inline'})
  const license=await readFile(join(dir,'../../node_modules/three/LICENSE'),'utf8')
  return '/*! '+license+' */\n'+built.outputFiles[0].text.replaceAll('</script','<\\/script')
}
export async function syncPuppetViewer(dest){
  await mkdir(dest||output,{recursive:true})
  const script=await bundle('viewer.js',!dest)
  if(dest){
    for(const asset of ['yanchi-puppet.glb','xiji-puppet.glb','stage.mp3','hero.webp'])await copyFile(join(output,asset),join(dest,asset))
    await writeFile(join(dest,'viewer.js'),script)
  }
  const html=await readFile(join(dir,'template.html'),'utf8')
  await writeFile(join(dest||output,'index.html'),html.replace('<!--VIEWER-->',()=>dest?'<script src="./viewer.js"></script>':'<script>'+script+'</script>'))
}
if(process.argv[1]===fileURLToPath(import.meta.url))await syncPuppetViewer()
