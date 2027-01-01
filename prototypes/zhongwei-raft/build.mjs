import fs from 'node:fs/promises'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {bundle,contact,files,out,cwd,copyright,views} from './bundle.mjs'
import {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js'
import {createRaft} from './raft.js'
await fs.mkdir(out,{recursive:true})
if(process.argv[2]==='film'){
  const {renderPlates}=await import('./render.mjs')
  await renderPlates(await bundle("import './film.js'"),out,true)
}else if(process.argv[2]==='render'){
  const {renderPlates}=await import('./render.mjs')
  await renderPlates(await bundle("import './plates.js'"),out)
}else{
  // GLTFExporter writes geometry and scene hierarchy. Append the exact JPEGs without re-encoding.
  globalThis.FileReader=class{
    readAsArrayBuffer(blob){blob.arrayBuffer().then(value=>{this.result=value;this.onloadend?.()})}
  }
  const {root}=createRaft(contact)
  root.userData={type:'十四囊式结构示意',rows:[5,4,5],scale:'近似比例，非测绘复原'}
  const bytes=Buffer.from(await new GLTFExporter().parseAsync(root,{binary:true,trs:true}))
  const offset=bytes.readUInt32LE(12)+20
  const json=JSON.parse(bytes.subarray(20,offset).toString('utf8'))
  const chunks=[bytes.subarray(offset+8)]
  let length=chunks[0].length
  json.images=[]
  json.textures=[]
  json.samplers=[{magFilter:9729,minFilter:9987,wrapS:10497,wrapT:10497}]
  for(const {key,buffer} of files){
    const [name,normal]=key.split('-')
    const material=json.materials.find(m=>m.name===name)
    const view=json.bufferViews.push({buffer:0,byteOffset:length,byteLength:buffer.length})-1
    const source=json.images.push({name:key,mimeType:'image/jpeg',bufferView:view})-1
    const index=json.textures.push({sampler:0,source})-1
    if(normal)material.normalTexture={index,scale:name==='twine'?.92:.84}
    else (material.pbrMetallicRoughness??={}).baseColorTexture={index}
    const pad=Buffer.alloc((4-buffer.length%4)%4)
    chunks.push(buffer,pad);length+=buffer.length+pad.length
  }
  json.buffers[0].byteLength=length
  const j=Buffer.from(JSON.stringify(json))
  const body=Buffer.concat([j,Buffer.alloc((4-j.length%4)%4,32)])
  const u32=(...ints)=>Buffer.from(new Uint32Array(ints).buffer)
  const result=Buffer.concat([u32(0x46546c67,2,28+length+body.length,body.length,0x4e4f534a),body,u32(length,0x004e4942),...chunks])
  await fs.writeFile(path.join(out,'zhongwei-raft.glb'),result)
  console.log('GLB',result.length,json.meshes.length,json.nodes.length)
  const previews={}
  for(const n of views){
    try{previews[n]='data:image/webp;base64,'+(await fs.readFile(path.join(out,'plates',n+'.webp'))).toString('base64')}catch{}
  }
  // Only the WebGL fallback needs video. Keep it in the offline page itself.
  const movie=path.join(out,'raft-demo.mp4')
  const preview=path.join(out,'plates','preview.mp4')
  const source=await fs.stat(movie).catch(()=>null)
  if(source){
    const existing=await fs.stat(preview).catch(()=>null)
    if(!existing||existing.mtimeMs<source.mtimeMs){
      execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',movie,'-vf','scale=960:540',
        '-an','-c:v','libx264','-crf','23','-preset','medium','-movflags','+faststart',preview],{windowsHide:true})
    }
    previews.film='data:video/mp4;base64,'+(await fs.readFile(preview)).toString('base64')
  }
  const html=await fs.readFile(path.join(cwd,'template.html'),'utf8')
  const script=await bundle("import './viewer.js'",previews)
  await fs.writeFile(path.join(out,'index.html'),html.replace('/*BUNDLE*/',()=>('/*! '+copyright+' */\n'+script)))
  console.log('Interactive page',script.length)
}

