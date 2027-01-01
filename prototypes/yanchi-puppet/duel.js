import {base,bend,clamp,ease,mix,offset,pieces,pose,rad} from './rig.js'

export const duration=24
// Seconds from the opening clapper. Left and right have independent footwork.
// time, central offset, half separation, left/right attack, left/right lift,
// left/right blade inclination, left/right crouch.
const cues=[
  [0,0,821,0,0,0,0,-134,-134,0,0],
  [.55,-38,527,0,0,0,0,-137,-118,0,0],
  [1,35,408,0,0,0,0,-123,-145,0,0],
  [1.5,-12,354,0,0,0,0,-146,-123,0,0],
  [2,0,331,0,0,0,0,-128,-128,0,0],
  [2.5,0,328,0,0,0,0,-109,-109,40,40],
  [3,0,332,0,0,0,0,-142,-141,0,0],
  [3.56,-20,347,-.3,0,0,0,-169,-125,33,5],
  [4.20,34,244,1,.5,0,0,-105,-132,24,37],
  [4.42,22,276,.45,.25,0,0,-133,-142,18,15],
  [5,-37,333,.1,-.4,0,0,-108,-168,8,34],
  [5.65,-62,238,.45,1,0,0,-139,-103,26,17],
  [6.05,-70,297,0,.4,0,0,-162,-118,4,6],
  [6.65,-15,245,1,.6,0,0,-116,-119,33,21],
  [7.18,37,314,0,-.5,0,0,-147,-164,20,30],
  [7.65,2,251,.65,1,0,0,-126,-108,8,27],
  [8.04,-13,285,-.35,.2,0,0,-168,-132,58,4],
  [8.47,4,267,.38,.45,104,0,-131,-140,0,35],
  [8.8,54,228,1,.82,63,0,-78,-140,0,42],
  [9.19,97,288,.27,0,0,0,-100,-158,70,8],
  [9.8,48,355,0,0,0,0,-138,-110,4,7],
  [10.43,11,315,0,.25,0,0,-136,-160,2,45],
  [10.85,-35,232,.48,1,0,0,-125,-110,30,30],
  [11.22,-60,263,.09,.36,0,0,-146,-113,7,22],
  [11.5,-10,236,1,.6,0,0,-112,-134,8,27],
  [12.05,21,292,.2,-.15,0,0,-135,-164,17,55],
  [12.46,9,284,.51,.3,0,85,-138,-137,17,0],
  [12.9,-49,227,.75,1,0,67,-143,-77,52,0],
  [13.20,-64,273,.12,.45,0,0,-150,-104,4,62],
  [13.9,-26,350,0,0,0,0,-119,-143,6,5],
  [14.68,-20,317,-.2,-.3,0,0,-161,-158,44,37],
  [15.08,20,274,.81,.34,65,0,-130,-132,0,26],
  [15.45,53,218,1,.94,4,0,-107,-118,22,23],
  [15.75,63,248,.75,.8,0,0,-118,-116,35,30],
  [16.25,1,240,.65,1,0,0,-138,-110,19,28],
  [16.85,-34,237,.63,1,0,0,-119,-125,37,27],
  [17.4,-12,303,.23,.43,0,0,-151,-124,9,7],
  [18.15,38,239,1,.55,0,0,-105,-121,18,26],
  [18.62,18,315,.1,.1,0,0,-143,-153,32,36],
  [19.23,0,355,-.21,-.21,0,0,-165,-165,41,41],
  [19.54,0,296,.25,.25,72,73,-149,-149,0,0],
  [19.90,0,229,1,1,0,0,-116,-116,38,38],
  [20.31,0,303,.24,.24,0,0,-151,-151,8,8],
  [21.02,0,340,0,0,0,0,-127,-127,2,2],
  [21.76,0,340,0,0,0,0,-105,-105,33,33],
  [22.68,0,340,0,0,0,0,-136,-136,0,0],
  [duration,0,340,0,0,0,0,-136,-136,0,0]
]
export function sceneTitle(t){
  return t<3.5?'登场 · 见礼':t<8?'试探 · 接招':t<14?'跃起 · 回击':t<20.3?'交锋 · 破招':'收势 · 谢幕'
}
export function fighters(t){
  const i=Math.max(1,cues.findIndex(row=>row[0]>=clamp(t,0,duration)))
  const a=cues[i-1],b=cues[i],f=clamp((t-a[0])/(b[0]-a[0]))
  const k=a.map((val,j)=>mix(val,b[j],ease(f)))
  // Leave the length of the exposed blades between the wrists. Only compress
  // the close footwork, so that the opening approach still starts offstage.
  const spacing=d=>d+Math.max(0,194-.47*d)
  return [1,-1].map((sign,index)=>{
    const lunge=k[3+index],lift=k[5+index],low=k[9+index]
    const travel=Math.abs(b[1]-a[1]-sign*(spacing(b[2])-spacing(a[2])))
    const run=clamp(travel/85)*Math.sin(f*Math.PI)
    const beat=run*(i%2?1:-1)
    const p={...base,y:low-lift-10*run,body:11*lunge+.16*low-3,head:6*lunge+low*.27-4,skirt:beat*14-9*lunge}
    bend(p,'far',true,128+65*lunge,-18-35*lunge+low*.28)
    p.farHand=k[7+index]
    p.nearArm=30+37*lunge+20*beat;p.nearElbow=-63+104*lunge+24*beat;p.nearHand=p.nearElbow-21
    for(const [side,dir] of [['near',-1],['far',1]]){
      const hip=offset({x:0,y:0,a:p.body},dir*16,-3)
      const dx=dir*(65+low*.59+16*lunge)+beat*dir*52
      const dy=224-low-hip.y-50*Math.max(0,dir*beat)-lift*(dir===1?.87:.62)
      bend(p,side,false,dx,dy)
      p[side+'Foot']=beat*dir*15+lift*(dir===1?-.24:.35)
    }
    return {x:k[1]-sign*spacing(k[2]),sign,q:pose(p)}
  })
}
function theatre(c,w,h){
  const u=Math.min(w/1240,h/810)
  const gold='#db9d4b'
  for(let side=0;side<2;side++){
    c.save();c.translate(side?w:0,0);c.scale(side?-u:u,u)
    const cloth=c.createLinearGradient(0,0,155,102)
    ;['#361110','#7c1c13','#a52c18','#5b1610','#8f2211','#43120d'].forEach((color,i)=>cloth.addColorStop(i/5,color))
    c.fillStyle=cloth;c.strokeStyle=gold;c.lineWidth=3
    const swag=new Path2D('M-4 -2V270Q37 202 53 142Q186 123 310 -2Z')
    c.fill(swag);c.stroke(swag)
    c.stroke(new Path2D('M0 240Q26 196 47 133Q160 117 294 -5 M6 7Q92 120 267 0 M48 131Q35 78 12 45'))
    for(let j=0;j<6;j++){
      const x=68+j*33,y=140-j*10-j*j*1.55
      c.fillStyle=gold;c.fillRect(x,y,2,26);c.beginPath();c.arc(x+1,y+16,4,0,7);c.fill()
      c.fillStyle='#8c2914';c.fillRect(x-2,y+23,6,18)
    }
    c.restore()
  }
}
export function showDuel(ctx,maps,opponent,t,w,h,pad=0){
  ctx.clearRect(0,0,w,h)
  const height=h-pad
  const scale=Math.min(w/1260,height/846)
  const floor=height*.53+scale*290
  ctx.save();ctx.translate(w/2,floor)
  ctx.fillStyle='#5f1a1252';ctx.fillRect(-w/2,0,w,2*scale)
  for(const {q,sign,x} of fighters(t)){
    const textures=sign===1?maps:opponent
    ctx.save();ctx.scale(scale,scale);ctx.translate(x,-253);ctx.scale(sign,1)
    ctx.fillStyle='#762c1629';ctx.beginPath();ctx.ellipse(0,253,157,10,0,0,7);ctx.fill()
    for(const [id,key] of [...pieces].sort((a,b)=>a[2]-b[2])){
      const point=q[id],map=textures[key]
      ctx.save();ctx.translate(point.x,point.y);ctx.rotate(point.a*rad)
      ctx.globalAlpha=.94
      ctx.drawImage(map.lit,...map.box)
      if(id!=='body'){
        ctx.fillStyle='#391609';ctx.beginPath();ctx.arc(0,0,4,0,7);ctx.fill()
      }
      ctx.restore()
    }
    ctx.restore()
  }
  ctx.restore()
  theatre(ctx,w,height)
}
