import { createServer } from 'node:http'
import { mkdtemp,mkdir,rm,writeFile,rename } from 'node:fs/promises'
import { once } from 'node:events'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { spawn } from 'node:child_process'
import sharp from 'sharp'
import { browserPath } from '../../scripts/browser-path.mjs'
import { bundle,out } from './bundle.mjs'

const film=process.argv.includes('--film')
const html='<!doctype html><meta charset="utf-8"><body><script>'+await bundle(film?'film.js':'plates.js')+'</script>'
await mkdir(join(out,'plates'),{recursive:true})
const profile=await mkdtemp(join(tmpdir(),'nx-cave-'))
const {promise,resolve,reject}=Promise.withResolvers()
let encoder,encoded,frames=0
if(film){
  encoder=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','24',
    '-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264','-preset','fast','-crf','17',
    '-pix_fmt','yuv420p','-movflags','+faststart',join(out,'pengyang-cave.rendering.mp4')],
    {windowsHide:true,stdio:['pipe','ignore','inherit']})
  encoder.on('error',reject)
  encoder.stdin.on('error',reject)
  encoded=once(encoder,'close')
}
const server=createServer(async(req,res)=>{
  if(req.url==='/'){res.setHeader('Content-Type','text/html');res.end(html);return}
  if(req.method!=='POST'||!/^\/(outside|section|front|door|glass|drainage|inside|dig|[0-3]|frame|error|finish)$/.test(req.url)){
    res.writeHead(404).end()
    return
  }
  const name=req.url.slice(1)
  try{
    const chunks=[]
    for await(const part of req)chunks.push(part)
    const buffer=Buffer.concat(chunks)
    if(film&&name==='frame'){
      if(!encoder.stdin.write(buffer))await once(encoder.stdin,'drain')
      if(++frames%60===0)console.log(frames,'frames')
      res.end()
      return
    }
    if(name==='finish'){
      if(film){
        encoder.stdin.end()
        if((await encoded)[0]!==0||frames!==Number(buffer.toString()))throw Error('Incomplete video')
        await rename(join(out,'pengyang-cave.rendering.mp4'),join(out,'pengyang-cave.mp4'))
      }else await writeFile(join(out,'pengyang-cave.glb'),buffer)
      res.end()
      resolve()
      return
    }
    if(name==='error')throw Error(buffer.toString())
    const img=sharp(buffer)
    if(name!=='door')await img.clone().resize(1120).webp({quality:89}).toFile(join(out,'plates',name+'.webp'))
    if(['outside','inside','section','dig','front','door','glass','drainage'].includes(name)){
      await img.removeAlpha().png().toFile(join(out,name+'.png'))
    }
    console.log(name,buffer.length)
    res.end()
  }catch(e){res.writeHead(500).end();reject(e)}
})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const chrome=spawn(browserPath,['--headless','--no-first-run','--disable-sync','--disable-background-networking',
  '--enable-unsafe-swiftshader','--use-angle=swiftshader','--user-data-dir='+profile,'http://127.0.0.1:'+server.address().port],
  {windowsHide:true,stdio:'ignore'})
chrome.on('error',reject)
chrome.on('exit',code=>reject(Error('Browser quit '+code)))
const timer=setTimeout(()=>reject(Error('Renderer timed out')),film?900000:120000)
try{await promise}finally{
  clearTimeout(timer)
  if(encoder&&encoder.exitCode===null)encoder.kill()
  server.close()
  if(chrome.exitCode===null){const exit=once(chrome,'exit');chrome.kill();await exit}
  await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:220})
}
