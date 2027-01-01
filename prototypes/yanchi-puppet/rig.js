// Each leather cut rotates about its own pin. The y-down frame is also used by
// the pattern maker. Only the glTF writer converts the data to y-up metres.
export const rad=Math.PI/180
export const clamp=(x,l=0,h=1)=>Math.min(h,Math.max(l,x))
export const mix=(a,b,t)=>a+(b-a)*t
export function ease(t){t=clamp(t);return t*t*(3-2*t)}
const blend=(a,b,t)=>a+(b-a-360*Math.round((b-a)/360))*t
export const pieces=[
  // key, pattern, layer depth, layout x/y on the uncut skin, pivot parent
  ['body','body',0,0,244,null],
  ['head','head',-3,-19,-72,'body'],
  ['skirt','skirt',3,-214,192,'body'],
  ['farArm','upper',-6,157,-278,'body'],
  ['farElbow','lower',-9,157,-127,'farArm'],
  ['farHand','weapon',-12,122,38,'farElbow'],
  ['nearArm','upper',6,-292,-278,'body'],
  ['nearElbow','lower',9,-291,-127,'nearArm'],
  ['nearHand','hand',12,-282,62,'nearElbow'],
  ['farLeg','thigh',-6,283,-277,'body'],
  ['farKnee','shin',-9,283,-85,'farLeg'],
  ['farFoot','boot',-12,269,268,'farKnee'],
  ['nearLeg','thigh',-3,-208,-277,'body'],
  ['nearKnee','shin',0,-206,-83,'nearLeg'],
  ['nearFoot','boot',3,251,155,'nearKnee']
]
export const rods=['nearHand','body','farHand']
export const partsInfo={
  head:['头茬','头茬包括侧脸、冠饰和垂下的缨带。拖动头部可以俯仰。'],
  body:['身段与主签','主签连在上身，拖动胸前可带动整个影偶。'],
  weapon:['持械手','手腕和兵器一同转动。拖动手签，控制兵器的方向。'],
  skirt:['下摆','下摆叠在腿片前，遮住髋部的接缝。花纹刻空处可以透光。'],
  upper:['上臂与肩甲','上臂绕肩部的缀点转动，带着肘部一起走。'],
  lower:['前臂','前臂与上臂在肘部缀合。拉动手签，肘部就会随之弯曲。'],
  hand:['手掌与手签','手签接在腕部。拖动手腕，试试抬手和收手。'],
  thigh:['大腿','大腿上端藏在甲裙后，绕髋部摆动。'],
  shin:['小腿','小腿与大腿在膝部相连，屈膝时两片皮料相互叠压。'],
  boot:['翘头靴','靴子可绕踝部转动，拖动靴尖可以给影偶摆出迈步的姿势。']
}
export const base={x:0,y:0,body:-4,head:2,skirt:0,
  nearArm:39,nearElbow:-25,nearHand:-52,farArm:-47,farElbow:-99,farHand:-131,
  nearLeg:19,nearKnee:31,nearFoot:12,farLeg:-31,farKnee:-14,farFoot:-3}
