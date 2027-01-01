import {smooth,mix,clamp,brushAt} from './panel.js'
import assets from 'assets'

export function carving(pass,center){
  return {pass,mask:new Float32Array(center.count),history:[],xy:null,dirty:true,score:0}
}
export function updateCut(hand,center,xy,first){
  if(hand.score===1)return
  if(first){
    hand.history.push(hand.mask.slice())
    if(hand.history.length>20)hand.history.shift()
  }
  const [x,y]=xy,[px,py]=hand.xy||xy
  const length=Math.ceil(Math.hypot(x-px,y-py)/8)||1
  for(let i=1;i<=length;i++){
    brushAt(hand.mask,center,mix(px,x,i/length),mix(py,y,i/length),hand.pass===5?30:39)
  }
  hand.dirty=true
  hand.xy=xy
  hand.score=hand.mask.reduce((a,b)=>a+b,0)/hand.mask.length
  if(hand.score>=.92)finishCut(hand)
}
export function finishCut(hand){
  hand.mask.fill(1)
  hand.score=1
  hand.xy=null
  hand.dirty=true
}

export const home=id=>[(id%3-1)*300,(1-Math.floor(id/3))*200,0]
const shuffled=[5,0,7,2,3,8,1,6]
export function assembly(){
  return {placed:[4],positions:[],moves:new Map(),drag:null}
}
export function layout(b,w,h){
  const wide=w/h>=1.36
  b.width=wide?1690:1300
  b.height=wide?942:1150
  b.scale=Math.min(w/b.width,h/b.height)
  b.moves.clear()
  b.drag=null
  b.tray=Array.from({length:9},(_,id)=>{
    const k=shuffled.indexOf(id)
    return wide ? [k<4?-632:632,(1.5-k%4)*225,0] : [(k%4-1.5)*318,k<4?437:-437,0]
  })
  b.positions=b.tray.map((p,id)=>b.placed.includes(id)?home(id):p.slice())
}
export function animateBrick(b,id,placed,now,delay=0){
  if(placed&&!b.placed.includes(id))b.placed.push(id)
  b.moves.set(id,{start:now+delay,from:b.positions[id].slice(),to:placed?home(id):b.tray[id]})
}
export function shiftBricks(b,now){
  for(const [id,m] of b.moves){
    const f=smooth((now-m.start)/410)
    b.positions[id]=m.from.map((v,k)=>mix(v,m.to[k],f))
    if(f>0&&f<1)b.positions[id][2]+=135*Math.sin(f*Math.PI)+95
    if(f===1)b.moves.delete(id)
  }
}
export function pick(b,x,y){
  return b.positions.findIndex(([px,py],id)=>!b.placed.includes(id)&&!b.moves.has(id)&&Math.abs(x-px)<=150&&Math.abs(y-py)<=100)
}
export function drawGuide(ctx,w,h,b,front){
  ctx.clearRect(0,0,w,h)
  if(!b)return
  ctx.save()
  ctx.translate(w/2,h/2)
  ctx.scale(b.scale,b.scale)
  ctx.fillStyle='#64422114'
  ctx.fillRect(-450,-300,900,600)
  ctx.globalAlpha=.16
  ctx.drawImage(front,-450,-300,900,600)
  ctx.globalAlpha=1
  ctx.lineWidth=1.35/b.scale
  ctx.strokeStyle='#5d413779'
  ctx.setLineDash([10,7])
  for(let id=0;id<9;id++){
    if(b.placed.includes(id))continue
    const [x,y]=home(id)
    ctx.strokeRect(x-150,-y-100,300,200)
  }
  if(b.drag){
    const [x,y]=home(b.drag.id)
    ctx.setLineDash([])
    ctx.strokeStyle='#a54321'
    ctx.lineWidth=3/b.scale
    ctx.strokeRect(x-145,-y-95,290,190)
  }
  ctx.restore()
}

