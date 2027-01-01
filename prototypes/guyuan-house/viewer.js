import { MathUtils } from 'three'
import { steps, views, stageDuration } from './motion.js'
import { studio } from './studio.js'

const { lerp, clamp, smoothstep }=MathUtils
const { maps, plates }=HOUSE_ASSETS
const $=selector=>document.querySelector(selector)
const viewport=$('#viewport'), point=$('#point'), tooltip=$('#tooltip')
const canvas=document.createElement('canvas')
canvas.tabIndex=0
canvas.setAttribute('aria-label','拖动旋转，双指或加减键缩放，方向键旋转，Home 复位，数字 1 到 7 选择工序')
const still=new Image()
still.id='still'
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let motionEnabled=!reduced.matches
const icons=[
  'M4 26l6-16 11 6 7-11m-24 21 12-4 12 5M10 6v8m11-2v8m7-18v7M4 21v8m24-8v9',
  'M6 28h21M3 23l7-4 9 3 5-5 6 5M20 4l7 5m-3-2L14 19M9 14l9 7-8 3-4-4z',
  'M2 11l15-7 13 6-15 7zM2 11v9l13 7 15-7V10m-15 7v10m-6-19 13 6m-9-8 12 6',
  'M3 5h26v22H3zM3 12h26M3 20h26M12 5v7m10 0v8m-10 0v7',
  'M3 12L16 4l13 8M4 14h24M7 14v14m18-14v14M16 5v9M5 28h5m12 0h5M7 20l6-6m6 0 6 6',
  'M2 22l9-16h14l5 16H2zm5 0 8-16m-2 16 5-16m1 16 2-16m4 16-1-16M3 25h26',
  'M3 4h25v23H3zM3 12h8m-8 8h6M9 4v8m5 4 8-4 3 6-11 6-3-6zM18 17l-3-6m-2 1 4-2'
]
const nav=steps.map(([label],i)=>{
  const button=document.createElement('button')
  button.innerHTML='<svg aria-hidden="true" viewBox="0 0 32 32"><path d="'+icons[i]+'"/></svg>'+
    '<span><i>0'+(i+1)+'</i>'+label+'</span>'
  button.onclick=()=>choose(i+1,false,true)
  $('nav').append(button)
  return button
})

