// Deterministic offscreen frames, using the same studio and hinges as the embed.
import {createServer} from 'node:http'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {join} from 'node:path'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {browserPath} from '../../scripts/browser-path.mjs'
import {bundle,output} from './bundle.mjs'
import sharp from 'sharp'
const film=process.argv.includes('--film')
const page='<!doctype html><meta charset="utf-8"><body><script>'+await bundle('plates.js')+'</script>'
const profile=await mkdtemp(join(tmpdir(),'yc-frames-'))
const {promise,resolve,reject}=Promise.withResolvers()
let count=0
const encoder=film?spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-framerate','24','-f','image2pipe','-vcodec','mjpeg','-i','pipe:0','-i',join(output,'stage.mp3'),'-c:a','aac','-b:a','192k','-af','volume=4dB','-c:v','libx264','-threads','3','-preset','fast','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',join(output,'puppet-demo.mp4')],{stdio:['pipe','ignore','inherit'],windowsHide:true}):null
encoder?.on('error',reject)
encoder?.stdin.on('error',reject)
const encoded=encoder&&once(encoder,'close')
const server=createServer(async(req,res)=>{
  if(req.url==='/'||req.url==='/?film'){res.setHeader('Content-Type','text/html');res.end(page);return}
  const name=req.url.slice(1)
  if(req.method!=='POST'||!['hero','apart','hide','carve','paint','duel','poster','screen','frame','finish','error'].includes(name))return res.writeHead(404).end()
  try{
    const chunks=[]
    for await(const chunk of req)chunks.push(chunk)
    const data=Buffer.concat(chunks)
    if(name==='error')throw Error(data.toString())
    if(name==='finish'){
      if(encoder){
        encoder.stdin.end()
        if((await encoded)[0]||count!==Number(data.toString()))throw Error('Incomplete encoding')
      }
      res.end();resolve();return
    }
    if(name==='frame'){
      if(!encoder.stdin.write(data))await once(encoder.stdin,'drain')
      if(++count%48===0)console.log(count,'frames')
    }else if(name==='poster')await sharp(data).resize(1080).webp({quality:91}).toFile(join(output,'hero.webp'))
    else await sharp(data).png({palette:true,quality:98}).toFile(join(output,name+'.png'))
    res.end('ok')
  }catch(e){res.writeHead(500).end();reject(e)}
})
await new Promise(done=>server.listen(0,'127.0.0.1',done))
const processRenderer=spawn(browserPath,['--headless','--no-first-run','--disable-extensions','--disable-background-networking','--use-angle=swiftshader','--enable-unsafe-swiftshader','--user-data-dir='+profile,'http://127.0.0.1:'+server.address().port+'/'+(film?'?film':'')],{windowsHide:true,stdio:'ignore'})
processRenderer.on('error',reject)
processRenderer.on('exit',code=>reject(Error('Renderer closed '+code)))
const close=once(processRenderer,'close')
const deadline=setTimeout(()=>reject(Error('Render timed out')),film?1500000:420000)
try{await promise}finally{
  clearTimeout(deadline)
  if(encoder&&encoder.exitCode===null)encoder.kill()
  processRenderer.kill();server.closeAllConnections();server.close()
  await close
  await rm(profile,{recursive:true,force:true,maxRetries:3}).catch(()=>{})
}

