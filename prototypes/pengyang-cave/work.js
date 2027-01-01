// Stages are the same continuous coordinates used by the mesh and timeline.
// A new press starts at the selected operation. Reversing never resets it.
export function startAt(stage,node,direction){
  if(node===null)return stage===4&&direction>0?1:stage
  if(node===0)return 0
  if(stage>node-1&&stage<node)return stage
  return direction<0?node:node-1
}

export const duration=[3.1,3.65,3.5,3.7]
export function advance(stage,direction,seconds){
  const i=direction>0?Math.floor(stage):Math.ceil(stage)-1
  if(i<0||i>=duration.length)return stage
  const limit=direction>0?i+1:i
  return stage+direction*Math.min(Math.abs(limit-stage),seconds/duration[i])
}

export function bindWork(button,node,callbacks){
  let press,timeout
  const holdDelay=300
  const begin=direction=>{
    clearTimeout(timeout)
    press.active=true
    callbacks.start(node,direction)
  }
  button.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||!callbacks.enabled())return
    button.setPointerCapture(e.pointerId)
    press={id:e.pointerId,x:e.clientX,down:e.timeStamp,active:false,moved:false}
    timeout=setTimeout(()=>begin(1),holdDelay)
  }
  button.onpointermove=e=>{
    if(e.pointerId!==press?.id)return
    const dx=e.clientX-press.x
    if(Math.abs(dx)<(press.active?4:8))return
    const direction=Math.sign(dx)
    press.moved=true
    if(!press.active)begin(direction)
    press.x=e.clientX
    callbacks.drag(direction,dx)
  }
  function finish(e){
    if(!press||e&&e.pointerId!==press.id)return
    clearTimeout(timeout)
    // The release can queue behind an expensive render. Use the input
    // timestamps to recognise a brief tap even if the timer ran first.
    const tap=e?.type==='pointerup'&&!press.moved&&(!press.active||e.timeStamp-press.down<holdDelay)
    if(press.active)callbacks.end()
    if(tap)callbacks.tap(node)
    press=null
  }
  button.onpointerup=button.onlostpointercapture=button.onpointercancel=finish
  button.oncontextmenu=e=>e.preventDefault()
  // Mouse/touch taps were handled on release. Keep native keyboard and
  // screen-reader activation, without letting a synthetic click advance twice.
  button.onclick=e=>{if(!e.detail)callbacks.tap(node)}
  return ()=>finish()
}
