import { studio,views } from './studio.js'
import { smooth } from './terrain.js'
import { bindWork, startAt, advance } from './work.js'

const steps=[
  ['选址','两面小旗标出窑口的大致位置。坡下留出院坪，崖体里则要容得下整间窑室。'],
  ['整理崖面','削整坡脚，沿崖畔筑起挡水土墙。墙后的浅沟从中间向两侧降低，分开引走雨水。'],
  ['开挖洞室','洞室从崖面向里延伸，上方保留原有土层。切到纵剖，可以看清窑口、拱顶和后壁。'],
  ['砖石加固','窑口两侧砌起窑腿，弧形的砖券在拱顶合拢。砖石窑脸保护外露的洞口。'],
  ['院落布局','院中柿树下留出歇脚的地方。进门左手是炕和灶，右手摆桌凳，窑洞深处用来储粮。']
]
const workViews=['outside','section','front','outside']
const notes={
  黄土崖面:'靠崖式窑洞直接开挖在黄土崖体中。',塬顶:'塬面起伏，草木覆在表层。纵剖可见窑洞上方保留的土层。',
  黄土剖层:'剖面上的纹理表示黄土堆积层次，颜色和层厚均为示意。',覆土:'从拱顶到塬面的黄土保留在原处。',后部黄土:'这部分黄土位于窑室后壁以里。',
  黄土地基:'为了看清地形，模型把院坪下方的土层一同切出。',窑壁:'两侧是从原有黄土中挖出的直壁。',窑拱:'洞室上部呈拱形，和窑口的砖券相接。',
  窑底后壁:'这里是窑室的尽头。拖动进度条可以回看这面土壁怎样向里退。',窑内地面:'室内地面从窑口延伸至后壁。',
  砖券窑脸:'砖块沿拱弧排列，组成窑口上部的砖券。',砖石窑腿:'两侧的砖石立面承接拱券。',窑口护墙:'低矮的砖石护墙沿崖脚展开，衔接窑脸与院地。',
  木格窗:'拱顶下的半圆形亮窗和门旁的格窗共同采光。',木门:'两扇木门各贴一张菱形红纸，福字正对院子，位于铜门环上方。点击木门可开合门扇。',土炕与铺盖:'进门左侧靠窗盘炕，铺席叠被。朝向过道的小洞是炕口。',
  崖畔挡水土墙:'低土墙沿崖畔连续筑起，拦住流向窑脸的坡面来水。切到排水视角看墙后的浅沟。',
  崖顶排水沟:'沟底中间高、两侧低，箭头标出示意水流方向。',院中柿树:'枝头留着熟柿，树旁放一张长凳，窑前留出晾晒和通行的空地。',
  连炕锅灶:'灶台接在炕的里端，做饭的余热也用来暖炕。',窑外烟囱:'烟囱设在窑脸一侧。模型只展示外形，省略内部烟道。',
  水缸与案板:'水缸靠着灶台，再往里是揉面、擀面的案板。',木桌与板凳:'饭桌放在炕对面，中间留出往窑掌走的过道。',
  窑掌粮囤:'窑洞的最深处叫窑掌，这里放粮囤和面缸。',窑掌面袋:'粮袋集中放在窑掌，避开进门的通道。',木柜:'木柜沿右壁摆放，柜门朝向过道。',
  院坪:'窑前空地既是出入通道，也能晾晒农作物。',石板小径:'石板从院坪通向窑门前的踏步。',挖出的黄土:'土堆随开挖增大，随后移出院坪。',选址标记:'小旗和线绳标出预想中的窑口。'
}
const $=q=>document.querySelector(q), all=q=>[...document.querySelectorAll(q)]
const range=$('#range'),play=$('#play'),action=$('#action'),label=$('#label'),area=$('#canvasArea')
const tabs=all('[data-view]'),buttons=all('nav button'),dots=all('.dots i')
const {maps,plates}=CAVE_ASSETS
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n))
const canvas=document.createElement('canvas')
canvas.tabIndex=0
canvas.setAttribute('aria-label','彭阳靠崖式窑洞。方向键环视，加减键缩放，空格播放。')
if(new URLSearchParams(location.search).has('embed'))document.body.classList.add('embed')

