import {clamp,mix,smooth} from './panel.js'
export const gateStep=7.43
export const at=(p,a,b)=>smooth((p-a)/(b-a))

// The same shot path is used by the scrubber, live model, stills and film.
// Lengths are in the workbench's drawing units, including the camera span.
export function shot(step,ratio,yaw,pitch,zoom){
  const p=step-6
  const wall=at(p,.59,1), entrance=at(p,1.06,1.394), lift=at(p,1.495,2)
  const prepare=at(p,0,.205)
  const tilt=at(p,.13,.405)
  const seat=at(p,.39,.67)
  const far=at(p,1.67,2)
  const look=(a,b,c,d)=>mix(mix(mix(a,b,wall),c,entrance),d,lift)
  const rad=look(1480,2040,5260,41300)
  const h=look(mix(790,1040,tilt),3320,7460,18500)
  const w=look(mix(1088,1680,tilt),3980,9460,20900)
  const angle=look(mix(-.246,-.664,tilt),-.058,0,-.674)
  const elevation=look(mix(.295,.159,tilt),.057,.008,.716)
  const distance=1/(mix(1/90000,1/rad,prepare))
  const extrusion=392*(1-seat)
  return {
    visibility:at(p,.18,.383),wall,entrance,lift,seat,extrusion,
    span:Math.max(w/ratio,h)/zoom,
    radius:distance,
    // Offsets allow inspection even while a preset shot is playing.
    yaw:angle+yaw+.246,pitch:Math.max(-.36,Math.min(1.48,elevation+pitch-.295)),
    focus:[-78*tilt*(1-wall),mix(-34*wall,-1130,far),mix(extrusion*(1-.48*tilt)-5,-4610,lift)]
  }
}
export function narratedPose(step){
  const spin=at(step,.05,1.5)
  const arc=at(step,2.08,3.79)
  const finish=at(step,4.23,5.33)
  const settle=at(step,5.36,6)
  return {
    yaw:-.246+.386*spin-.627*arc+.793*finish-.552*settle,
    pitch:.295+.157*(1-spin)-.133*arc+.20*finish-.067*settle,
    zoom:1+.096*at(step,1.98,2.8)*(1-at(step,4.44,5.15))
  }
}
export function tilePose(id,step,explode=0){
  const row=Math.floor(id/3)-1,col=id%3-1
  const reveal=at(step,5,5.33)
  const apart=Math.max(explode,(1-at(step,5.754,6))*reveal)
  const order=[4,0,5,1,0,2,6,3,7]
  const begin=5.075+.056*order[id]
  const arrive=id===4?1:at(step,begin,begin+.272)
  const lift=1-arrive
  return {
    x:col*(300+apart*58+lift*384),y:-row*(200+apart*43+lift*280),
    z:lift*165+apart*(id===4?36:-8*Math.abs(row*col)),lift,
    visible:arrive>0,opacity:at(arrive,0,.28),apart,reveal
  }
}
export function processCaption(step){
  if(step<.265)return ['和泥入模','先把选好的土过筛，加水和成泥。将泥料填进木模，压实四角。','筛土和泥，填满木模']
  if(step<.454)return ['脱模晾坯','刮去多余的泥，提起木模，让砖坯晾干定形。','刮平泥面，提模晾干']
  if(step<.83)return ['入窑焙烧','晾干的砖坯入窑焙烧，出窑冷却后成为坚硬的青砖。','烧成青砖，待它冷却']
  if(step>6&&step<6.65)return ['对准壁心','先看砖雕的厚度，再看影壁中央留出的凹槽。让四边对齐，嵌入壁心。','把砖雕对准影壁凹槽']
  if(step>7&&step<7.5)return ['站在院门口','透过敞开的两扇院门，迎面看到的就是影壁。牡丹砖雕嵌在正中。','从院门望见壁心牡丹']
  return null
}
