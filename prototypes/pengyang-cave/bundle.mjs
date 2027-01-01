import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises'
import {dirname,resolve,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'

export const here=dirname(fileURLToPath(import.meta.url))
export const out=resolve(here,'../../outputs/pengyang-cave')
export const textures=['loess','wood','cut','stone','fu']
const license=await readFile(join(here,'../../node_modules/three/LICENSE'),'utf8')

export async function bundle(entry,dir){
  const maps={},plates={}
  async function asset(path,name,type){
    if(dir){
      await copyFile(path,join(dir,name))
      return name
    }
    return 'data:image/'+type+';base64,'+(await readFile(path)).toString('base64')
  }
  for(const key of textures)maps[key]=await asset(join(here,'textures',key+'.jpg'),key+'.jpg','jpeg')
  if(entry==='viewer.js'){
    for(const key of ['0','1','2','3','outside','section','inside','front','glass','drainage','dig']){
      plates[key]=await asset(join(out,'plates',key+'.webp'),key+'.webp','webp')
    }
  }
  const result=await build({entryPoints:[join(here,entry)],bundle:true,format:'iife',write:false,minify:true,
    target:'es2020',define:{CAVE_ASSETS:JSON.stringify({maps,plates})}})
  return '/*! '+license+' */\n'+result.outputFiles[0].text.replaceAll('</script','<\\/script')
}

export async function syncCaveViewer(dir){
  await mkdir(dir||out,{recursive:true})
  const html=await readFile(join(here,'template.html'),'utf8')
  const code=await bundle('viewer.js',dir)
  if(dir)await writeFile(join(dir,'viewer.js'),code)
  await writeFile(join(dir||out,'index.html'),html.replace('<!--VIEWER-->',()=>
    dir?'<script src="./viewer.js"></script>':'<script>'+code+'</script>'))
}