const viewButtons=[...document.querySelectorAll('[data-view]')]
const weatherButtons=[...document.querySelectorAll('[data-sky]')]
let sky='village',selectedLot=null,visible=true
// World-space anchors for the default inspection views. Remove the labels
// once the visitor rotates the object, as the points can become occluded.
const guides={
  frame:[['檐柱',[-4.56,1.75,2.96],-1,.68],['椽子',[2.755,3.89,1.58],1,.28]],
  cut:[['胡墼',[4.94,2.17,-1.4],1,.28],['碱砖',[4.94,.45,-1.4],1,.71]],
  yard:[['西偏房',[-4.32,3.04,7.27],-1,.46],['东偏房',[4.32,3.04,7.27],1,.62]]
}
function annotate() {
  const overlay=$('#guides')
  overlay.replaceChildren()
  const items=guides[key]
  if(!items||width<490||height<195||transition||playing||dragging)return
  const initial=pose(key)
  if(['theta','elev','zoom','dx','dy'].some(name=>initial[name]!==state[name]))return
  // Keep labels clear of the compass and zoom controls.
  const padding=width>720?Math.max(18,width*.038)+56:18
  const parts=items.map(([name,anchor,side,position])=>{
    const [x,y]=model.project(anchor)
    const w=name.length*13+22
    const edge=side>0?width-padding-w:padding+w
    const cy=height*position
    const left=side>0?edge:edge-w
    if((edge-x)*side<18)return ''
    return '<path d="M'+x+' '+y+' L'+(edge-12*side)+' '+cy+' H'+edge+'"/>'+
      '<circle cx="'+x+'" cy="'+y+'" r="4"/><rect x="'+left+'" y="'+(cy-14)+'" width="'+w+'" height="28" rx="4"/>'+
      '<text text-anchor="middle" x="'+(left+w/2)+'" y="'+(cy+5)+'">'+name+'</text>'
  })
  overlay.innerHTML=parts.join('')
}
const asIndex=key=>typeof key==='number'?key:key==='yard'||key==='village'?8:7
function pose(key){
  const step=asIndex(key)
  const {theta,elev}=views[key]||views.home
  const town=Number(key==='village')
  return {step,lift:Number(key==='frame'||key==='cut'),cut:Number(key==='cut'),town,
    theta,elev:step<4 ? .68:elev,zoom:1,dx:0,dy:0,cx:0,cy:0,cz:0,
    dusk:town*Number(sky==='dusk'),storm:town*Number(sky==='snow')}
}
const initialView=new URLSearchParams(location.search).get('view')
let model=null, key=initialView==='village'?'village':'home', state=pose(key), transition=null, playing=false, nextAt=0
$('#stage').classList.toggle('winter',key==='village')
let raf=0, timer=0, labelTimer=0, dragging=false, ready=false
let width=0,height=0
const stop=()=>{
  playing=false
  clearTimeout(timer)
  nextAt=0
}
function describe() {
  const data=views[key]
  const step=typeof key==='number'
  const index=asIndex(key)
  const short=innerWidth<430
  const village=key==='village'
  $('#motion').hidden=ready&&!model
  $('#motion').setAttribute('aria-checked',String(motionEnabled))
  $('#weather').hidden=!village
  $('.note').textContent=village?'村落示意 · 地形 Mapzen / USGS':'结构示意 · 比例未经测绘'
  weatherButtons.forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.sky===sky)))
  $('#order').hidden=!step
  $('#order').textContent=step?'0'+index+' / 07':''
  $('#title').textContent=data?.title||steps[index-1][1]
  $('#text').textContent=data?.text||steps[index-1][2]
  if(village&&selectedLot!==null){
    $('#title').textContent='冬日村落 · 第'+(selectedLot+1)+'户'
    $('#text').textContent='沿着院门外的小路走，就能到达相邻的院落。拖动旋转视角，看看偏房朝向和坡地高差。'
  }
  $('#next span').textContent=step?steps[index-1][3]:key==='yard'?'走进村落':
    village?(selectedLot===null?'重新营造':'返回全村'):'开始营造'
  $('#play span').textContent=playing?'暂停演示':step?'继续演示':'自动演示'
  $('#symbol').setAttribute('d',playing?'M8 7h3v10H8zm5 0h3v10h-3z':'M10 7l7 5-7 5z')
  viewButtons.forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.view===key)))
  nav.forEach((btn,i)=>{
    if(step&&i===key-1)btn.setAttribute('aria-current','step')
    else btn.removeAttribute('aria-current')
    btn.classList.toggle('done',step?i<key-1:index===8)
    btn.querySelector('i').textContent=btn.classList.contains('done')?'✓':'0'+(i+1)
  })
  const hint=$('.hint span')
  hint.textContent=model?(short?'拖动旋转 · 双指缩放':'拖动旋转 · 滚轮缩放 · 点按辨认构件'):'分步图示 · 可切换工序'
  if(village&&model)hint.textContent='拖动旋转 · 点选院落看近景'
  if(ready&&!model){
    const url=plates[village?sky:key]
    if(still.getAttribute('src')!==url){
      still.src=url
      if(motionEnabled)still.animate([{opacity:.45},{opacity:1}],{duration:340})
    }
    still.alt='固原传统民居 · '+$('#title').textContent
    $('#text').textContent=$('#text').textContent.replace('点击构件查看名称，或','').replace('转到正面，还能看见','正面保留了')
      .replace('点选一户看近景，或','')
  }
  $('#next').disabled=$('#play').disabled=!ready
  if(playing||transition||!step||!model||dragging)point.hidden=true
}

