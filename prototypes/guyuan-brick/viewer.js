import {studio,views} from './studio.js'
import {progress,secondsAt,ends,duration,smooth,mix,tiles} from './panel.js'
import {steps} from './steps.js'
import {processCaption,narratedPose} from './motion.js'
import {landmarks} from './labels.js'
import {assembly,layout,pick,shiftBricks,drawGuide,carving,updateCut,finishCut,animateBrick,home,fallback} from './workshop.js'
import assets from 'assets'

const $=id=>document.getElementById(id)
const canvas=$('model'),field=$('field'),guide=$('guide'),front=new Image()
const controls=document.querySelector('.controls'), tools=document.querySelector('.tools')
const ctx=guide.getContext('2d')
const labels=$('labels').getContext('2d')
const main=document.querySelector('main')
const options=new URLSearchParams(location.search)
const labelKey='guyuan-brick.showLabels'
let showLabels=true,focused=false
try{showLabels=localStorage.getItem(labelKey)!=='off'}catch{}
if(options.has('labels'))showLabels=options.get('labels')!=='off'
$('seek').max=duration
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const buttons=steps.map(([s,,,short],i)=>{
  const button=document.createElement('button')
  button.innerHTML='<span>0'+(i+1)+'</span>'+short
  button.title=i===0?'和泥、制坯、焙烧与选砖':s
  button.onclick=()=>jump(i+1)
  document.querySelector('nav').append(button)
  return button
})
const press=(node,on)=>node.setAttribute('aria-pressed',String(on))
const clicked=(id,fn)=>$(id).addEventListener('click',fn)
const limit=(x,lo,hi)=>Math.max(lo,Math.min(x,hi))
let width,height,model
let hand=null,board=null
const panelTime=ends[6]
let current=panelTime,jumping=null,playing=false,turning=false,view='hero',target=6
let poster=true,guided=false
let yaw=views.hero[0],pitch=views.hero[1],zoom=1,spread=0,focus=-1,explode=false
let motion=null,frame=0,last=0,tipTimer
let previousStep=-1,previousTitle=''
function request(){
  if(!frame)frame=requestAnimationFrame(tick)
}
function hideTip(){
  clearTimeout(tipTimer)
  $('tip').hidden=true
}
function tip(title,text,ms=4200){
  hideTip()
  if(focused||(!showLabels&&!board))return
  $('tip').hidden=false
  $('tip').firstElementChild.textContent=title
  $('tip').lastElementChild.textContent=text
  tipTimer=setTimeout(hideTip,ms)
}
function updateLabels(){
  const button=$('toggleLabels')
  button.setAttribute('aria-expanded',String(showLabels))
  button.querySelector('span').textContent=showLabels?'隐藏标注':'显示标注'
  $('labels').hidden=!showLabels||focused
  if($('labels').hidden){
    hideTip()
    labels.clearRect(0,0,width,height)
  }
  request()
}
function toggleLabels(){
  showLabels=!showLabels
  try{localStorage.setItem(labelKey,showLabels?'on':'off')}catch{}
  updateLabels()
}
function setFocusMode(on){
  if(hand||board)return
  focused=on
  main.classList.toggle('focused',focused)
  updateLabels()
  resize()
  ;(focused?canvas:$('focusMode')).focus({preventScroll:true})
}
function setStage(index,force=false,step=index){
  const [title,note]=processCaption(step)||steps[index-1]
  if(index===previousStep&&previousTitle===title&&!force)return
  previousTitle=title
  previousStep=index
  $('counter').textContent='0'+index+' / 0'+steps.length
  $('name').textContent=title
  $('note').textContent=board?'将周围的砖拖到浅色底稿上，对齐花枝和回纹。轻点一块砖，也能让它自动归位。':note
  $('seek').setAttribute('aria-valuetext',title)
  buttons.forEach((b,i)=>i===index-1?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current'))
  $('prev').disabled=index===1
  $('next').disabled=index===steps.length
  $('surface').hidden=index===1||index>6
  $('blank').hidden=index!==1
  $('site').hidden=index<=6
  $('place').textContent=index>6?'← 回看成品':'看砖雕上墙 →'
  $('turn').hidden=!!model?.flat||index>6
  document.querySelectorAll('[data-shot]').forEach(b=>{
    const pos=Number(b.dataset.shot)
    press(b,(processCaption(pos)||steps[Math.ceil(pos)-1])[0]===title)
  })
  if(!board&&!hand){
    $('hint').textContent=model?.flat?'图像模式 · 选择工序查看':
      (matchMedia('(pointer:coarse)').matches?'拖动旋转 · 双指缩放':'拖动旋转 · 滚轮缩放')+
      (index===6?' · 点选单砖':'')
  }
}
function sync(){
  const manual=!!(hand||board)
  controls.hidden=manual
  $('manual').hidden=!manual
  $('angles').hidden=tools.hidden=manual
  $('carve').hidden=$('join').hidden=manual
  $('exit').hidden=!manual
  document.querySelector('.tour').hidden=manual
  $('hint').classList.toggle('manual-hint',manual)
  $('stage').classList.toggle('carving',!!hand)
  if(manual)$('hint').textContent=board?'沿底稿拖放 · 轻点可自动归位':'在砖面来回划动 · 划过的位置会被凿低'
  canvas.setAttribute('aria-label',board?'拼装九砖，按回车将一块砖归位':hand?'在砖面拖动凿刀，或点击完成本步':'三维缠枝牡丹，拖动旋转，点选砖块，左右方向键切换工序')
  const label=playing?'暂停':poster||current===duration?'播放全过程':'继续播放'
  $('play').setAttribute('aria-label',label)
  $('play').title=label
  $('play').querySelector('path').setAttribute('d',playing?'M6 4h3v16H6ZM15 4h3v16h-3Z':'M7 4L20 12 7 20Z')
  press($('turn'),turning)
  press($('split'),explode)
  $('split').querySelector('span').textContent=explode?'合拢':'拆分'
  document.querySelectorAll('[data-view]').forEach(b=>press(b,b.dataset.view===view))
  $('turn').hidden=!!model?.flat||current>panelTime
  if(manual)score()
  request()
}
function score(){
  const n=board?board.placed.length:0
  const amount=board?n/9:hand.score
  const done=amount>=1
  $('score').textContent=board?'已拼 '+n+' / 9':steps[hand.pass-1][0]+' '+Math.floor(amount*100)+'%'
  document.querySelector('progress').value=amount
  $('undo').disabled=board?n===1:!hand.history.length
  $('advance').textContent=board?(done?'嵌入影壁':'自动拼合'):
    !done?'完成本步':hand.pass===5?'开始拼装':'继续'+steps[hand.pass][0]
  if(board&&done)$('note').textContent='九块砖已拼合。点“嵌入影壁”，看看这幅牡丹装在院子的什么地方。'
  else if(board)setStage(6,true)
}
function resize(){
  width=field.clientWidth
  height=field.clientHeight
  if(!width||!height||!model)return
  const dpr=Math.min(2,devicePixelRatio)
  labels.canvas.width=guide.width=Math.round(width*dpr)
  labels.canvas.height=guide.height=Math.round(height*dpr)
  labels.setTransform(dpr,0,0,dpr,0,0)
  ctx.setTransform(dpr,0,0,dpr,0,0)
  model.resize(width,height,dpr)
  if(board)layout(board,width,height)
  request()
}
function tick(now){
  frame=0
  const dt=last?Math.min(.12,(now-last)/1000):0
  last=now
  if(jumping){
    const t=smooth((now-jumping.start)/jumping.length)
    current=mix(jumping.from,jumping.to,t)
    if(t===1){
      current=jumping.to
      jumping=null
      sync()
    }
  }else if(playing){
    current=Math.min(duration,current+dt)
    if(current===duration){playing=false;sync()}
  }
  if(turning)yaw+=dt*.48
  if(motion){
    const f=smooth((now-motion.start)/motion.length)
    yaw=mix(motion.from[0],motion.to[0],f)
    pitch=mix(motion.from[1],motion.to[1],f)
    zoom=mix(motion.from[2],motion.to[2],f)
    if(f===1)motion=null
  }
  spread=mix(spread,+explode,reduced?1:1-Math.exp(-dt*8.4))
  if(Math.abs(spread-Number(explode))<.001)spread=+explode
  const step=hand?hand.pass:board?6:progress(current)
  if(!jumping)target=Math.max(1,Math.ceil(step))
  setStage(Math.max(1,Math.ceil(step)),false,step)
  if(!hand&&!board){
    $('seek').value=current
    $('seek').style.setProperty('--pos',current/duration*100+'%')
  }
  if(board)shiftBricks(board,now)
  drawGuide(ctx,width,height,board,front)
  if(guided)({yaw,pitch,zoom}=narratedPose(step))
  const marks=model.draw({step,view,yaw,pitch,zoom,spread,focus,hand,board,time:hand?now/1000:current})
  labels.clearRect(0,0,width,height)
  if(step>6&&showLabels&&!focused)landmarks(labels,width,height,marks,step,width<540?12:14)
  if(!reduced&&hand?.xy || playing || turning || jumping || motion || board?.moves.size || spread!==+explode)request()
}
function camera(name,scale=1){
  stopTour()
  view=name
  turning=false
  const [a,b]=views[name]
  const y=a+2*Math.PI*Math.round((yaw-a)/(2*Math.PI))
  motion={start:performance.now(),length:reduced?1:510,from:[yaw,pitch,zoom],to:[y,b,scale]}
  sync()
}
function resetLook(){
  focus=-1
  hideTip()
  camera('hero')
}
function stopTour(){
  playing=guided=false
  jumping=null
}
function jump(index,position){
  if(hand||board)return
  playing=explode=turning=poster=false
  motion=null
  guided=true
  focus=-1
  view='hero'
  hideTip()
  target=limit(index,1,steps.length)
  const to=secondsAt(position??(target===1?.18:target))
  const gap=Math.abs(to-current)
  const distant=gap>9&&!(Math.min(current,to)>=panelTime)
  if(reduced||distant){
    jumping=null
    current=to
    if(!reduced)field.animate([{opacity:.18},{opacity:1}],{duration:350,easing:'ease-out'})
  }else{
    jumping={from:current,to,start:performance.now(),length:Math.min(3500,360+gap*(target>6?252:148))}
  }
  sync()
}
function playFrom(seconds){
  jumping=motion=null
  focus=-1
  hideTip()
  view='hero'
  current=seconds
  playing=guided=true
  turning=explode=poster=false
  spread=0
  last=performance.now()
  sync()
}
function play(){
  if(!playing)return playFrom(poster||current>=duration?0:current)
  stopTour()
  sync()
}
function mode(pass=0){
  hand=pass&&pass!==6?carving(pass,model.center):null
  board=pass===6?assembly():null
  jumping=motion=null
  explode=playing=turning=false
  focus=-1
  spread=0
  zoom=1
  current=panelTime
  poster=true
  guided=false
  view=pass?'front':'hero'
  ;[yaw,pitch]=views[view]
  hideTip()
  setStage(pass||6,true)
  sync()
  resize()
}
function advance(){
  if(board){
    if(board.placed.length===9){
      mode()
      playFrom(panelTime)
      return
    }
    let delay=0
    for(let id of [1,3,5,7,0,2,6,8]){
      if(!board.placed.includes(id)){
        animateBrick(board,id,true,performance.now(),delay)
        delay+=reduced?0:155
      }
    }
  }else if(hand){
    if(hand.score===1)return mode(hand.pass+1)
    hand.history.push(hand.mask.slice())
    finishCut(hand)
  }
  score()
  request()
}
function undo(){
  if(board&&board.placed.length>1)animateBrick(board,board.placed.pop(),false,performance.now())
  if(hand?.history.length){
    hand.mask=hand.history.pop()
    hand.score=hand.mask.reduce((a,b)=>a+b,0)/hand.mask.length
    hand.dirty=true
    hand.xy=null
  }
  score()
  request()
}
function changeZoom(scale){
  if(hand||board)return
  stopTour()
  motion=null
  zoom=limit(scale,.65,3.45)
  sync()
}


const pointers=new Map()
let down=null, distance=0
function twoFingers(){
  const [a,b]=pointers.values()
  return Math.hypot(a.x-b.x,a.y-b.y)
}
function xy(ev,scale){
  const box=canvas.getBoundingClientRect()
  return [(ev.clientX-box.left-width/2)/scale,(height/2-ev.clientY+box.top)/scale]
}
function cut(ev,start=false){
  if(hand.score===1)return
  const pt=xy(ev,Math.min(width/357,height/288))
  if(Math.abs(pt[0])>163||Math.abs(pt[1])>113){
    hand.xy=null
    return
  }
  updateCut(hand,model.center,pt,start||!hand.xy)
  score()
  request()
}
function dragStart(ev){
  if(ev.button!==0||!model)return
  if((hand||board)&&pointers.size)return
  hideTip()
  canvas.setPointerCapture(ev.pointerId)
  pointers.set(ev.pointerId,{x:ev.clientX,y:ev.clientY})
  if(pointers.size>1){
    distance=twoFingers()
    down=null
    return
  }
  down={x:ev.clientX,y:ev.clientY,yaw,pitch,moved:false}
  if(hand)return cut(ev,true)
  if(board){
    const [x,y]=xy(ev,board.scale)
    const id=pick(board,x,y)
    if(id<0)return
    const [bx,by]=board.positions[id]
    board.drag={id,dx:bx-x,dy:by-y}
    request()
    return
  }
  motion=null
  stopTour()
  turning=false
  sync()
}
function dragMove(ev){
  if(!pointers.has(ev.pointerId))return
  pointers.set(ev.pointerId,{x:ev.clientX,y:ev.clientY})
  if(pointers.size===2){
    const d=twoFingers()
    if(distance>0)changeZoom(zoom*d/distance)
    distance=d
    return
  }
  if(!down)return
  const dx=ev.clientX-down.x, dy=ev.clientY-down.y
  if(Math.hypot(dx,dy)>5)down.moved=true
  if(hand)return cut(ev)
  if(board){
    if(!board.drag)return
    const {id,dx,dy}=board.drag
    const [x,y]=xy(ev,board.scale)
    board.positions[id]=[x+dx,y+dy,122]
  }else if(!model.flat&&down.moved){
    const site=current>panelTime,overhead=progress(current)>7.78
    yaw=limit(down.yaw-dx*.009,site&&!overhead?-.52:-Infinity,site&&!overhead?.028:Infinity)
    pitch=limit(down.pitch+dy*.009,site?(overhead?-.05:.17):-1.51,site&&!overhead?.46:1.51)
    view=''
    document.querySelectorAll('[data-view]').forEach(b=>press(b,false))
  }
  request()
}
function dragEnd(ev){
  if(!pointers.has(ev.pointerId))return
  pointers.delete(ev.pointerId)
  if(!down)return
  const cancel=ev.type!=='pointerup'
  if(hand){
    hand.xy=null
  }else if(board?.drag){
    const {id}=board.drag
    const [x,y]=board.positions[id],[tx,ty]=home(id)
    const fits=!cancel&&(!down.moved||Math.hypot((x-tx)/137,(y-ty)/100)<1)
    animateBrick(board,id,fits,performance.now())
    board.drag=null
    if(!fits&&!cancel)tip('再试一次','对准红框，松手让砖块嵌入。',1800)
    score()
  }else if(!board&&!down.moved&&!cancel&&!model.flat){
    const obj=model.hit(ev.clientX,ev.clientY)?.object
    if(obj){
      const id=obj.userData.id
      if(current===panelTime){
        if(focus===id){resetLook();down=null;return}
        focus=id
        camera('hero',2.06)
        tip(...tiles[id])
      }else{
        const [title,,hint]=processCaption(progress(current))||steps[Math.max(0,previousStep-1)]
        tip(title,hint)
      }
    }else if(focus>=0)resetLook()
  }
  down=null
  request()
}
function bind(){
  clicked('yard',()=>{
    spread=0
    jump(steps.length)
    setFocusMode(true)
  })
  clicked('toggleLabels',toggleLabels)
  clicked('focusMode',()=>setFocusMode(true))
  clicked('leaveFocus',()=>setFocusMode(false))
  document.querySelectorAll('[data-shot]').forEach(b=>b.onclick=()=>{
    const pos=Number(b.dataset.shot)
    jump(Math.ceil(pos),pos)
  })
  clicked('make',()=>playFrom(0))
  clicked('place',()=>current>panelTime?mode():playFrom(panelTime))
  document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{
    hideTip()
    focus=-1
    camera(b.dataset.view)
  })
  clicked('plus',()=>changeZoom(zoom*1.21))
  clicked('minus',()=>changeZoom(zoom/1.21))
  clicked('home',resetLook)
  clicked('turn',()=>{
    stopTour()
    turning=!turning
    motion=null
    view=''
    sync()
  })
  clicked('split',()=>{
    explode=!explode
    stopTour()
    current=panelTime
    poster=true
    focus=-1
    hideTip()
    if(explode&&view==='side')camera('hero')
    else zoom=1
    sync()
  })
  clicked('prev',()=>jump(target-1))
  clicked('next',()=>jump(target+1))
  clicked('play',play)
  clicked('carve',()=>mode(3))
  clicked('join',()=>mode(6))
  clicked('exit',()=>mode())
  clicked('undo',undo)
  clicked('again',()=>mode(hand?.pass||6))
  clicked('advance',advance)
  $('seek').oninput=()=>{
    playing=explode=turning=poster=false
    jumping=motion=null
    guided=true
    view='hero'
    focus=-1
    current=Number($('seek').value)
    hideTip()
    sync()
  }
  canvas.addEventListener('pointerdown',dragStart)
  canvas.addEventListener('pointermove',dragMove)
  for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,dragEnd)
  canvas.addEventListener('wheel',e=>{
    if(hand||board)return
    e.preventDefault()
    changeZoom(zoom*Math.exp(-e.deltaY*.00135))
  },{passive:false})
  // Handle Escape here before the enclosing archive's fullscreen listener.
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&focused){
      e.preventDefault()
      e.stopPropagation()
      setFocusMode(false)
    }
  },{capture:true})
  window.addEventListener('keydown',e=>{
    if(!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!hand&&!board){
      if(e.key.toLowerCase()==='f')return setFocusMode(!focused)
      if(e.key.toLowerCase()==='l'&&!focused)return toggleLabels()
    }
    if(e.key==='Escape'){
      if(hand||board)mode()
      else resetLook()
    }
    if(e.target.closest('button,input')||e.altKey||e.ctrlKey||e.metaKey)return
    if(board&&e.key==='Enter'){
      const id=board.positions.findIndex((p,i)=>!board.placed.includes(i))
      if(id<0)return advance()
      animateBrick(board,id,true,performance.now())
      score()
      request()
      return
    }
    if(hand||board)return
    if(e.key==='ArrowLeft')jump(target-1)
    if(e.key==='ArrowRight')jump(target+1)
    if(e.key===' '){e.preventDefault();play()}
  })
}
async function start(){
  front.src=assets.front
  await front.decode()
  if(canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'})){
    model=await studio(canvas)
    canvas.addEventListener('webglcontextlost',e=>{
      e.preventDefault()
      $('notice').hidden=false
      $('notice').textContent='三维画面恢复中…'
    })
    canvas.addEventListener('webglcontextrestored',()=>location.reload())
  }else model=await fallback(canvas,front)
  $('notice').hidden=true
  if(options.get('view')==='yard'){
    current=duration
    target=steps.length
    poster=false
  }
  bind()
  resize()
  if(options.get('focus')==='1')setFocusMode(true)
  else updateLabels()
  new ResizeObserver(resize).observe(field)
  sync()
}
start().catch(e=>{
  console.error(e)
  $('notice').textContent='载入未完成，请刷新页面。'
})
