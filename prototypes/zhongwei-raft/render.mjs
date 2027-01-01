import {createServer} from 'node:http'
import path from 'node:path'
import {spawn} from 'node:child_process'
import {tmpdir} from 'node:os'
import fs from 'node:fs/promises'
import sharp from 'sharp'
import {once} from 'node:events'
import {browserPath} from '../../scripts/browser-path.mjs'
export async function renderPlates(bundle,out,video=false){
  const temp=await fs.mkdtemp(path.join(tmpdir(),'raft-render-'))
  const output=path.join(out,'plates')
  await fs.mkdir(output,{recursive:true})
  const input='<!doctype html><meta charset="utf-8"><script>'+bundle+'</script>'
  let done,fail
  const finished=new Promise((r,j)=>{done=r;fail=j})
  let encoder,encoded,frames=0
  const movie=path.join(out,'raft-demo.mp4')
  if(video){
    encoder=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','30',
      '-vcodec','mjpeg','-i','pipe:0','-an','-vcodec','libx264','-preset','fast','-crf','17',
      '-pix_fmt','yuv420p','-movflags','+faststart',movie],{windowsHide:true,stdio:['pipe','ignore','inherit']})
    encoder.on('error',fail)
    encoder.stdin.on('error',fail)
    encoded=once(encoder,'close')
  }
  const server=createServer(async(req,res)=>{
    if(req.method==='GET'&&req.url==='/'){res.setHeader('Content-Type','text/html');res.end(input);return}
    if(req.method!=='POST'||!/^\/(frame|finish|river|hero|apart|bottom|top|side|skin|pack|deck|error)$/.test(req.url)){res.writeHead(404).end();return}
    const chunks=[]
    for await (const c of req)chunks.push(c)
    const bytes=Buffer.concat(chunks),name=req.url.slice(1)
    if(name==='error'){res.end();fail(Error(bytes.toString()));return}
    try{
      if(video&&name==='frame'){
        if(!encoder.stdin.write(bytes))await once(encoder.stdin,'drain')
        if(++frames%60===0)console.log(frames,'frames',new Date().toISOString())
        res.end('ok')
        return
      }
      if(video&&name==='finish'){
        encoder.stdin.end()
        const [code]=await encoded
        if(code!==0||frames!==Number(bytes.toString()))throw Error('Incomplete video')
        res.end('ok')
        done()
        return
      }
      console.log(name,bytes.length)
      await sharp(bytes).resize(1150).webp({quality:90}).toFile(path.join(output,name+'.webp'))
      if(['hero','apart','river'].includes(name)){
        await sharp(bytes).flatten({background:'#f6f1e8'}).resize(1500).png().toFile(path.join(out,name+'.png'))
      }
      res.end('ok')
      if(name==='deck')done()
    }catch(e){res.writeHead(500).end();fail(e)}
  })
  await new Promise(r=>server.listen(0,'127.0.0.1',r))
  const browser=spawn(browserPath,[
    '--headless','--no-first-run','--disable-background-networking','--disable-sync','--disable-extensions','--use-angle=swiftshader',
    '--user-data-dir='+temp,'http://127.0.0.1:'+server.address().port
  ],{windowsHide:true,stdio:['ignore','ignore','pipe']})
  browser.stderr.on('data',b=>{if(/Context lost|WebGL|ERROR:gpu/i.test(String(b)))console.log(String(b).slice(0,200))})
  browser.on('error',fail)
  const closed=once(browser,'close').catch(()=>{})
  browser.on('exit',code=>fail(new Error('Render process exited '+code)))
  const deadline=setTimeout(()=>fail(Error('render timed out')),video?900000:110000)
  try{await finished}finally{
    clearTimeout(deadline)
    if(encoder&&encoder.exitCode===null)encoder.kill()
    browser.kill()
    server.closeAllConnections()
    server.close()
    await closed
    await fs.rm(temp,{recursive:true,force:true,maxRetries:4}).catch(()=>{})
  }
}