// Rendered camera stops for the same timeline on devices without WebGL 2.
export async function fallback(canvas,front){
  const ctx=canvas.getContext('2d')
  const keys=['mould','release','kiln','polish','select','ink','rough','ground','fine','hero','side','apart','flat2','flat3','flat4','flat5','fit','gate','wall','yard']
  const photos={front}
  await Promise.all(keys.map(async k=>{
    const image=photos[k]=new Image()
    image.src=assets[k]
    await image.decode()
  }))
  const center={nx:252,ny:168,count:253*169}
  const mask=document.createElement('canvas')
  mask.width=253
  mask.height=169
  const buf=mask.getContext('2d')
  const overlay=document.createElement('canvas')
  overlay.width=900
  overlay.height=600
  const top=overlay.getContext('2d')
  function resize(w,h,dpr){
    canvas.width=w*dpr
    canvas.height=h*dpr
    ctx.setTransform(dpr,0,0,dpr,0,0)
  }
  function draw({step,view,spread,zoom,board:b,hand}){
    const w=canvas.clientWidth,h=canvas.clientHeight
    const marks={}
    ctx.clearRect(0,0,w,h)
    ctx.save()
    ctx.translate(w/2,h/2)
    if(b){
      ctx.scale(b.scale,b.scale)
      const order=b.positions.map((p,id)=>id).sort((i,j)=>b.positions[i][2]-b.positions[j][2])
      for(const id of order){
        const [x,y]=b.positions[id]
        ctx.drawImage(front,id%3*420,Math.floor(id/3)*280,420,280,x-150,-y-100,300,200)
      }
    }else if(hand){
      const s=Math.min(w/357,h/288)
      ctx.scale(s,s)
      ctx.drawImage(photos['flat'+(hand.pass-1)],-150,-100,300,200)
      if(hand.dirty){
        const im=buf.createImageData(253,169)
        hand.mask.forEach((a,i)=>im.data[i*4+3]=a*255)
        buf.putImageData(im,0,0)
        top.clearRect(0,0,900,600)
        top.globalCompositeOperation='source-over'
        top.drawImage(photos['flat'+hand.pass],0,0,900,600)
        top.globalCompositeOperation='destination-in'
        top.drawImage(mask,0,0,900,600)
        hand.dirty=false
      }
      ctx.drawImage(overlay,-150,-100,300,200)
    }else{
      const size=Math.min(w,h*1.5)*zoom
      const show=(key,alpha)=>{
        const width=key==='front'?size*.82:size
        ctx.globalAlpha=alpha
        ctx.drawImage(photos[key],-width*.5,-width/3,width,width/1.5)
      }
      const key=spread>.5?'apart':view||'hero'
      const frames=[[0,'mould'],[.265,'release'],[.454,'kiln'],[.83,'polish'],[1,'select'],
        [1.6,'ink'],[2.55,'rough'],[3.55,'ground'],[4.55,'fine'],[5.32,'apart'],[5.87,key],
        [6.26,'fit'],[6.67,'wall'],[7.21,'gate'],[7.68,'yard']]
      const i=frames.findLastIndex(([at])=>step>=at)
      const [at,name]=frames[i]
      const fade=smooth((step-at)/(name==='select'?.03:.083))
      if(i&&fade<1)show(frames[i-1][1],1)
      show(name,i?fade:1)
      // The cached plates use a 3:2 viewport. Account for its letterboxing.
      const points=name==='yard'?{wall:[.614,.59],gate:[.691,.61],hall:[.475,.34],path:[.541,.67]}:
        name==='wall'||name==='gate'?{wall:[.5,.49]}:{}
      for(const [id,[x,y]] of Object.entries(points)){
        marks[id]=[.5+(x-.5)*size/w,.5+(y-.5)*size/(1.5*h)]
      }
    }
    ctx.restore()
    return marks
  }
  return {resize,draw,center,flat:true}
}
