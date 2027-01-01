import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const here=dirname(fileURLToPath(import.meta.url))
export const output=resolve(here,'../../outputs/guyuan-house')
const license=await readFile(join(here,'../../node_modules/three/LICENSE'),'utf8')
const views=['home','frame','cut','yard','village','dusk','snow','1','2','3','4','5','6']
export async function bundle(entry, dir=null) {
  const images={maps:{},plates:{}}
  async function asset(path,name,mime) {
    if(dir) {
      await copyFile(path,join(dir,name))
      return name
    }
    return 'data:image/'+mime+';base64,'+(await readFile(path)).toString('base64')
  }
  for(const key of ['loess','wood','stone']){
    images.maps[key]=await asset(join(here,'textures',key+'.jpg'),key+'.jpg','jpeg')
  }
  const terrain='terrarium-13-6514-3213.png'
  images.terrain=await asset(join(here,'textures',terrain),terrain,'png')
  if(entry==='viewer.js'){
    for(const key of views){
      images.plates[key]=await asset(join(output,'plates',key+'.webp'),key+'.webp','webp')
    }
    images.plates[7]=images.plates.home
  }
  const result=await build({
    entryPoints:[join(here,entry)],bundle:true,write:false,minify:true,format:'iife',target:'es2020',
    define:{HOUSE_ASSETS:JSON.stringify(images)}
  })
  return '/*! '+license+' */\n'+result.outputFiles[0].text.replaceAll('</script','<\\/script')
}

export async function syncHouseViewer(dir) {
  await mkdir(dir || output,{recursive:true})
  const script=await bundle('viewer.js',dir)
  const page=await readFile(join(here,'template.html'),'utf8')
  if(dir)await writeFile(join(dir,'viewer.js'),script)
  await writeFile(join(dir || output,'index.html'),page.replace('<!--VIEWER-->',()=>
    dir ? '<script src="./viewer.js"></script>' : '<script>'+script+'</script>'))
}