function draw(){
  if(!model)return
  model.draw({...state,time:motionEnabled?performance.now()/1000:0})
  annotate()
  $('#compass g').setAttribute('transform','rotate('+state.theta*180/Math.PI+')')
  const step=steps[key-1]
  point.hidden=!step||playing||!!transition||dragging
  if(!point.hidden){
    const [x,y]=model.project(step[4])
    point.style.left=clamp(x,66,width-66)+'px'
    point.style.top=clamp(y,30,height-62)+'px'
    point.setAttribute('aria-label','点击或上拖'+step[3])
    point.querySelector('span').textContent='上拖或点击 · '+step[3]
  }
}
function resize(){
  width=viewport.clientWidth
  height=viewport.clientHeight
  if(!width||!height)return
  model?.resize(width,height,Math.min(key==='village'?1.4:2,devicePixelRatio))
  tooltip.hidden=true
  describe()
  draw()
}
function animate(time) {
  raf=0
  if(transition?.paused)return
  if(transition){
    const {from,to,duration}=transition
    // A slow first shader compilation must not skip a whole course of bricks.
    transition.elapsed+=clamp(time-transition.last,0,150)
    transition.last=time
    const progress=clamp(transition.elapsed/duration,0,1)
    const t=smoothstep(progress,0,1)
    for(const name of Object.keys(to)){
      const fraction=name==='step'?lerp(progress,t,.22):t
      state[name]=lerp(from[name],to[name],fraction)
    }
    if(progress>=1){
      state=to
      transition=null
      describe()
    }
  }
  draw()
  if(transition)request()
  else if(playing&&!nextAt) {
    if(key==='village'){
      stop()
      describe()
      if(model)annotate()
    }else{
      const delay=key==='yard'?2200:1450
      nextAt=performance.now()+delay
      timer=setTimeout(()=>choose(key==='yard'?'village':key===7?'yard':key+1,true),delay)
    }
  }
  if(!transition&&model&&key==='village'&&motionEnabled&&visible&&!document.hidden){
    clearTimeout(ambient)
    ambient=setTimeout(request,sky==='snow'?38:125)
  }
}
let ambient=0
function request(){
  if(!raf)raf=requestAnimationFrame(animate)
}
function change(to,duration){
  if(!model||!motionEnabled||duration===0){
    state=to
    transition=null
  }else{
    const from={...state}
    const delta=from.theta-to.theta
    from.theta=to.theta+Math.atan2(Math.sin(delta),Math.cos(delta))
    transition={from,to,last:performance.now(),elapsed:0,duration}
  }
  request()
}
// Cover a long jump with the previous rendered frame. Start the requested
// operation at its own first piece instead of racing through unrelated work.
function dissolve(ms){
  if(!model||!motionEnabled||!width||!height)return
  $('#veil')?.remove()
  const veil=document.createElement('canvas')
  veil.id='veil'
  veil.setAttribute('aria-hidden','true')
  veil.width=canvas.width
  veil.height=canvas.height
  const ctx=veil.getContext('2d')
  ctx.fillStyle='#f7f1e6'
  ctx.fillRect(0,0,veil.width,veil.height)
  draw()
  ctx.drawImage(canvas,0,0)
  viewport.append(veil)
  veil.animate([{opacity:1},{opacity:0}],{duration:ms,easing:'ease-in-out'}).onfinish=()=>veil.remove()
}
function choose(target,auto=false,replay=false){
  stop()
  clearTimeout(ambient)
  playing=auto
  dragging=false
  tooltip.hidden=true
  selectedLot=null
  const goal=pose(target)
  const selected=target===key
  const outside=target==='village'
  const crossing=outside!==(key==='village')
  const jump=Math.abs(goal.step-state.step)>1.01||(replay&&selected&&target>1)
  if(outside)model?.prepareVillage()
  if(crossing||jump)dissolve(crossing?640:360)
  if(crossing){
    $('#stage').classList.toggle('winter',outside)
    if(!outside&&target!=='yard')state=pose(8)
  }
  if(outside&&!selected)state=pose('yard')
  else if(jump)state=target==='yard'?pose(7):typeof target==='number'?pose(Math.max(1,target-1)):pose(goal.step)
  const stepDistance=Math.abs(goal.step-state.step)
  key=target
  const duration=crossing&&(outside||target==='yard')?2450:stepDistance>.01?
    (stageDuration[Math.ceil(Math.max(goal.step,state.step))]||1600)*Math.max(.22,stepDistance):
    selected?520:790
  change(goal,duration)
  describe()
}
function advance(){
  choose(typeof key==='number'?(key===7?'yard':key+1):
    key==='yard'||(key==='village'&&selectedLot!==null)?'village':1)
}
$('#next').onclick=advance
function setMotion(enabled){
  motionEnabled=enabled
  if(!enabled){
    $('#veil')?.remove()
    clearTimeout(ambient)
    if(transition)state=transition.to
    transition=null
  }else if(typeof key==='number'&&key>1&&!playing&&!dragging){
    return choose(key,false,true)
  }
  describe()
  request()
}
$('#motion').onclick=()=>setMotion(!motionEnabled)
reduced.addEventListener('change',()=>setMotion(!reduced.matches))
viewButtons.forEach(btn=>btn.onclick=()=>choose(btn.dataset.view))
weatherButtons.forEach(btn=>btn.onclick=()=>{
  if(key!=='village')return
  sky=btn.dataset.sky
  const {dusk,storm}=pose('village')
  change({...(transition?.to||state),dusk,storm},840)
  describe()
})
$('#play').onclick=()=>{
  if(playing){
    stop()
    if(transition)transition.paused=performance.now()
    describe()
    return
  }
  if(typeof key!=='number'&&!transition?.paused)return choose(1,true)
  if(transition?.paused){
    transition.last=performance.now()
    delete transition.paused
  }
  playing=true
  describe()
  request()
}

