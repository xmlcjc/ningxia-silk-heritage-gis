import {base,pieces,stages,perform,interpolate,partsInfo,bend,clamp,ease,mix} from './rig.js'
import {studio} from './studio.js'
import {assembly} from './assembly.js'
import {duration,sceneTitle} from './duel.js'

const $=s=>document.querySelector(s)
const canvas=$('#model'),seek=$('#seek'),msg=$('#load')
const nav=[...document.querySelectorAll('nav button')]
const buttons=[...document.querySelectorAll('.actions button')]
document.body.classList.toggle('embedded',new URLSearchParams(location.search).has('embed'))
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const view={zoom:1,yaw:0,pitch:0,panX:0,panY:0}
const pressed=(button,on)=>button.setAttribute('aria-pressed',String(on))
const music=new Audio()
music.preload='none'
music.src=SCORE_URL
// Normal playback in seconds: drawing, cutting, dyeing and assembly.
const seconds=[6,7,6,6]
let p={...base},step=4,selected='',screen=false,spin=false,auto=false,action=-1
let gesture,frame,engine,now=0,last=0,raf=0,px=1,acting,puzzle
let work=null,game=false,duel=null,playing=false,speed=1,opponent,ready=false
let sequence=false,pausedAction,slide
const busy=()=>game||duel!=null||work!=null
const isPlaying=()=>auto||action>=0||playing
// The rig uses 2..4 for the physical assembly, the timeline uses 3..4.
const assembling=()=>work==null&&step<4&&(step>2||sequence)
const currentStage=()=>assembling()?3:Math.floor(step)
function ui(){
  const index=currentStage(),type=pieces.find(([key])=>key===selected)?.[1]
  const fighting=duel!=null
  const entry=fighting?[sceneTitle(duel),'左侧取自名录戏偶插图，右侧取自西吉皮影照片。动作与器乐伴奏为新编。']:
    game?['亲手拼装','拖动下方皮片到红圈，或先选皮片再点轮廓。拼好 15 片后，装上操签。']:
    type?partsInfo[type]:stages[index]
  $('#count').textContent=fighting?'双人对打':type?'部件':'0'+(index+1)+' / 05'
  $('h2').textContent=entry[0]
  $('#desc').textContent=screen&&!fighting&&!type?'灯光将皮片投到亮子上。拖动手腕操偶，调节灯距，比较影子的大小与清晰度。':entry[1]
  nav.forEach((n,i)=>i===index?n.setAttribute('aria-current','step'):n.removeAttribute('aria-current'))
  $('#prev').disabled=step<=0;$('#next').disabled=step>=4
  const pause=isPlaying()
  const title=pause?'暂停':game?'观看自动缀合':fighting?'继续对打':step>=4&&!pausedAction?'播放制作全过程':'继续播放'
  $('#play').setAttribute('aria-label',title);$('#play').title=title
  $('#play path').setAttribute('d',pause?'M5 4h5v16H5zM14 4h5v16h-5z':'M6 3L21 12 6 21Z')
  buttons.forEach((b,i)=>pressed(b,action===i))
  $('.actions').hidden=step<4||fighting
  $('#show').hidden=step<4||fighting
  $('#duelbar').hidden=!fighting
  $('#assembly-bar').hidden=$('#tray').hidden=!game
  $('#workbar').hidden=work==null
  $('#playfight').textContent=playing?'暂停':duel>=duration?'重演':'继续'
  $('#music').textContent=music.muted?'伴奏关':'伴奏开'
  pressed($('#music'),!music.muted)
  const apart=step===2&&work==null&&!sequence
  pressed($('#join'),game);pressed($('#apart'),apart);$('#apart span').textContent=apart?'拼装':'拆解'
  document.body.classList.toggle('project',screen)
  document.body.classList.toggle('busy',busy())
  document.body.classList.toggle('performing',fighting)
  document.body.classList.toggle('assembling',game)
  pressed($('#screen'),screen);pressed($('#solid'),!screen);pressed($('#spin'),spin)
  $('.light').hidden=!screen||fighting
  $('.hint span').textContent=screen?'拖动手腕操偶 · 调节灯距':step<4?'点选皮片 · 拖动空白旋转':view.zoom>1.1?'滚轮缩放 · 按住 Shift 拖动平移':'拖动手签操偶 · 拖动空白旋转'
  canvas.setAttribute('aria-label',game?'点轮廓或按回车安装已选皮片':fighting?'双人幕影，空格暂停或继续':work!=null?'逐片示范，空格暂停或继续':'拖动双手操偶，拖动空白处转动视角，方向键旋转，加减键缩放')
  updateSeek()
  seek.setAttribute('aria-valuetext',stages[index][0])
}
function updateSeek(){
  const pos=work!=null?step+work:game?3:assembling()?3+(step-2)/2:step
  seek.value=pos
  seek.style.setProperty('--done',pos*25+'%')
}
function redraw(){
  if(!raf&&engine&&!document.hidden)raf=requestAnimationFrame(tick)
}
function resize(){
  px=Math.min(Math.max(devicePixelRatio,1.6),2,2200/Math.max(1,canvas.clientWidth))
  canvas.width=Math.max(1,Math.round(canvas.clientWidth*px));canvas.height=Math.max(1,Math.round(canvas.clientHeight*px))
  redraw()
}
function draw(){
  if(game){frame=null;puzzle.draw();return}
  const pad=duel!=null||work!=null||innerWidth<=610&&step>=3?Math.round(px*50):0
  frame=engine.draw({...view,p,step,screen,work,duel,light:Number($('#lamp').value),selected,marks:!selected&&!isPlaying()&&!gesture,pad,panY:view.panY-pad/canvas.height})
  if(work!=null){
    const {index,key}=frame.progress
    $('#stroke').value=work*1000
    $('#working').textContent=(index+1)+'/15 · '+partsInfo[key][0].split('与')[0]
  }
  if(duel!=null){
    $('#film').value=duel;$('#clock').textContent=Math.floor(duel)+'s'
    const title=sceneTitle(duel)
    if($('h2').textContent!==title)$('h2').textContent=title
  }
  if(auto||slide)updateSeek()
}
function centre(){
  Object.assign(view,{zoom:1,pitch:0,yaw:0,panX:0,panY:0});spin=false
}
function pause(){
  if(action>=0)pausedAction={action,acting}
  auto=playing=false;action=-1;acting=null;music.pause()
}
function halt(){
  pause();pausedAction=slide=undefined;selected='';sequence=game=false;duel=work=null
  gesture=null;pointers.clear()
}
function go(i){
  halt();centre();screen=false;step=clamp(i,0,4);p={...base}
  if(step<3){
    work=0;auto=!reduced
  }else if(step===3){
    game=true
  }
  ui()
  if(game)puzzle.reset()
  redraw()
}
function start(i){
  const same=action===i
  halt()
  if(!same){
    action=i;acting={at:now,from:p}
    step=4
  }
  ui();redraw()
}
function advance(delta){
  let elapsed=delta*speed
  while(work!=null){
    const left=(1-work)*seconds[step]
    if(elapsed<left){work+=elapsed/seconds[step];return}
    work=1
    if(!sequence){auto=false;ui();return}
    elapsed-=left
    if(step<2){step++;work=0}
    else work=null
    ui()
  }
  step=Math.min(4,step+elapsed*2/seconds[3])
  if(step===4)start(0)
}
function tick(ms){
  raf=0
  const elapsed=last?(ms-last)/1000:0
  const delta=Math.min(.12,elapsed)
  last=ms;now+=delta
  if(spin)view.yaw+=delta*.66
  if(playing&&ready){
    duel=Math.min(duration,!music.paused&&!music.ended?music.currentTime:duel+delta)
    if(duel>=duration||music.ended){duel=duration;pause();ui()}
  }
  if(auto)advance(elapsed)
  else if(slide){
    const f=reduced?1:clamp((now-slide.at)/slide.time)
    step=mix(slide.from,slide.to,ease(f))
    if(f===1){slide=null;ui()}
  }else if(acting){
    const t=now-acting.at
    p=interpolate(acting.from,perform(action,t/[2.2,1.8,3.2][action]),ease(t/.44))
  }
  draw()
  if(isPlaying()||slide||spin)redraw()
  else last=0
}
nav.forEach((button,i)=>button.onclick=()=>go(i))
buttons.forEach((button,i)=>button.onclick=()=>start(i))
$('#play').onclick=()=>{
  if(duel!=null)return toggleDuel()
  if(isPlaying())pause()
  else if(pausedAction){
    ;({action,acting}=pausedAction);pausedAction=null
  }else if(work!=null&&work<1||sequence&&assembling())auto=true
  else{
    const from=game||step===2&&work==null?3:step>=4?0:work===1?step+1:step
    halt();screen=false;centre();p={...base}
    step=from===3?2:from
    if(from<3&&Number.isInteger(from))work=0
    sequence=auto=true
  }
  ui();redraw()
}
$('#again').onclick=()=>{work=0;auto=true;ui();redraw()}
$('#speed').onclick=()=>{speed=speed===1?1.5:speed===1.5?2:speed===2?.5:1;$('#speed').textContent=speed+'×'}
$('#stroke').oninput=()=>{pause();work=Number($('#stroke').value)/1000;ui();redraw()}
$('#prev').onclick=()=>go(currentStage()-1)
$('#next').onclick=()=>go(currentStage()+1)
$('#join').onclick=()=>{if(!game)go(3)}
$('#apart').onclick=()=>{
  if(step===2&&work==null)return go(3)
  halt();screen=false;centre();p={...base}
  slide={from:Math.max(2,step),to:2,at:now,time:1.12};step=slide.from;ui();redraw()
}
seek.oninput=()=>{
  halt();screen=false;centre();p={...base}
  step=Number(seek.value)
  if(step<3){
    const phase=step
    step=Math.floor(phase);work=phase-step
  }else if(step===3)return go(3)
  else step=2+(step-3)*2
  ui()
  redraw()
}
seek.onkeydown=e=>{
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
    e.preventDefault();go(Math.round(seek.valueAsNumber)+(['ArrowLeft','ArrowDown'].includes(e.key)?-1:1))
  }
}
$('#screen').onclick=()=>{
  if(step!==4||duel!=null)go(4)
  screen=true;centre();selected='';ui();redraw()
}
$('#solid').onclick=()=>{if(busy()||step<4)go(4);screen=false;ui();redraw()}
$('#lamp').oninput=redraw
$('#spin').onclick=()=>{spin=!spin;ui();redraw()}
$('#reset').onclick=()=>{
  if(work==null){pause();pausedAction=null;p={...base};selected=''}
  centre();$('#lamp').value=750;ui();redraw()
}
const modelBytes=async (inline,name)=>{
  if(inline)return Uint8Array.from(atob(inline),c=>c.charCodeAt(0)).buffer
  const response=await fetch('./'+name+'-puppet.glb')
  if(!response.ok)throw Error('模型载入失败')
  return response.arrayBuffer()
}
function sound(){
  if(!playing||music.muted){music.pause();return}
  music.currentTime=duel
  music.play().catch(e=>{
    if(e.name==='AbortError'||!playing)return
    music.muted=true;ui()
  })
}
function toggleDuel(){
  if(playing)pause()
  else{
    if(duel>=duration)duel=0
    playing=true;sound()
  }
  ui();redraw()
}
$('#show').onclick=async()=>{
  if(!engine)return
  halt();centre()
  msg.hidden=false;msg.textContent='正在布置亮子…'
  try{
    opponent??=modelBytes(RIVAL_DATA,'xiji').then(buf=>engine.loadOpponent(buf))
    await opponent
    ready=true;step=4;screen=true;duel=0;toggleDuel()
  }catch(e){
    opponent=null
    $('#desc').textContent='第二件影偶未载入，请再点一次“双人对打”。'
    console.warn(e)
  }finally{msg.hidden=true}
}
$('#playfight').onclick=toggleDuel
$('#music').onclick=()=>{music.muted=!music.muted;sound();ui()}
$('#film').oninput=()=>{duel=Number($('#film').value);music.currentTime=duel;redraw()}
$('#leave').onclick=()=>go(4)
$('#sources').onclick=()=>{
  pause();spin=false;ui()
  document.querySelectorAll('#reference img').forEach((img,i)=>img.src=PHOTO_URLS[i])
  $('#reference').showModal()
}
$('#close').onclick=()=>$('#reference').close()
$('#reference').onclick=e=>{if(e.target===$('#reference'))$('#reference').close()}
function zoom(factor,x=.5,y=.5){
  const z=clamp(view.zoom*factor,.65,3.5)
  for(const [coord,f] of [['panX',x],['panY',y]])view[coord]=clamp(f-.5-(f-.5-view[coord])*z/view.zoom,-1,1)
  view.zoom=z
  if(z<=1)view.panX=view.panY=0
  ui();redraw()
}
$('#plus').onclick=()=>zoom(1.22)
$('#minus').onclick=()=>zoom(1/1.22)
canvas.onwheel=e=>{
  if(game||duel!=null)return
  e.preventDefault()
  zoom(Math.exp(-clamp(e.deltaY,-150,150)*.0018),e.offsetX/canvas.clientWidth,e.offsetY/canvas.clientHeight)
}
canvas.onkeydown=e=>{
  const key=e.key
  if(game&&key==='Enter'){e.preventDefault();puzzle.place();return}
  if((game||duel!=null)&&key!==' ')return
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-',' ','Home'].includes(key))return
  e.preventDefault()
  if(key===' ')$('#play').click()
  else if(key==='Home')$('#reset').click()
  else if(['-','+','='].includes(key))zoom(key==='-'?.8:1.25)
  else if(!screen&&work==null){
    if(key==='ArrowLeft'||key==='ArrowRight')view.yaw+=key==='ArrowLeft'?-.18:.18
    else view.pitch=clamp(view.pitch+(key==='ArrowUp'?-.12:.12),-1.2,1.2)
  }
  redraw()
}
const pointers=new Map()
const coord=e=>{
  const r=canvas.getBoundingClientRect()
  return {x:(e.clientX-r.x)*canvas.width/r.width,y:(e.clientY-r.y)*canvas.height/r.height}
}
const distance=()=>{const [a,b]=pointers.values();return Math.hypot(b.x-a.x,b.y-a.y)}
const hit=(x,y)=>engine.pick(x,y,frame,px*(innerWidth<=610?17:13))
canvas.onpointerdown=e=>{
  if(game){puzzle.tap(e);return}
  if(!frame||duel!=null)return
  const {x,y}=coord(e)
  pointers.set(e.pointerId,{x,y})
  canvas.setPointerCapture(e.pointerId)
  if(pointers.size>1){
    gesture={pinch:Math.max(1,distance())}
    return
  }
  const id=work!=null?null:hit(x,y)
  const move=work!=null||e.shiftKey||e.button===2||(!id&&(view.zoom>1.1||screen))
  const type=pieces.find(o=>o[0]===id)?.[1]
  if(id&&!move)halt()
  spin=false;selected=''
  const z=id?frame.q[id].z:0
  gesture={x,y,id,type,move,z,origin:engine.local(frame.v,x,y,z),p:{...p},view:{...view},frame}
  ui();redraw()
}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointermove=e=>{
  if(!frame)return
  const {x,y}=coord(e)
  if(pointers.has(e.pointerId))pointers.set(e.pointerId,{x,y})
  const g=gesture
  if(!g){
    if(work==null&&e.pointerType==='mouse')canvas.style.cursor=hit(x,y)?'pointer':'grab'
    return
  }
  if(g.pinch){
    if(pointers.size<2)return
    const d=Math.max(1,distance());zoom(d/g.pinch);g.pinch=d;return
  }
  const dx=x-g.x,dy=y-g.y
  if(!g.drag&&Math.hypot(dx,dy)<3*px)return
  g.drag=true
  if(g.move){
    view.panX=clamp(g.view.panX+dx/canvas.width,-1,1)
    view.panY=clamp(g.view.panY+dy/canvas.height,-1,1)
  }else if(!g.id||step<3.999||Math.abs(Math.cos(view.yaw))<.2){
    view.yaw=g.view.yaw+dx*.009/px
    view.pitch=clamp(g.view.pitch-dy*.006/px,-1.22,1.22)
  }else{
    const local=engine.local(g.frame.v,x,y,g.z)
    const u=local.x-g.origin.x,v=local.y-g.origin.y
    const id=g.id,side=id.startsWith('near')?'near':'far'
    if(g.type==='head')p.head=clamp(g.p.head+.32*u+.15*v,-27,27)
    else if(id==='body'||id==='skirt'){
      p.x=clamp(g.p.x+u,-190,190);p.y=clamp(g.p.y+v,-80,90)
      p.body=clamp(g.p.body-u*.05,-22,22)
    }else{
      const arm=['upper','lower','hand','weapon'].includes(g.type)
      const start=g.frame.q[side+(arm?'Arm':'Leg')],end=g.frame.q[side+(arm?'Hand':'Foot')]
      bend(p,side,arm,end.x+u-start.x,end.y+v-start.y)
    }
  }
  redraw()
}
function release(e){
  pointers.delete(e.pointerId)
  if(!pointers.size){
    if(gesture&&!gesture.pinch&&!gesture.drag&&gesture.id&&e.type!=='pointercancel')selected=gesture.id
    gesture=null;ui();redraw()
  }
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=release
document.addEventListener('visibilitychange',()=>{
  last=0
  if(document.hidden&&playing){pause();ui()}
  redraw()
})
new ResizeObserver(resize).observe(canvas)
async function boot(){
  const buf=await modelBytes(PUPPET_DATA,'yanchi')
  engine=await studio(canvas,buf,redraw)
  puzzle=assembly(canvas,engine.maps,redraw,()=>{
    go(4);step=3;slide={from:3,to:4,at:now,time:.8}
  })
  resize();ui();draw();msg.hidden=true
}
boot().catch(e=>{
  console.error(e)
  msg.textContent='影偶载入失败，点击重新载入'
  msg.onclick=()=>location.reload()
})
