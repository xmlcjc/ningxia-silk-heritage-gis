import {studio} from './studio.js'
import {base,perform} from './rig.js'
import {duration,sceneTitle} from './duel.js'
const submit=(name,data)=>fetch('/'+name,{method:'POST',body:data})
async function render(){
  const film=location.search==='?film',w=film?1280:1728,h=film?720:1080
  const canvas=document.createElement('canvas'),frame=document.createElement('canvas')
  frame.width=canvas.width=w;frame.height=canvas.height=h
  const ctx=frame.getContext('2d',{alpha:false})
  const bytes=Uint8Array.from(atob(PUPPET_DATA),x=>x.charCodeAt(0)).buffer
  const engine=await studio(canvas,bytes,()=>{},film)
  await engine.loadOpponent(Uint8Array.from(atob(RIVAL_DATA),x=>x.charCodeAt(0)).buffer)
  const backgrounds=[false,true].map(screen=>{
    const c=document.createElement('canvas')
    c.width=w;c.height=h
    const b=c.getContext('2d')
    b.scale(w/1280,h/720)
    const light=b.createRadialGradient(633,313,31,633,313,790)
    light.addColorStop(0,screen?'#fff6c3':'#fffced');light.addColorStop(.56,screen?'#ffe09b':'#fff0cd');light.addColorStop(1,screen?'#c66e28':'#e6bf84')
    b.fillStyle=light;b.fillRect(0,0,1280,720)
    let seed=5517
    const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
    for(let k=0;k<3;k++){
      b.fillStyle=screen?'#89361227':'#ad702016'
      b.beginPath();b.moveTo(0,720)
      let j=0
      for(let x=0;x<=1280;x+=4){
        j=j*.89+(rnd()-.5)*(11-3*k)
        b.lineTo(x,495+93*k-130*Math.pow((x-640)/660,2)+j+17*Math.sin(x/62+k*3)+27*Math.cos(x/111-k))
      }
      b.lineTo(1280,720);b.fill()
    }
    b.fillStyle='#68371413'
    for(let i=0;i<235000;i++)b.fillRect(rnd()*1280,rnd()*720,1,1)
    b.strokeStyle='#ae713555';b.lineWidth=1;b.strokeRect(18,18,1244,684)
    for(const x of [18,1262])for(const y of [18,702]){
      b.save();b.translate(x,y);b.scale(x===18?1:-1,y===18?1:-1);b.lineWidth=2
      b.stroke(new Path2D('M0 65V29H30V0 M0 22H22V0 M7 7H15V15H7Z M0 35H37V0 M-5 5H-5V-5H80 M5 -5H-5V80'))
      b.restore()
    }
    return c
  })
  async function plate(name,step,p=base,screen=false,yaw=0,title='',compact=false,work=null,duel=null){
    engine.draw({step,p,screen,yaw,pitch:yaw?.065:0,panX:compact?0:.078,zoom:.97,work,duel})
    ctx.drawImage(backgrounds[Number(screen)],0,0)
    ctx.drawImage(canvas,0,0)
    if(duel!=null){
      ctx.save();ctx.scale(w/1280,h/720)
      ctx.fillStyle='#692214';ctx.font='bold 20px SimSun,serif';ctx.textAlign='center'
      ctx.fillText('盐池皮影戏    /    '+sceneTitle(duel),640,53)
      ctx.font='15px "Microsoft YaHei",sans-serif'
      ctx.fillText('宁夏名录图版复原    ·    新编操演',640,682)
      ctx.restore()
    }else if(!compact){
      ctx.save();ctx.scale(w/1280,h/720)
      ctx.fillStyle='#9e311c'
      ctx.fillRect(71,79,5,68)
      ctx.font='18px "Microsoft YaHei",sans-serif'
      ctx.fillText('宁 夏   ·   盐 池',95,98)
      ctx.fillStyle='#422614'
      ctx.font='bold 34px SimSun,serif'
      ctx.fillText('盐池皮影戏',93,145)
      ctx.font='19px "Microsoft YaHei",sans-serif';ctx.fillStyle='#7c4825'
      ctx.fillText(title,94,190)
      ctx.font='16px "Microsoft YaHei",sans-serif';ctx.textAlign='right'
      ctx.fillText('名录戏偶   /   据图复原',1210,656)
      ctx.restore()
    }
    const image=await new Promise(r=>frame.toBlob(r,film?'image/jpeg':'image/png',.96))
    if(!(await submit(name,image)).ok)throw Error('Export failed')
  }
  if(!film){
    await plate('hero',4,base,false,-.14,'执签操演')
    await plate('apart',2,base,false,.15,'十五片影偶构件')
    await plate('screen',4,perform(2,.4),true,0,'亮子前的身影')
    await plate('poster',4,base,false,0,'',true)
    await plate('hide',0,base,false,0,'选皮描样',false,.355)
    await plate('carve',1,base,false,0,'沿线镂刻',false,.56)
    await plate('paint',2,base,false,0,'逐片敷彩',false,.61)
    await plate('duel',4,base,true,0,'',false,null,4.2)
  }else{
    for(let i=0;i<duration*24;i++)await plate('frame',4,base,true,0,'',false,null,i/24)
  }
  await submit('finish',film?String(duration*24):'0')
}
render().catch(e=>submit('error',String(e.stack)))
