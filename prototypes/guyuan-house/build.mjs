import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { browserPath } from '../../scripts/browser-path.mjs'
import { bundle, output, syncHouseViewer } from './bundle.mjs'

// Use Chromium as an offline WebGL renderer for both the interactive viewer's
// fallback images and a portable, fully textured courtyard model.
async function render(film=false) {
  const dir=join(output,'plates')
  await mkdir(dir,{recursive:true})
  const page='<!DOCTYPE html><meta charset="utf-8"><body><script>'+await bundle(film?'film.js':'plates.js')+'</script>'
  const tmp=await mkdtemp(join(tmpdir(),'guyuan-render-'))
  const {promise,resolve,reject}=Promise.withResolvers()
  let encoder,encoded,frames=0
  if(film){
    encoder=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','24',
      '-vcodec','mjpeg','-i','pipe:0','-an','-vcodec','libx264','-preset','fast','-crf','16',
      '-pix_fmt','yuv420p','-movflags','+faststart',join(output,'guyuan-house.mp4')],
      {windowsHide:true,stdio:['pipe','ignore','inherit']})
    encoder.on('error',reject)
    encoder.stdin.on('error',reject)
    encoded=once(encoder,'close')
  }
  const server=createServer(async(req,res)=>{
    if(req.method==='GET'&&req.url==='/'){
      res.setHeader('content-type','text/html')
      res.end(page)
      return
    }
    if(req.method!=='POST'||!/^\/(home|cut|frame|yard|village|dusk|snow|[1-6]|error|model|finish)$/.test(req.url)){
      res.writeHead(404).end()
      return
    }
    const key=req.url.slice(1)
    try {
      const data=[]
      for await(const chunk of req)data.push(chunk)
      const buffer=Buffer.concat(data)
      if(key==='error')throw Error(buffer.toString())
      if(film){
        if(key==='frame'){
          if(!encoder.stdin.write(buffer))await once(encoder.stdin,'drain')
          if(++frames%48===0)console.log(frames,'frames')
        }else if(key==='finish'){
          encoder.stdin.end()
          if((await encoded)[0]!==0||frames!==Number(buffer.toString()))throw Error('Incomplete film')
          resolve()
        }
        res.end('ok')
        return
      }
      if(key==='model'){
        await writeFile(join(output,'guyuan-house.glb'),buffer)
      }else{
        const raw=sharp(buffer)
        await raw.clone().resize(1120).webp({quality:88}).toFile(join(dir,key+'.webp'))
        if(isNaN(Number(key))){
          await raw.flatten({background:'#f7f2e8'}).png().toFile(join(output,key+'.png'))
        }
      }
      console.log(key,buffer.length)
      res.end('ok')
      if(key==='model')resolve()
    }catch(error){
      res.writeHead(500).end()
      reject(error)
    }
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const child=spawn(browserPath,['--headless','--no-first-run','--disable-background-networking',
    '--disable-sync','--disable-extensions','--use-angle=swiftshader','--enable-unsafe-swiftshader',
    '--user-data-dir='+tmp,'http://127.0.0.1:'+server.address().port],
    {windowsHide:true,stdio:['ignore','ignore','pipe']})
  child.stderr.on('data',b=>{if(/WebGL|ERROR:gpu/i.test(String(b)))console.log(String(b).slice(0,240))})
  child.on('error',reject)
  child.on('exit',code=>reject(new Error('Renderer exited '+code)))
  const deadline=setTimeout(()=>reject(Error('Render timeout')),film?900000:150000)
  const closed=once(child,'close').catch(()=>{})
  try{await promise}finally{
    clearTimeout(deadline)
    if(encoder&&encoder.exitCode===null)encoder.kill()
    child.kill()
    server.closeAllConnections()
    server.close()
    await closed
    await rm(tmp,{recursive:true,force:true,maxRetries:4}).catch(()=>{})
  }
}

if(process.argv.includes('--film'))await render(true)
if(process.argv.includes('--render'))await render()
if(!process.argv.includes('--plates-only'))await syncHouseViewer()
