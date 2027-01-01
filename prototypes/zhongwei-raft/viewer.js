import {setup,views} from './studio.js'
import plates from 'previews'
import {marks,pose,timeAt,launchStart,duration,stages} from './motion.js'
const $=s=>document.querySelector(s)
const $$=s=>Array.from(document.querySelectorAll(s))
const stage=$('#stage'), msg=$('#message'), label=$('#label')
const steps=$$('nav button'), angles=$$('.views button')
const embedded=window.parent!==window
if(embedded){
  document.documentElement.classList.add('embedded')
  $('.wide').textContent='· 按住 Shift 滚轮缩放'
}
const small=matchMedia('(max-width:670px)')
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const clamp=(x,l,h)=>Math.min(h,Math.max(l,x))
const content=[
  ['皮囊充气','整张羊皮经处理后保留筒形。扎紧各处开口，吹胀封好，就成了一只提供浮力的“浑脱”。'],
  ['排布皮囊','将十四只浑脱排成三排，前后各五只，中间四只。两端的皮囊颈部朝向筏心。'],
  ['搭设木架','把横板排在纵梁上，交叉处用柳条绑结。木架托住乘坐的人，把重量分散到下方的皮囊上。'],
  ['绑扎成筏','用麻绳把皮囊系在木架下。皮囊提供浮力，木架把它们连成一体。筏工用短桨控制方向。'],
  ['分层看构造','从下往上看，皮囊托住纵梁和横板，麻绳将上下两部分系牢。短桨和盘绳放在筏面上。'],
  [stages[4],'十四只充气的羊皮囊托起木架。筏子顺着黄河水漂行，遇到波浪时，筏头和筏尾会先后起伏。']
]
const info={
  skin:['浑脱 · 羊皮囊','整皮制成的密闭气囊。这里按前五、中四、后五的样式排列。'],
  wood:['木架','纵梁与横板交叠，组成供人乘坐的筏面。'],
  willow:['交叉绑结','横板在纵梁上方，交叉处用柳条绑结固定。'],
  tie:['系筏绳','麻绳从横板绕下，把木架和皮囊系在一起。'],
  rope:['盘绳','收拢在筏面上的备用绳。'],
  oar:['短桨','桨叶宽而薄，筏工用它控制行进方向。']
}
const canvas=document.createElement('canvas')
canvas.tabIndex=0
canvas.setAttribute('aria-label','三维羊皮筏子，方向键旋转，加减键缩放，Home 复位')
const state={theta:views[0][0],elev:views[0][1],zoom:1,step:4,time:0,e:0,offset:0,panX:0,panY:0}
const play=$('#play'),launch=$('#launch'),replay=$('#replay')
let studio=null,still=null,film=null,turn=false,playing=false,active=4,view=0,exploded=false
let cameraMove=null,travel=null,cursor=marks[4],frame=0,last=0,H=3,tipTimer
let paused=false
let offscreen=false
const ease=t=>t*t*(3-2*t)
const filming=()=>film&&!film.hidden
function sync(){
  const wet=active===5
  for(const [i,b] of steps.entries()){
    if(i+1===active&&!exploded)b.setAttribute('aria-current','step')
    else b.removeAttribute('aria-current')
    b.classList.toggle('done',i+1<active||exploded)
  }
  angles.forEach((b,i)=>b.setAttribute('aria-pressed',String(view===i)))
  $('#explode').setAttribute('aria-pressed',String(exploded))
  $('#explode span').textContent=exploded?'合拢整筏':'拆解查看'
  $('#turn').setAttribute('aria-pressed',String(turn))
  const idx=exploded?4:wet?5:active-1
  $('#title').textContent=content[idx][0]
  $('#desc').textContent=content[idx][1]
  $('#num').textContent=exploded?'01 – 04':wet?'黄河渡运':'0'+active+' / 04'
  stage.classList.toggle('wet',wet)
  stage.classList.toggle('filming',!!filming())
  launch.setAttribute('aria-pressed',String(wet))
  launch.querySelector('span').textContent=wet?'返回整筏':'入河演示'
  replay.hidden=!wet
  play.title=playing?'暂停演示':filming()&&film.ended?'重播全程':paused||state.step<4?'继续演示':'播放装配与入河演示'
  play.dataset.label=playing?'暂停演示':play.title.startsWith('播放')?'播放全程':play.title
  play.setAttribute('aria-label',play.title)
  play.querySelector('path').setAttribute('d',playing?'M6 4h4v16H6zM15 4h4v16h-4z':'M6 3L21 12 6 21Z')
  if(still){
    still.hidden=!!filming()
    const key=wet?'river':exploded?'apart':active===4?['hero','top','bottom','side'][view]:['skin','pack','deck'][active-1]
    still.src=plates[key]
    still.alt=content[idx][0]
    still.style.transform='scale('+state.zoom+')'
  }
}
function request(){
  if(!frame&&studio&&!document.hidden&&!offscreen)frame=requestAnimationFrame(render)
}
function updateVisibility(){
  last=0
  if(document.hidden||offscreen){
    cancelAnimationFrame(frame)
    frame=0
    if(filming())film.pause()
  }else{
    if(filming()&&playing)showFilm()
    request()
  }
}
document.addEventListener('visibilitychange',updateVisibility)
if(embedded&&'IntersectionObserver' in window){
  // IntersectionObserver in an iframe also accounts for the outer page's scroll.
  new IntersectionObserver(([entry])=>{
    offscreen=!entry.isIntersecting
    updateVisibility()
  }).observe(stage)
}
function advance(dt){
  if(travel){
    const a=travel
    a.elapsed+=dt
    const t=Math.min(1,a.elapsed/a.duration)
    state.step=a.from+(a.to-a.from)*ease(t)
    if(t===1){
      state.step=a.to
      travel=null
      playing=a.continue
      if(a.inflate){moveTo(1,1.65);return}
      sync()
    }
    cursor=t===1&&a.startAt!==undefined?a.startAt:timeAt(state.step)
  }else{
    cursor=Math.min(duration,cursor+dt)
    state.step=pose(cursor)
    const n=Math.max(1,Math.ceil(state.step))
    if(active!==n){
      active=n
      hideTip()
      if(n===5&&view!==0){view=0;aim(angle(0),920)}
      sync()
    }
  }
  state.time=state.step>4?state.time+dt:0
}
function render(now){
  frame=0
  const dt=last?clamp((now-last)/1000,0,.15):0
  last=now
  if(playing)advance(dt)
  if(cameraMove){
    const a=cameraMove
    const t=clamp((now-a.t)/a.duration,0,1)
    for(const k in a.to)state[k]=a.from[k]+(a.to[k]-a.from[k])*ease(t)
    if(t===1){Object.assign(state,a.to);cameraMove=null}
  }
  if(turn)state.theta+=dt*.31
  H=studio.draw(state)
  if(cameraMove||turn||playing)request()
  else last=0
}
function hideTip(){label.hidden=true;clearTimeout(tipTimer)}
function aim(target,ms=510){
  hideTip()
  if(!studio||reduce.matches||ms===0){Object.assign(state,target);cameraMove=null;request();return}
  cameraMove={from:{...state},to:{...cameraMove?.to,...target},t:performance.now(),duration:ms}
  request()
}
function angle(i){
  const [t,elev]=views[i]
  const theta=t+Math.round((state.theta-t)/(Math.PI*2))*Math.PI*2
  return {theta,elev,zoom:1,panX:0,panY:0}
}
function pause(){
  paused=playing
  playing=false
  film?.pause()
}
function leaveFilm(){
  if(film){film.pause();film.hidden=true}
}
function moveTo(to,seconds,run=false){
  paused=false
  travel=null
  // Explicit assembly requests use the same part animation as playback.
  // The reduced motion preference skips the extra camera movements in aim().
  if(!studio||Math.abs(to-state.step)<.001){
    state.step=to
    cursor=timeAt(to)
    state.time=0
    playing=run&&!!studio
  }else{
    travel={from:state.step,to,elapsed:0,duration:seconds,continue:run}
    playing=true
  }
  request()
  sync()
}
function prepare(n){
  leaveFilm()
  playing=paused=false
  turn=false;active=n;view=0;exploded=false
  aim({...angle(0),e:0},680)
}
function selectStep(n,launchAfter=false){
  const from=state.step
  prepare(n)
  if(still&&launchAfter&&film){showFilm(marks[3]);return}
  if(n===1&&studio){
    // Rewind to the first bag, then show it filling without a hard cut.
    moveTo(0,Math.min(1.9,.45+.31*from))
    if(travel)travel.inflate=true
    else moveTo(1,1.65)
    return
  }
  const diff=Math.abs(n-from)
  moveTo(n,from>4&&n===4?1.25:diff<=1?(n===4?2.45:1.95):1.25+diff*.33,launchAfter)
}
function begin(at=0,initial=false){
  prepare(at===0?1:4)
  if(still){showFilm(at);return}
  const target=at===0?0:4
  if(initial||reduce.matches&&at===0)state.step=target
  moveTo(target,Math.min(2.1,.4+.36*Math.abs(target-state.step)),true)
  if(!travel)cursor=at
  else travel.startAt=at
}
function showFilm(at){
  if(!film){active=at>=marks[4]?5:4;sync();return}
  if(at!==undefined)film.currentTime=at
  film.hidden=false
  paused=false
  playing=true
  sync()
  film.play().catch(()=>{if(filming()&&film.paused){playing=false;sync()}})
}
function togglePlay(){
  if(playing){pause();turn=false;sync();return}
  if(filming()&&!film.ended){showFilm();return}
  if(still||(!paused&&active===4)){begin();return}
  paused=false
  turn=false
  playing=true
  sync();request()
}
const zoomBy=f=>{
  const z=clamp((cameraMove?.to.zoom??state.zoom)*f,...zoomLimits())
  aim({zoom:z},180)
  if(still)sync()
}
const zoomLimits=()=>active===5?[.8,1.63]:[.62,3.8]
steps.forEach((b,i)=>b.onclick=()=>selectStep(i+1,i===3&&active!==5))
angles.forEach((b,i)=>b.onclick=()=>{
  turn=false;view=i
  if(still||active===5&&i===2){
    leaveFilm()
    exploded=false
    const n=still&&active<4?active:4
    active=n
    moveTo(n,1.1)
  }
  aim({...angle(i),e:exploded?1:0},active===4&&state.step>4?1350:560)
  sync()
})
$('#explode').onclick=()=>{
  const open=!exploded
  prepare(4)
  exploded=open
  aim({...angle(0),e:+open,elev:open?.39:views[0][1]},900)
  moveTo(4,1.1)
}
play.onclick=togglePlay
launch.onclick=()=>active===5?selectStep(4):begin(launchStart)
replay.onclick=()=>begin()
$('#turn').onclick=()=>{
  if(!studio)return
  turn=!turn
  if(turn){cancelCamera();view=-1;hideTip()}
  sync();request()
}
$('#reset').onclick=()=>selectStep(4)
$('#plus').onclick=()=>zoomBy(1.22)
$('#minus').onclick=()=>zoomBy(1/1.22)
function cancelCamera(){
  if(cameraMove&&'e' in cameraMove.to)state.e=cameraMove.to.e
  cameraMove=null
}
function resize(){
  const w=stage.clientWidth,h=stage.clientHeight
  if(!w||!h)return
  state.offset=embedded?Math.min(10,h*.025):small.matches?Math.min(37,h*.065):h>450?12:4
  if(studio)studio.resize(w,h,Math.min(2,window.devicePixelRatio,2100/Math.max(w,h)))
  hideTip();request()
}
function choose(x,y){
  const w=stage.clientWidth,h=stage.clientHeight
  const key=studio.pick(2*x/w-1,1-2*y/h)
  if(!key){hideTip();return}
  label.replaceChildren()
  const b=document.createElement('b')
  b.textContent=info[key][0]
  label.append(b,info[key][1]);label.hidden=false
  label.style.left=clamp(x+14,8,w-label.offsetWidth-8)+'px'
  label.style.top=clamp(y-label.offsetHeight-14,8,h-label.offsetHeight-12)+'px'
  tipTimer=setTimeout(hideTip,4800)
}
const pointers=new Map()
let origin=null
const dist=()=>{const [a,b]=[...pointers.values()];return Math.hypot(a.x-b.x,a.y-b.y)}
canvas.onpointerdown=e=>{
  cancelCamera();turn=false;sync();hideTip()
  canvas.setPointerCapture(e.pointerId)
  const p={x:e.clientX,y:e.clientY}
  pointers.set(e.pointerId,p)
  origin=pointers.size===1?p:null
}
canvas.onpointermove=e=>{
  const old=pointers.get(e.pointerId)
  if(!old)return
  const d=pointers.size===2?dist():0
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  if(d>0)state.zoom=clamp(state.zoom*dist()/d,...zoomLimits())
  else if(pointers.size===1){
    const dx=e.clientX-old.x,dy=e.clientY-old.y
    if(origin&&Math.hypot(e.clientX-origin.x,e.clientY-origin.y)<4)return
    origin=null
    if(e.buttons===2||e.shiftKey){
      const s=H/canvas.clientHeight
      state.panX=clamp(state.panX+dx*s,-1.6,1.6)
      state.panY=clamp(state.panY-dy*s,-1.6,1.6)
    }else{
      state.theta-=dx*.008
      state.elev=clamp(state.elev+dy*.008,active===5?.17:-1.569,1.569)
      if(view!==-1){view=-1;sync()}
    }
  }
  request()
}
canvas.onpointerup=e=>{
  pointers.delete(e.pointerId)
  if(origin&&e.button===0){
    const r=canvas.getBoundingClientRect()
    choose(e.clientX-r.left,e.clientY-r.top)
  }
  origin=null
}
canvas.onpointercancel=e=>{pointers.delete(e.pointerId);origin=null}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.addEventListener('wheel',e=>{
  if(embedded&&!e.shiftKey&&!window.frameElement?.closest('.is-expanded'))return
  e.preventDefault()
  const r=canvas.getBoundingClientRect()
  cancelCamera()
  const nz=clamp(state.zoom*Math.exp(-clamp(e.deltaY||e.deltaX,-260,260)*.0016),...zoomLimits())
  const factor=H/r.height*(1-state.zoom/nz)
  state.panX=clamp(state.panX-(e.clientX-r.left-r.width/2)*factor,-1.6,1.6)
  state.panY=clamp(state.panY+(e.clientY-r.top-r.height/2-state.offset)*factor,-1.6,1.6)
  state.zoom=nz
  if(nz<=1)state.panX=state.panY=0
  hideTip();request()
},{passive:false})
canvas.onkeydown=e=>{
  if(e.code==='Space'){e.preventDefault();togglePlay();return}
  const keys={ArrowLeft:()=>state.theta+=.15,ArrowRight:()=>state.theta-=.15,
    ArrowDown:()=>state.elev=clamp(state.elev-.12,active===5?.17:-1.569,1.569),
    ArrowUp:()=>state.elev=clamp(state.elev+.12,-1.569,1.569),
    '+':()=>zoomBy(1.18),'=':()=>zoomBy(1.18),'-':()=>zoomBy(.85),Home:()=>selectStep(4),Escape:hideTip}
  if(keys[e.key]){
    e.preventDefault();cancelCamera();turn=false;view=-1;keys[e.key]();sync();request()
  }
}
async function start(){
  sync()
  try{
    if(!canvas.getContext('webgl2',{antialias:true,alpha:true,powerPreference:'high-performance'})) throw Error('WebGL2 unavailable')
    studio=await setup(canvas)
    stage.prepend(canvas)
    resize()
    studio.draw(state)
    new ResizeObserver(resize).observe(stage)
    canvas.addEventListener('webglcontextrestored',()=>location.reload())
  }catch(e){
    console.warn(e.message)
    studio=null;canvas.remove()
    if(!plates.hero){msg.textContent='当前设备无法载入三维模型';return}
    still=document.createElement('img')
    still.id='still'
    stage.prepend(still)
    $('#turn').hidden=true
    $('.hint').textContent='图像预览 · 可切换视角和步骤'
    if(plates.film){
      film=document.createElement('video')
      film.id='film'
      film.hidden=true
      film.muted=true
      film.playsInline=true
      film.preload='metadata'
      film.src=plates.film
      stage.prepend(film)
      film.onclick=togglePlay
      film.ontimeupdate=()=>{
        if(!filming())return
        const n=Math.max(1,Math.ceil(pose(film.currentTime)))
        if(n!==active){active=n;sync()}
      }
      film.onended=()=>{playing=false;sync()}
      film.onerror=()=>{leaveFilm();film.remove();film=null;playing=false;play.hidden=true;sync()}
    }else play.hidden=true
    sync()
  }
  msg.hidden=true
  const mode=new URLSearchParams(location.search)
  if(mode.has('river'))begin(launchStart)
  else if(mode.has('play'))begin(0,true)
}
start()