function adjust(props) {
  tooltip.hidden=true
  const {theta=state.theta,elev=state.elev,zoom=state.zoom,dx=state.dx,dy=state.dy}=props
  const town=key==='village'
  const camera={theta,elev:clamp(elev,town?.19:.025,town?Math.PI/2-.001:Math.PI/2),zoom:clamp(zoom,.68,town?8:3.8),
    dx:clamp(dx,-.55,.55),dy:clamp(dy,-.55,.55)}
  Object.assign(state,camera)
  if(transition){
    Object.assign(transition.from,camera)
    Object.assign(transition.to,camera)
  }
  draw()
}
function zoomBy(ratio) { adjust({zoom:state.zoom*ratio}) }
$('#plus').onclick=()=>zoomBy(1.19)
$('#minus').onclick=()=>zoomBy(1/1.19)
$('#plan').onclick=()=>adjust({theta:0,elev:Math.PI/2,zoom:key==='village'?
  (selectedLot===null?Math.min(1,Math.max(73,126*height/width)/124):state.zoom):1,dx:0,dy:0})
const reset=()=>key==='village'?choose('village'):adjust(pose(key))
$('#reset').onclick=reset

let buildStart, goal
point.addEventListener('pointerdown',e=>{
  if(e.button!==0||dragging||typeof key!=='number')return
  point.setPointerCapture(e.pointerId)
  buildStart={y:e.clientY,id:e.pointerId,key,from:{...state},distance:0}
  goal=pose(key===7?'yard':key+1)
})
point.addEventListener('pointermove',e=>{
  if(buildStart?.id!==e.pointerId||buildStart.key!==key)return
  const t=clamp((buildStart.y-e.clientY)/Math.min(130,height*.43),0,1)
  if(t<.035&&!dragging)return
  dragging=true
  buildStart.distance=t
  for(const name of Object.keys(goal))state[name]=lerp(buildStart.from[name],goal[name],t)
  model.draw(state)
  point.style.transform='translate(-50%,calc(-50% - '+t*Math.min(130,height*.43)+'px))'
  point.querySelector('span').textContent=t>=.78?'松手完成':Math.round(t*100)+'%'
})
function finishBuild(e){
  if(buildStart?.id!==e.pointerId)return
  const previous=buildStart
  buildStart=null
  dragging=false
  point.style.transform=''
  if(previous.key!==key)return
  if(e.type==='pointerup'&&(previous.distance===0||previous.distance>=.78))advance()
  else choose(key)
}
point.addEventListener('pointerup',finishBuild)
point.addEventListener('pointercancel',finishBuild)
point.addEventListener('lostpointercapture',finishBuild)
point.onclick=e=>{if(e.detail===0)advance()}

