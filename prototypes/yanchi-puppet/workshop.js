import {pieces,clamp,ease,mix} from './rig.js'

// Arc-length sampling keeps the tool tip at the end of its mark, even on a
// long straight cut or when scrubbing backwards through a partially cut part.
function route(lines){
  let length=0
  const segments=[]
  for(const line of lines){
    for(let i=1;i<line.length;i++){
      const [x,y]=line[i-1],[u,v]=line[i],d=Math.hypot(u-x,v-y)
      if(d)segments.push({x,y,u,v,d,start:length,move:i===1,end:i===line.length-1})
      length+=d
    }
  }
  return {
    length,
    until(fraction,carve=false){
      const stop=fraction*length,path=new Path2D(),closed=new Path2D()
      let tip,loop
      for(const {x,y,u,v,d,start,move,end} of segments){
        if(move){
          path.moveTo(x,y)
          if(carve){loop=new Path2D();loop.moveTo(x,y)}
        }
        const f=clamp((stop-start)/d)
        tip=[mix(x,u,f),mix(y,v,f)]
        path.lineTo(...tip)
        if(f<1)break
        if(carve){
          loop.lineTo(u,v)
          // The last loop is the outside edge of the piece itself.
          if(end&&start+d<length)closed.addPath(loop)
        }
      }
      return {path,tip,closed}
    }
  }
}
export function prepare(map,contours){
  const [x,y,w,h]=map.box
  const lines=contours.map(loop=>[...loop,loop[0]].map(([a,b])=>[x+(a+.5)/3,y+(b+.5)/3]))
  map.trace=route(lines.slice(0,1))
  map.outline=map.trace.until(1).path
  map.cut=route([...lines.slice(1),lines[0]])
  map.holes=map.cut.until(1).path
  // Each brush pass follows the width of this particular cut, leaving holes bare.
  const strokes=[]
  for(let j=0;j<h;j+=11){
    let l=w,r=0
    for(let k=j;k<Math.min(h,j+11);k++)for(let i=0;i<w;i++){
      if(map.alpha[k*w+i]>70){l=Math.min(l,i);r=Math.max(r,i)}
    }
    if(l>r)continue
    const line=[[x+l-3,y+j+5],[x+(l+r)/2,y+j+7],[x+r+3,y+j+5]]
    strokes.push(strokes.length%2?line.reverse():line)
  }
  map.paint=route(strokes)
}
export function schedule(maps,stage){
  const task=['trace','cut','paint'][stage]
  let total=0
  const list=pieces.map(([id,key,,x,y])=>{
    const map=maps[key],path=map[task],start=total
    const weight=300+Math.pow(path.length,.86)
    total+=weight
    return {id,key,map,x,y,path,start,weight}
  })
  return t=>{
    const clock=total*clamp(t)
    const i=list.findIndex(item=>clock<item.start+item.weight)
    const item=list[i===-1?list.length-1:i]
    return {list,item,index:list.indexOf(item),fraction:clamp((clock-item.start)/item.weight)}
  }
}
function shape(c,d,fill,stroke='#7b432a',width=1.3){
  const path=new Path2D(d)
  c.fillStyle=fill;c.fill(path)
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(path)}
}
function gradient(c,x,y,u,v,colors){
  const g=c.createLinearGradient(x,y,u,v)
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
  return g
}
// Separate finger layers wrap around the shaft. Both hands use local coordinates
// measured from their contact point, so the grasp stays attached while turning.
function hand(c,x,y,stage,angle,left=false){
  c.save();c.translate(x,y);c.rotate(angle)
  if(left)c.scale(-1,1)
  const skin=gradient(c,50,-37,94,54,['#fff0d3','#eeb58b','#cc8059','#97583e'])
  const finger=gradient(c,43,-14,69,27,['#f8d2a8','#f6c399','#ca7955'])
  const nail='#ffdebf'
  const cuff=gradient(c,126,2,101,80,['#497873','#235352','#183837'])
  c.lineJoin='round';c.lineCap='round'
  c.shadowColor='#49250b52';c.shadowBlur=8;c.shadowOffsetY=5
  shape(c,'M47 -14 Q60 -35 83 -33 C98 -33 113 -20 132 -8 L177 8 154 77 108 50 Q83 45 66 26 L46 9Z',skin)
  c.shadowColor='transparent'
  shape(c,'M135 -13 Q123 21 103 56 L330 175 388 53Z',cuff,'#173736',2)
  shape(c,'M134 -12 Q122 23 104 56 L113 61 Q135 25 144 -9Z','#c29454','#6a492e')
  shape(c,'M150 -5 Q139 30 119 64 L124 67 Q145 30 155 -3Z','#e6c58a',null)
  if(left){
    shape(c,'M88 -27 Q64 -36 52 -34 L7 -23 Q-8 -17 5 -6 Q9 -4 23 -7 L51 -12 74 -7',skin)
    shape(c,'M63 -13 L9 -2 C-7 1 -5 18 11 17 L55 12 83 15',finger)
    shape(c,'M60 12 L27 22 C13 30 25 41 37 38 L82 28',finger)
    shape(c,'M87 22 Q69 31 55 45 C47 57 58 67 71 57 L107 35',skin)
    shape(c,'M4 2Q-4 9 7 13L17 12L16 1Z',nail,'#b8785a',.8)
    shape(c,'M4 -17Q-1 -13 8 -9L18 -11L16 -20Z',nail,'#b8785a',.8)
  }else{
    shape(c,'M88 33 L81 47 Q76 55 67 48 L53 36 Q43 23 55 19 L77 27',finger)
    shape(c,'M78 26 L65 39 Q58 43 50 35 L40 24 Q34 15 43 10 L61 12',finger)
    shape(c,'M66 15 Q55 30 43 26 L27 14 Q16 3 31 -5 L54 -9',finger)
    c.save();c.rotate(-.78)
    const tool=gradient(c,30,-5,30,6,['#361809','#c8782a','#f4c471','#61310f'])
    shape(c,'M18 -4L181 -5Q189 0 181 5L18 4Z',tool,'#402116')
    shape(c,'M15 -4L32 -4V4H15Z',gradient(c,0,-4,0,4,['#56472e','#ecce90','#4d341a']))
    shape(c,stage===1?'M0 0L14 -6 21 -4V4L8 5Z':'M0 0Q8 -6 17 -4V4Q8 7 0 0Z',
      stage===1?'#e1ded1':stage===2?'#ad3115':'#322018','#50291a',.8)
    c.restore()
    shape(c,'M103 -23 Q80 -42 63 -42 L37 -34 Q24 -30 25 -19 Q27 -10 38 -13 L59 -20 77 -11',skin)
    shape(c,'M31 -29 Q26 -26 28 -20 Q32 -14 38 -18 L43 -24 39 -30Z',nail,'#b67153',.9)
    shape(c,'M101 8 Q79 -10 58 -8 L36 -9 C22 -10 20 3 28 9 Q37 17 52 16 L75 25',finger)
    shape(c,'M27 -3 Q24 4 32 8 L41 7 43 -3 Q36 -7 27 -3Z',nail,'#b9765a',.9)
    shape(c,'M55 -6Q51 0 55 7 M58 -5Q55 0 58 4 M60 -36Q62 -31 60 -27 M91 28Q98 27 103 19','transparent','#af6748',.9)
  }
  c.restore()
}
function stroke(c,path,color,width){
  c.strokeStyle=color;c.lineWidth=width;c.stroke(path)
}
export function workshop(c,maps,hide){
  const stages=[0,1,2].map(i=>schedule(maps,i))
  const table=document.createElement('canvas')
  table.width=1640;table.height=1520
  const b=table.getContext('2d')
  b.translate(820,760);b.scale(2,2);hide(b,1)
  const brush=document.createElement('canvas')
  brush.width=780;brush.height=1100
  const ink=brush.getContext('2d')
  return (stage,progress,projection)=>{
    const {list,item,index,fraction}=stages[stage](progress)
    const local=clamp(fraction/.87),active=progress<1
    const {path,tip,closed}=item.path.until(local,stage===1)
    c.save();c.setTransform(projection)
    c.lineCap=c.lineJoin='round'
    if(stage<2){
      c.save()
      if(stage===1)c.globalAlpha=1-ease((progress-.9)/.1)
      c.drawImage(table,-410,-380,820,760);c.restore()
    }
    for(const [i,{map,x,y}] of list.entries()){
      if(stage===0&&i>index)break
      c.save();c.translate(x,y)
      const here=i===index&&active
      const done=i<index||!active||here&&local===1
      if(stage===0){
        stroke(c,done?map.outline:path,'#572813',1.85)
      }else if(stage===1){
        stroke(c,map.outline,'#764123',1.5)
        if(done){
          c.globalCompositeOperation='destination-out'
          c.fill(map.outline);c.globalCompositeOperation='source-over'
          c.drawImage(map.raw,...map.box)
          stroke(c,map.holes,'#663314',1)
        }else if(here){
          c.save();c.clip(map.outline)
          c.globalCompositeOperation='destination-out'
          c.fill(closed)
          stroke(c,path,'black',2.6)
          c.restore()
          stroke(c,path,'#562607',1.3)
        }
      }else{
        c.drawImage(done?map.map:map.raw,...map.box)
        if(here&&!done){
          const [a,b,w,h]=map.box
          ink.resetTransform();ink.clearRect(0,0,brush.width,brush.height)
          ink.setTransform(3,0,0,3,-3*a,-3*b)
          ink.lineJoin=ink.lineCap='round';stroke(ink,path,'black',17)
          ink.globalCompositeOperation='source-in';ink.drawImage(map.map,...map.box)
          ink.globalCompositeOperation='source-over'
          c.drawImage(brush,0,0,w*3,h*3,...map.box)
        }
      }
      c.restore()
    }
    if(active){
      const next=list[index+1]
      const travel=next?ease((fraction-.87)/.13):0
      const [nx,ny]=next?next.path.until(0).tip:[0,0]
      const tx=mix(item.x+tip[0],(next?.x||0)+nx,travel)
      const ty=mix(item.y+tip[1],(next?.y||0)+ny,travel)
      const anchorOf=({map:{box:[x,y,w,h]},x:cx,y:cy})=>[cx+x+4,cy+y+h*.63]
      const anchor=anchorOf(item)
      const end=next?anchorOf(next):anchor
      c.globalAlpha=1-ease((progress-.992)/.008)
      hand(c,mix(anchor[0],end[0],travel)-10,mix(anchor[1],end[1],travel)+16,stage,-.29,true)
      hand(c,tx,ty,stage,.17*Math.sin(fraction*7)-.07)
    }
    c.restore()
    return {key:item.key,index}
  }
}
