import {base,partsInfo,pieces,pose} from './rig.js'

const $=s=>document.querySelector(s)
const order=['body','head','farLeg','farKnee','farFoot','nearLeg','nearKnee','nearFoot','skirt','farArm','farElbow','farHand','nearArm','nearElbow','nearHand']
const names={upper:'上臂',lower:'前臂',hand:'手掌',thigh:'大腿',shin:'小腿',boot:'靴子'}
export function assembly(canvas,maps,refresh,finish){
  const ctx=canvas.getContext('2d'),tray=$('#tray')
  const q=pose(base),tiles=new Map()
  const parts=pieces.map(([id,key,z])=>{
    const map=maps[key],point=q[id]
    const m=new DOMMatrix().translate(point.x,point.y).rotate(point.a)
    const [x,y,w,h]=map.box
    const center=new DOMPoint(x+w/2,y+h/2).matrixTransform(m)
    const name=names[key]?(id.startsWith('near')?'前层':'后层')+names[key]:partsInfo[key][0].split('与')[0]
    return {id,key,z,name,map,m,center}
  }).sort((a,b)=>a.z-b.z)
  const find=id=>parts.find(o=>o.id===id)
  let placed=[],active,drag,view,hint=false
  const current=()=>find(active)
  function update(message){
    const done=placed.length===order.length
    $('#assembled').textContent=placed.length+' / '+order.length
    $('#undo').disabled=!placed.length
    $('#assist').hidden=done
    $('#finish').hidden=!done
    $('#assembly-name').textContent=message||(done?'缀合完成，可以操偶了':current().name)
    for(const [id,tile] of tiles){
      tile.disabled=placed.includes(id)
      tile.setAttribute('aria-pressed',String(active===id))
    }
    refresh()
  }
  function choose(id,scroll=false){
    active=id;hint=false;drag=null;update()
    if(scroll&&id){
      const tile=tiles.get(id)
      tray.scrollLeft=tile.offsetLeft-tray.clientWidth/2+tile.offsetWidth/2
    }
  }
  function reset(){
    placed=[];choose('body',true);tray.scrollLeft=0
  }
  function place(){
    if(!active)return
    placed.push(active)
    choose(order.find(id=>!placed.includes(id)),true)
    if(!active)$('#finish').focus({preventScroll:true})
  }
  function coord(e){
    const r=canvas.getBoundingClientRect()
    return new DOMPoint((e.clientX-r.x)*canvas.width/r.width,(e.clientY-r.y)*canvas.height/r.height).matrixTransform(view.inverse())
  }
  function drop(p){
    if(!active)return
    const obj=current(),local=p.matrixTransform(obj.m.inverse()),[x,y,w,h]=obj.map.box
    const u=Math.floor(local.x-x),v=Math.floor(local.y-y)
    const inside=u>=0&&v>=0&&u<w&&v<h&&obj.map.alpha[v*w+u]>70
    const d=Math.hypot(p.x-obj.center.x,p.y-obj.center.y)
    drag=null
    if(inside||d<Math.max(37,18*canvas.width/canvas.clientWidth/view.a))place()
    else{hint=true;update('请对准红圈 · '+obj.name)}
  }
  // The decoded textures are still drawable, but their blob URLs have already
  // been revoked. Give each tray thumbnail its own small, reusable source.
  const previews=new Map()
  for(const id of order){
    const part=find(id),button=document.createElement('button')
    const texture=part.map.map
    if(!previews.has(texture)){
      const sample=document.createElement('canvas')
      const scale=144/Math.max(texture.width,texture.height)
      sample.width=Math.round(texture.width*scale)
      sample.height=Math.round(texture.height*scale)
      sample.getContext('2d').drawImage(texture,0,0,sample.width,sample.height)
      previews.set(texture,sample.toDataURL())
    }
    const img=new Image()
    img.src=previews.get(texture)
    img.alt='';img.draggable=false
    button.dataset.piece=id;button.title=part.name;button.append(img,part.name)
    button.onclick=()=>{if(!button.disabled&&active!==id)choose(id)}
    button.onpointerdown=e=>{
      if(!view||button.disabled||e.button!==0)return
      choose(id)
      button.setPointerCapture(e.pointerId)
      drag={id:e.pointerId,startY:e.clientY}
    }
    button.onpointermove=e=>{
      if(!drag||e.pointerId!==drag.id)return
      if(drag.point||Math.abs(e.clientY-drag.startY)>6){
        drag.point=coord(e);refresh()
      }
    }
    button.onpointerup=e=>{
      if(!drag||drag.id!==e.pointerId)return
      if(drag.point)drop(coord(e))
      else drag=null
    }
    button.onpointercancel=()=>{drag=null;refresh()}
    tiles.set(id,button);tray.append(button)
  }
  $('#undo').onclick=()=>{if(placed.length)choose(placed.pop(),true)}
  $('#restart').onclick=reset
  $('#finish').onclick=finish
  $('#assist').onclick=()=>{hint=true;update('对准红圈，或按回车安装');canvas.focus({preventScroll:true})}
  // Some touch browsers suppress the next synthesized click when a dragged
  // tray button becomes disabled at release. Only accept a tap ending on its
  // original control, and cancel its compatibility click to avoid double undo.
  $('#assembly-bar').addEventListener('touchend',event=>{
    const button=event.target.closest('button')
    if(!button||!event.cancelable||event.touches.length)return
    const {clientX,clientY}=event.changedTouches[0]
    if(button.contains(document.elementFromPoint(clientX,clientY))){
      event.preventDefault()
      button.click()
    }
  },{passive:false})
  function draw(){
    const {width:w,height:h}=canvas,r=w/canvas.clientWidth
    const top=($('#assembly-bar').offsetHeight+9)*r,bottom=(tray.offsetHeight+7)*r
    const k=Math.min(w/668,(h-bottom-top)/755)
    view=new DOMMatrix().translate(w/2-90*k,(h+top-bottom)/2+65*k).scale(k)
    ctx.clearRect(0,0,w,h)
    const render=(obj,mode)=>{
      const {map,m,id}=obj
      ctx.save();ctx.setTransform(view.multiply(m))
      if(mode==='guide'){
        ctx.globalAlpha=.13;ctx.drawImage(map.edge,...map.box)
        ctx.globalAlpha=.6;ctx.strokeStyle='#895029';ctx.lineWidth=1.3*r/k;ctx.stroke(map.outline)
      }else if(mode==='target'){
        ctx.fillStyle='#d8901e61';ctx.fill(map.outline)
        ctx.strokeStyle='#ae3518';ctx.lineWidth=2*r/k;ctx.setLineDash([7*r/k,4*r/k]);ctx.stroke(map.outline)
      }else{
        ctx.drawImage(map.map,...map.box)
        if(id!=='body'){
          ctx.beginPath();ctx.arc(0,0,5.6,0,Math.PI*2)
          ctx.fillStyle='#ffce71';ctx.fill();ctx.strokeStyle='#512309';ctx.lineWidth=2;ctx.stroke()
        }
      }
      ctx.restore()
    }
    for(const part of parts)if(!placed.includes(part.id))render(part,'guide')
    for(const part of parts)if(placed.includes(part.id))render(part,'fixed')
    if(!active)return
    const obj=current()
    render(obj,'target')
    ctx.save();ctx.setTransform(view);ctx.translate(obj.center.x,obj.center.y)
    ctx.strokeStyle='white';ctx.lineWidth=4*r/k;ctx.beginPath()
    ctx.arc(0,0,(hint?16:9)*r/k,0,Math.PI*2);ctx.stroke()
    ctx.strokeStyle='#aa321d';ctx.lineWidth=2*r/k;ctx.stroke()
    ctx.fillStyle='#a9311b';ctx.beginPath();ctx.arc(0,0,3.5*r/k,0,Math.PI*2);ctx.fill()
    ctx.restore()
    if(drag?.point){
      ctx.save()
      const shift=view.translate(drag.point.x-obj.center.x,drag.point.y-obj.center.y)
      ctx.setTransform(shift.multiply(obj.m))
      ctx.globalAlpha=.84;ctx.shadowBlur=7*r;ctx.shadowColor='#46201461';ctx.shadowOffsetY=6*r
      ctx.drawImage(obj.map.map,...obj.map.box);ctx.restore()
    }
  }
  return {reset,draw,tap:e=>{if(view)drop(coord(e))},place}
}