const pointers=new Map()
let movement=0
function pinch(){
  const [a,b]=pointers.values()
  return Math.hypot(a.x-b.x,a.y-b.y)
}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.addEventListener('pointerdown',e=>{
  canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  movement=pointers.size===1?0:10
  tooltip.hidden=true
})
canvas.addEventListener('pointermove',e=>{
  const last=pointers.get(e.pointerId)
  if(!last)return
  const dist=pointers.size===2?pinch():0
  const x=e.clientX-last.x,y=e.clientY-last.y
  last.x=e.clientX
  last.y=e.clientY
  movement+=Math.abs(x)+Math.abs(y)
  if(movement<4)return
  if(dist>0)zoomBy(pinch()/dist)
  else if(e.buttons===2||e.shiftKey)adjust({dx:state.dx+x/height,dy:state.dy+y/height})
  else adjust({theta:state.theta-x*.008,elev:state.elev+y*.007})
})
canvas.addEventListener('pointerup',e=>{
  if(movement<4 && model && pointers.has(e.pointerId)){
    const {left,top}=canvas.getBoundingClientRect()
    const x=e.clientX-left,y=e.clientY-top,name=model.pick(x,y)
    if(name&&key==='village'&&typeof name==='object'){
      stop()
      selectedLot=name.index
      change({...pose(key),cx:name.x,cy:name.y,cz:name.z-3,theta:name.yaw+.36,
        elev:.49,zoom:clamp(Math.max(65,116*height/width)/20,3.25,8)},1120)
      describe()
    }else if(typeof name==='string'){
      tooltip.textContent=name
      tooltip.hidden=false
      tooltip.style.left=clamp(x+12,6,width-tooltip.offsetWidth-8)+'px'
      tooltip.style.top=clamp(y-40,5,height-50)+'px'
      clearTimeout(labelTimer)
      labelTimer=setTimeout(()=>tooltip.hidden=true,3000)
    }
  }
  pointers.delete(e.pointerId)
})
canvas.addEventListener('lostpointercapture',e=>pointers.delete(e.pointerId))
canvas.addEventListener('wheel',e=>{
  e.preventDefault()
  zoomBy(Math.exp(-.0013*clamp(e.deltaY,-170,170)))
},{passive:false})
canvas.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return
  const actions={
    ArrowRight:()=>adjust({theta:state.theta+.13}),ArrowLeft:()=>adjust({theta:state.theta-.13}),
    ArrowUp:()=>adjust({elev:state.elev+.10}),ArrowDown:()=>adjust({elev:state.elev-.10}),
    '+':()=>zoomBy(1.18),'=':()=>zoomBy(1.18),'-':()=>zoomBy(1/1.18),
    Home:reset,Enter:advance
  }
  const action=actions[e.key]||(/^[1-7]$/.test(e.key)?()=>choose(+e.key):null)
  if(action){e.preventDefault();action()}
})
function fallback(){
  model=null
  ready=true
  transition=null
  canvas.remove()
  selectedLot=null
  $('#veil')?.remove()
  $('#guides').replaceChildren()
  viewport.prepend(still)
  $('.tools').hidden=$('#compass').hidden=point.hidden=tooltip.hidden=$('#loading').hidden=true
  resize()
  request()
}
async function start(){
  describe()
  try{
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:true})
    if(!gl)return fallback()
    model=await studio(canvas,maps)
    canvas.addEventListener('webglcontextlost',fallback)
    viewport.prepend(canvas)
    ready=true
    $('#loading').hidden=true
    resize()
    if(key==='village')request()
  }catch(error){
    console.warn('三维渲染不可用，已切换到分步图示。',error)
    fallback()
  }
}
new ResizeObserver(resize).observe(viewport)
new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting
  if(visible&&key==='village')request()
}).observe(viewport)
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&playing)$('#play').click()
  if(!document.hidden&&key==='village')request()
})
start()
