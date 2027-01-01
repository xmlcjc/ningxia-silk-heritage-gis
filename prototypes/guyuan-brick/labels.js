import {at} from './motion.js'

// Projected object positions are in normalised viewport coordinates. The labels
// stay upright while their leader lines track the masonry as the camera moves.
export function landmarks(ctx,w,h,marks,step,font=14){
  if(!marks?.wall)return
  const aerial=step>=7.7
  const opacity=aerial?at(step,7.76,7.94):at(step,6.76,6.95)*(1-at(step,7.46,7.57))
  if(!opacity)return
  ctx.save()
  ctx.globalAlpha*=opacity
  ctx.font='600 '+font+'px "Microsoft YaHei",sans-serif'
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  const used=[]
  const margin=font*.65
  function mark(key,name,dx,dy){
    if(!marks[key])return
    const x=marks[key][0]*w,y=marks[key][1]*h
    if(x<4||x>w-4||y<4||y>h-4)return
    const main=key==='wall'
    const width=ctx.measureText(name).width+font*1.6,height=font*2.05
    const left=Math.max(margin,Math.min(w-width-margin,x+w*dx-(dx<0?width:0)))
    const top=Math.max(margin,Math.min(h-height-margin,y+h*dy-height/2))
    if(used.some(([a,b,c,d])=>left+width>a&&left<c&&top+height>b&&top<d))return
    used.push([left-margin,top-margin,left+width+margin,top+height+margin])
    const ex=dx<0?left+width:left,ey=top+height/2
    const red=main?'#a43c24':'#443629'
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.lineTo(ex-Math.sign(dx)*font*.8,ey)
    ctx.lineTo(ex,ey)
    ctx.strokeStyle='#493120a0'
    ctx.lineWidth=font*.2
    ctx.stroke()
    ctx.strokeStyle='#fff7e5'
    ctx.lineWidth=font*.093
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(x,y,font*.28,0,2*Math.PI)
    ctx.fillStyle=red
    ctx.fill()
    ctx.stroke()
    ctx.beginPath()
    ctx.roundRect(left,top,width,height,font*.31)
    ctx.fillStyle=main?red:'#fff9ee'
    ctx.fill()
    ctx.strokeStyle=main?'#ffe1bc':'#997d61'
    ctx.lineWidth=1
    ctx.stroke()
    ctx.fillStyle=main?'#fff9ed':red
    ctx.fillText(name,left+width/2,ey+.5)
  }
  if(aerial){
    mark('wall','影壁',.145,-.176)
    mark('gate','院门',.126,.178)
    mark('hall','正房',-.19,-.178)
    mark('path','石径',-.197,.142)
  }else mark('wall','壁心砖雕',.2-.065*at(step,7.06,7.39),-.18)
  ctx.restore()
}