export const actions=['招手','行步','亮相']
export function perform(action,t) {
  const p={...base},v=t*2*Math.PI,s=Math.sin(v),c=Math.cos(v)
  if(action===0){
    Object.assign(p,{body:-5+3*c,head:4+5*s,farArm:-70+6*s,farElbow:-150+18*s,farHand:-123+23*Math.sin(v+.55),
      nearArm:-48+6*s,nearElbow:-158+12*s,nearHand:-164-30*c,y:3*c})
  }else if(action===1){
    const stride=.58
    p.body=-8+2*Math.sin(2*v);p.head=2+s*5
    p.nearArm=31-41*s;p.nearElbow=-25-48*s;p.nearHand=p.nearElbow-12
    p.farArm=-6+48*s;p.farElbow=-77+44*s;p.farHand=-106+18*s
    p.skirt=5*s
    const h=240-12*Math.cos(2*v)
    for(const [side,sign] of [['near',1],['far',-1]]){
      const lift=Math.max(0,sign*c)
      bend(p,side,false,sign*s*stride*183,h-44*lift)
      p[side+'Foot']=23*Math.max(0,-sign*s)*lift-7*sign*s
    }
    p.y=238-h;p.x=34*s
  }else{
    const leap=(1-c)/2
    Object.assign(p,{x:16*s,y:-32*leap,head:-2-9*s,body:-6+10*s,skirt:6*s,
      nearArm:40+57*leap,nearElbow:57+60*leap,nearHand:40+56*leap,
      farArm:-32-72*leap,farElbow:-101-48*leap,farHand:-110-29*leap,
      farLeg:-17-61*leap,farKnee:-9+53*leap,farFoot:12*leap,
      nearLeg:15-14*leap,nearKnee:29-24*leap,nearFoot:4-3*leap})
  }
  return p
}
export function interpolate(a,b,t) {
  const out={}
  for(const k in b)out[k]=k==='x'||k==='y'?mix(a[k],b[k],t):blend(a[k],b[k],t)
  return out
}
export function offset(point,x,y) {
  const a=point.a*rad,c=Math.cos(a),s=Math.sin(a)
  return {x:point.x+c*x-s*y,y:point.y+s*x+c*y}
}
// Two-bone inverse kinematics with fixed segment lengths and one anatomical bend direction.
export function bend(p,side,arm,dx,dy) {
  const l=arm?94:125,m=arm?98:119
  const d=clamp(Math.hypot(dx,dy),arm?35:69,l+m-.05)
  const angle=Math.atan2(-dx,dy)/rad
  const sign=arm&&side==='far'?-1:1
  const a=angle-sign*Math.acos(clamp((l*l+d*d-m*m)/(2*l*d),-1,1))/rad
  const b=angle+sign*Math.acos(clamp((m*m+d*d-l*l)/(2*m*d),-1,1))/rad
  p[side+(arm?'Arm':'Leg')]=a
  p[side+(arm?'Elbow':'Knee')]=b
  if(arm)p[side+'Hand']=b+9
}
export function pose(p,assembled=1) {
  const result={}
  const root={x:p.x,y:p.y,a:p.body}
  result.body=root
  result.head={...offset(root,6,-173),a:p.head}
  result.skirt={...offset(root,0,0),a:p.skirt}
  for(const [side,sign] of [['near',-1],['far',1]]){
    const place=(id,pt)=>result[side+id]={...pt,a:p[side+id]}
    const arm=place('Arm',offset(root,sign*32,-137))
    const elbow=place('Elbow',offset(arm,0,94))
    place('Hand',offset(elbow,0,98))
    const leg=place('Leg',offset(root,sign*16,-3))
    const knee=place('Knee',offset(leg,0,125))
    place('Foot',offset(knee,0,119))
  }
  pieces.forEach(([key,type,z,x,y],i)=>{
    const a=result[key],t=ease(assembled*1.34-i*.024)
    a.x=mix(x,a.x,t);a.y=mix(y,a.y,t)
    a.z=z*t+Math.sin(t*Math.PI)*(z<0?-55:55)
    a.a=blend(0,a.a,t)
  })
  return result
}
export function stick(key,q) {
  const main=key==='body',p=q[key],s=key==='farHand'?1:-1
  const tip=main?offset(p,9,-93):p
  const a=main?.115:s*-.24
  const length=main?491:435
  const z=main?-24:-37
  return {x:tip.x,y:tip.y,z,a,length,dx:-length*Math.sin(a),dy:length*Math.cos(a)}
}
export const stages=[
  ['选皮描样','刮净、磨薄皮料，把头茬、身段和四肢分开描在皮面上。'],
  ['雕刻镂空','沿轮廓刻下各片，再剔出脸谱与衣纹里的空隙，让灯光穿过去。'],
  ['分片敷彩','在刻好的皮片上分区着色。沿衣纹落笔，留出镂空处，再换下一片。'],
  ['缀合关节','让肩、肘、腕和膝的接点重合，逐一缀牢，留出皮片转动的余量。'],
  ['执签操演','拖动两手或手签，带动手臂。拖动头部、身段与靴子，给影偶摆个姿势。']
]