const state={stage:4,mode:'outside',angle:views.outside[0],elevation:views.outside[1],zoom:views.outside[2],door:0,panX:0,panY:0}
let engine,still,frame,previousTime,walk,turn,doorTarget=0,working=0,manual=false,playing=false
let lastCaption='',lastPlate,hold=0
function refresh(){
  const t=state.stage
  const num=Math.ceil(t)
  const [title,desc]=steps[num]
  const indoor=state.mode==='inside',draining=state.mode==='drainage'
  const text=indoor?'室内起居':draining?'崖顶排水':title
  let part=indoor?(t<3.18?'从窑口向里望，窑壁向上弯曲，在头顶合成拱形。':'左侧窗下盘炕，炕后连灶，右侧安放桌凳。沿中间过道往深处看，窑掌里放着粮囤和面袋。'):
    draining?'靠近崖边的是挡水土墙。墙后有一道浅沟，沿箭头看，沟底从中间向两侧降低。':desc
  if(still){
    if(num===2)part='洞室从崖面向里延伸，上方保留原有土层。建成后可以切换视角查看完整纵剖。'
  }
  if(lastCaption!==num+text+part){
    lastCaption=num+text+part
    $('#num').textContent='0'+(num+1)+' / 05'
    $('#title').textContent=text
    $('#desc').textContent=part
    buttons.forEach((el,i)=>el.setAttribute('aria-current',i===num?'step':'false'))
  }
  range.value=t
  range.style.setProperty('--progress',t*25+'%')
  range.setAttribute('aria-valuetext',title+'，总进度 '+Math.round(t*25)+'%')
  dots.forEach((el,i)=>el.classList.toggle('done',i<=t))
  $('#prev').disabled=t===0
  $('#next').title=t===4?'从头开始':'下一步'
  $('#next').setAttribute('aria-label',$('#next').title)
  play.title=playing?'暂停':t===4?'播放营造过程':'继续播放'
  play.setAttribute('aria-label',play.title)
  play.querySelector('path').setAttribute('d',playing?'M5 4h5v16H5zM15 4h5v16h-5z':'M6 3 21 12 6 21Z')
  tabs.forEach(b=>{
    const v=b.dataset.view
    b.setAttribute('aria-pressed',state.mode===v)
    b.disabled=(v==='inside'&&t<2)||(v==='drainage'&&t<1)||(!!still&&t<4)
  })
  action.hidden=playing||!!walk||!!(still&&indoor)
  action.classList.toggle('indoor',indoor)
  action.dataset.direction=working<0?'back':working?'forward':'idle'
  const i=clamp(working<0?Math.ceil(t)-1:Math.floor(t),0,3)
  const pct=Math.round(100*(i===1?smooth(1,2,t):t-i))
  const operation=['整崖','开挖','砌券','布院'][i]
  action.textContent=indoor?(Math.cos(state.angle)<0?'转身看窑内':'转身看窑口'):
    t===4&&!working?'按住开挖':t===4?'已建成':working<0&&t===0?'已还原':
    (working<0?'回退':working?'':'按住')+operation+' '+pct+'%'
  action.title=indoor?'转身':t===4?'长按直接开挖，左滑回退布院。轻点进入纵剖。':'按住施工，右滑继续，左滑还原，松手暂停。也可以使用左右方向键。'
  $('#hint').textContent=still?'分步图示 · 长按工序可回放':
    indoor?'拖动环视 · 点击看陈设':working?'松手暂停 · 再按继续':'拖动旋转 · 点击看构件'
  if(still){
    const key=t===4?state.mode:t>=1.16&&t<1.9?'dig':plates[Math.round(t)]?String(Math.round(t)):'outside'
    if(lastPlate!==key){
      still.src=plates[key]
      area.style.setProperty('--land','url("'+plates[key]+'")')
      const view=tabs.find(el=>el.dataset.view===state.mode)
      still.alt='彭阳窑洞 · '+(t===4?view.textContent:text)+'示意图'
      lastPlate=key
    }
  }
}
function render(){
  refresh()
  if(engine)engine.draw(state)
}
function animate(){
  if(!frame)frame=requestAnimationFrame(tick)
}
function camera(mode,instant=false){
  label.hidden=true
  const [angle,elevation,zoom]=views[mode]
  const target={angle,elevation,zoom,panX:0,panY:0}
  const jump=mode==='inside'||state.mode==='inside'||instant||reduced||still
  state.mode=mode
  turn=null
  if(jump)Object.assign(state,target)
  else{
    const start={...state}
    start.angle-=Math.round((start.angle-angle)/(2*Math.PI))*2*Math.PI
    turn={start,target,elapsed:0}
  }
  animate()
}
function stop(){
  walk=null
  playing=false
  working=0
  hold=0
  label.hidden=true
}
function seek(t){
  state.stage=clamp(t,0,4)
  if(t<2&&state.mode==='inside')camera('outside',true)
  if(t<1&&state.mode==='drainage')camera('outside',true)
  if(t<3.3)doorTarget=0
  if(still)state.mode=t>=1.16&&t<1.9?'section':'outside'
  animate()
}
function go(t){
  stop()
  // Detail views hide most of the work. Leave them even when the selected
  // stage is already complete, but preserve a freely rotated general view.
  if(state.mode==='inside'||state.mode==='drainage'){
    manual=false
    if(still)camera('outside')
  }
  const view=workViews[Math.max(0,t-1)]
  if(!manual&&!still&&state.mode!==view)camera(view)
  if(t===state.stage){refresh();return}
  if(reduced||still){seek(t);render();return}
  walk={from:state.stage,to:t,elapsed:0,duration:Math.min(2.1,.56+Math.abs(state.stage-t)*.53)}
  animate()
}
function togglePlay(){
  if(playing){stop();refresh();return}
  stop()
  manual=false
  if(state.stage===4){seek(0);camera('outside',true)}
  if(state.mode==='inside'||state.mode==='drainage')camera(workViews[Math.floor(state.stage)])
  playing=true
  hold=state.stage===0?1.3:0
  refresh()
  animate()
}
const durations=[3.2,5.4,4.4,4.3]
function tick(time){
  frame=null
  const dt=Math.min(.16,(time-(previousTime??time))/1000)
  previousTime=time
  if(walk){
    const u=smooth(0,walk.duration,walk.elapsed+=dt)
    seek(walk.from*(1-u)+walk.to*u)
    if(u>=1)walk=null
  }else if(working){
    hold-=dt
    if(hold<=0){
      const next=advance(state.stage,working,dt)
      if(next!==state.stage){
        workTo(next)
        if(Number.isInteger(next))hold=.44
      }
    }
  }else if(playing){
    hold-=dt
    if(hold<=0){
      const i=Math.floor(state.stage)
      if(!manual&&!still&&state.stage===i)camera(workViews[i])
      seek(Math.min(i+1,state.stage+dt/durations[i]))
      if(state.stage===i+1)hold=.94
      if(state.stage>=4)playing=false
    }
  }
  if(turn){
    const u=smooth(0,.69,turn.elapsed+=dt)
    for(const [k,v] of Object.entries(turn.target))state[k]=turn.start[k]*(1-u)+v*u
    if(u>=1)turn=null
  }
  if(state.door!==doorTarget){
    const d=doorTarget-state.door
    state.door+=clamp(d,-dt*1.74,dt*1.74)
    if(Math.abs(d)<.001||reduced)state.door=doorTarget
  }
  render()
  if(playing||turn||walk||(working>0&&state.stage<4)||(working<0&&state.stage>0)||state.door!==doorTarget)animate()
  else previousTime=null
}
function changeView(mode){
  manual=true
  camera(mode)
  if(mode==='inside')doorTarget=1
  refresh()
}
tabs.forEach(b=>b.onclick=()=>changeView(b.dataset.view))
range.oninput=()=>{stop();seek(+range.value);refresh()}
play.onclick=togglePlay
$('#prev').onclick=()=>go(Math.max(0,Math.ceil(state.stage)-1))
$('#next').onclick=()=>go(state.stage===4?0:Math.floor(state.stage)+1)
$('#home').onclick=()=>changeView(state.mode)
label.onclick=()=>{label.hidden=true}
function workTo(value){
  const t=clamp(value,0,4)
  const i=clamp(t<state.stage?Math.floor(t):Math.ceil(t)-1,0,3)
  const view=workViews[i]
  if(!still&&state.mode!==view)camera(view)
  seek(t)
  refresh()
}
function tapWork(node){
  if(node!==null){go(node);return}
  if(state.mode==='inside'){
    const angle=Math.round(state.angle/Math.PI)*Math.PI+Math.PI
    if(reduced)state.angle=angle
    else turn={start:{...state},target:{angle,elevation:0},elapsed:0}
    animate()
  }else if(state.stage===4){
    stop()
    seek(1)
    if(!still)camera('section')
  }else{
    stop()
    workTo(Math.min(Math.floor(state.stage)+1,state.stage+.15))
  }
}
function start(node,direction){
  stop()
  manual=true
  working=direction
  previousTime=null
  const from=startAt(state.stage,node,direction)
  seek(from)
  workTo(advance(from,direction,.05))
}
function drag(direction,dx){
  if(!working)return
  working=direction
  hold=0
  workTo(state.stage+dx/clamp(area.clientWidth*.28,106,255))
}
function end(){
  working=0
  hold=0
  refresh()
}
const cancelPress=[action,...buttons].map((button,i)=>{
  const node=i===0?null:i-1
  if(node!==null)button.title='轻点查看，长按从'+['选址','整崖','开挖','砌券','布院'][node]+'开始'
  return bindWork(button,node,{
    start,drag,end,tap:tapWork,enabled:()=>!working&&(node!==null||state.mode!=='inside')
  })
})
// Turning around is an ordinary button action, independent of construction.
action.addEventListener('click',e=>{
  if(e.detail&&state.mode==='inside')tapWork(null)
})
action.onkeydown=e=>{
  if(state.mode==='inside'||!['ArrowLeft','ArrowRight'].includes(e.key))return
  e.preventDefault()
  stop()
  const dir=e.key==='ArrowLeft'?-1:1
  if(dir>0&&state.stage===4)seek(1)
  workTo(state.stage+dir*.1)
}
function cancelWork(){cancelPress.forEach(cancel=>cancel());end()}
window.addEventListener('blur',cancelWork)
function zoomBy(factor){
  turn=null
  const next=clamp(state.zoom*factor,.72,state.mode==='inside'?2.2:2.65)
  if(state.mode==='front'&&state.stage>=3.16){
    // Keep the pasted papers and rings in frame as the arch moves out of view.
    const offset=z=>1.06*smooth(1,2.55,z)
    state.panY=clamp(state.panY+offset(state.zoom)-offset(next),-4,4)
  }
  state.zoom=next
  animate()
}
$('#plus').onclick=()=>zoomBy(1.22)
$('#minus').onclick=()=>zoomBy(1/1.22)
canvas.addEventListener('wheel',e=>{
  e.preventDefault()
  zoomBy(Math.exp(-clamp(e.deltaY,-150,150)*.0017))
},{passive:false})
const pointers=new Map()
let tap
const spread=()=>{
  const [a,b]=pointers.values()
  return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)
}
function rotate(x,y){
  turn=null
  manual=true
  const indoor=state.mode==='inside'
  state.angle+=(indoor?1:-1)*x*.008
  state.elevation=clamp(state.elevation+y*.007,indoor?-1.25:.018,1.39)
  animate()
}
canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId)
  label.hidden=true
  pointers.set(e.pointerId,e)
  tap=pointers.size===1?e:null
}
canvas.onpointermove=e=>{
  const old=pointers.get(e.pointerId)
  if(!old)return
  const distance=pointers.size===2?spread():0
  pointers.set(e.pointerId,e)
  if(distance>0){zoomBy(spread()/distance);return}
  const dx=e.clientX-old.clientX,dy=e.clientY-old.clientY
  if(tap&&Math.hypot(e.clientX-tap.clientX,e.clientY-tap.clientY)<4)return
  tap=null
  if((e.shiftKey||e.buttons===2)&&state.mode!=='inside'){
    turn=null
    state.panX=clamp(state.panX-dx*.022/state.zoom,-5,5)
    state.panY=clamp(state.panY+dy*.022/state.zoom,-4,4)
    animate()
  }else rotate(dx,dy)
}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointercancel=e=>{pointers.delete(e.pointerId);tap=null}
canvas.onpointerup=e=>{
  pointers.delete(e.pointerId)
  if(!tap||!engine)return
  tap=null
  const box=canvas.getBoundingClientRect()
  const name=engine.pick((e.clientX-box.left)*2/box.width-1,1-(e.clientY-box.top)*2/box.height)
  if(!name)return
  if(name==='木门'){doorTarget=1-doorTarget;animate()}
  label.querySelector('strong').textContent=name
  label.querySelector('span').textContent=notes[name]||'院落与日常起居陈设示意。'
  label.hidden=false
}
canvas.onkeydown=e=>{
  const keys={ArrowLeft:()=>rotate(-14,0),ArrowRight:()=>rotate(14,0),ArrowUp:()=>rotate(0,14),
    ArrowDown:()=>rotate(0,-14),'+':()=>zoomBy(1.22),'-':()=>zoomBy(1/1.22),' ':togglePlay,Home:()=>changeView(state.mode)}
  if(Object.hasOwn(keys,e.key)){e.preventDefault();keys[e.key]()}
}
document.addEventListener('keydown',e=>{if(e.key==='Escape')label.hidden=true})
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelWork();stop();refresh()}})
function resize(){
  const width=area.clientWidth,height=area.clientHeight
  if(!engine||!width||!height)return
  engine.resize(width,height,Math.min(2,devicePixelRatio,Math.sqrt(1900000/(width*height))))
  animate()
}
function fallback(){
  engine=null
  stop()
  document.body.classList.add('fallback')
  $('.tools').hidden=true
  state.mode='outside'
  still=document.createElement('img')
  still.id='still'
  area.replaceChildren(still)
  refresh()
}
async function setup(){
  refresh()
  try{
    engine=await studio(canvas,maps)
    area.replaceChildren(canvas)
    canvas.addEventListener('webglcontextlost',fallback,{once:true})
    new ResizeObserver(resize).observe(area)
    resize()
  }catch(error){
    console.warn('切换为营造分步图示',error)
    fallback()
  }
}
setup()
