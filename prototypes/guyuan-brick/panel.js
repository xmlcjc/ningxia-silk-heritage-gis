import * as T from 'three'

export const ends = [0, 8, 11.5, 16.5, 21.5, 27, 33, 40, 48]
export const duration = ends.at(-1)
export const clamp = n => Math.max(0, Math.min(1, n))
export const smooth = n => clamp(n) ** 2 * (3 - 2 * clamp(n))
export const mix = (a,b,f) => a+(b-a)*f
export const tiles = [
  ['左上 · 回纹', '沿着折线看，外框的回纹在砖缝两边相接。'],
  ['上中 · 卷枝', '上方两道卷枝向内收，与下方的花茎呼应。'],
  ['右上 · 角花', '角花收住两道回纹，外圈留出一线平边。'],
  ['左中 · 侧花', '侧花比主花浅，花瓣边缘抬起，瓣心略凹。'],
  ['中心 · 牡丹', '花心留得最高，花瓣由外往内层层叠起。侧看能分清起伏。'],
  ['右中 · 叶脉', '叶脉两旁刻入斜线，叶片便有了翻卷的感觉。'],
  ['左下 · 卷草', '枝条绕成卷涡，凿低周围的砖面，枝条就显了出来。'],
  ['下中 · 花茎', '花茎向两侧展开，弧线越过砖缝，连起左右两枝。'],
  ['右下 · 边框', '边线和回纹高低相间，拼合时先对齐平直的外边。']
]
export function progress(seconds) {
  for (let i=1;i<ends.length;i++) {
    if (seconds <= ends[i]) return i-1+clamp((seconds-ends[i-1]-.26)/(ends[i]-ends[i-1]-.26))
  }
  return ends.length-1
}
export function secondsAt(step){
  if(step<=0)return 0
  const i=Math.ceil(step)
  if(i===step)return ends[i]
  return mix(ends[i-1]+.26,ends[i],step-i+1)
}

// Return the cutting order of a point along a back-and-forth chisel pass.
export function sweep(u,v,phase=3) {
  if(phase>3){
    const dx=(u-.5)*3,dy=(.5-v)*2,r=Math.hypot(dx,dy)
    const angle=Math.atan2(dy,dx)/(Math.PI*2)
    const spiral=clamp((Math.round(4*r/1.44-angle)+angle)/4)
    return phase===4?1-spiral:spiral
  }
  const row = Math.min(4,Math.floor(v*5))
  return (row + (row%2 ? 1-u : u))/5
}
export function tip(f,phase=3) {
  if(phase>3){
    const k=phase===4?1-f:f
    const a=k*Math.PI*8
    return [144*k*Math.cos(a),Math.max(-96,Math.min(96,144*k*Math.sin(a)))]
  }
  const p = 5*clamp(f), row = Math.min(4, Math.floor(p))
  return [300*((row%2 ? 1-(p-row) : p-row)-.5), 80-40*row-20*smooth((p-row-.86)/.14)+20*(1-smooth((p-row)/.14))]
}

// Closed brick. Border vertices are duplicated for a crisp corner normal,
// but share the exact changing height of their counterparts on the front.
function block(id, nx, panel, stages, material) {
  const ny=Math.round(nx*2/3), stride=nx+1, count=stride*(ny+1)
  const row=Math.floor(id/3)-1, col=id%3-1
  const perimeter=[]
  for(let i=0;i<nx;i++)perimeter.push(i)
  for(let i=0;i<ny;i++)perimeter.push(i*stride+nx)
  for(let i=nx;i>0;i--)perimeter.push(ny*stride+i)
  for(let i=ny;i>0;i--)perimeter.push(i*stride)
  const n=count+2*perimeter.length+1
  const position=new T.BufferAttribute(new Float32Array(n*3),3)
  const color=new T.BufferAttribute(new Float32Array(n*3),3)
  const uv=new T.BufferAttribute(new Float32Array(n*2),2)
  const indices=[]
  const xsize=298.15, ysize=198.15, back=-49
  const edge=new Float32Array(count)
  const H=[], A=[], ink=new Float32Array(count), order=[3,4,5].map(()=>new Float32Array(count))
  const center = id===4
  const variation=[.93,1.01,.97,1.06,1,.94,1.02,.96,1.04][id]
  const tint=(i,t,b=0)=>color.setXYZ(i,(.82*t+1.39*b)*variation,(.95*t+.41*b)*variation,(t+.105*b)*variation)
  for(let pass=0;pass<(center ? 4 : 1);pass++){
    const h=new Float32Array(count), ao=new Float32Array(count)
    H.push(h)
    A.push(ao)
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const k=j*stride+i,u=i/nx,v=j/ny
      const gx=(1+col+u)/3,gy=(1+row+v)/3
      const fromStages=center && pass!==3
      const src=fromStages?stages:panel
      const x=(fromStages?u:gx)*src.width-.5
      const y=fromStages ? pass*(src.height/4)+v*(src.height/4-1) : gy*src.height-.5
      const l=Math.max(0,Math.floor(x)),t=Math.max(0,Math.floor(y)), r=Math.min(src.width-1,l+1), b=Math.min(src.height-1,t+1)
      const read=c=>{
        const sample=(px,py)=>src.data[(py*src.width+px)*4+c]/255
        const fx=clamp(x-l),fy=clamp(y-t)
        return mix(mix(sample(l,t),sample(r,t),fx),mix(sample(l,b),sample(r,b),fx),fy)
      }
      if(!pass){
        const distance=Math.min(Math.min(u,1-u)*300,Math.min(v,1-v)*200)
        edge[k]=1-smooth(distance/2.3)
        position.setXYZ(k,(u-.5)*xsize,(.5-v)*ysize,0)
        uv.setXY(k,gx,1-gy)
        if(center){
          ink[k]=read(2)
          for(let q=0;q<3;q++)order[q][k]=sweep(u,v,q+3)+.008*Math.sin(v*24+u*16)
        }
        if(j<ny&&i<nx)indices.push(k,k+stride,k+1,k+1,k+stride,k+stride+1)
      }
      // Never replace removed clay, even along stage-image boundaries.
      h[k]=center && !pass ? 38 : read(0)*40-2
      ao[k]=read(1)**1.76
    }
  }
  if(center) for(let i=0;i<count;i++){
    for(let p=2;p>0;p--)H[p][i]=Math.max(H[p][i],H[p+1][i])
  }
  const last=n-1
  position.setXYZ(last,0,0,back)
  uv.setXY(last,.5,.5)
  tint(last,.86)
  perimeter.forEach((k,e)=>{
    const a=count+2*e,b=count+2*((e+1)%perimeter.length)
    const x=position.getX(k), y=position.getY(k)
    position.setXYZ(a,x,y,0)
    position.setXYZ(a+1,x,y,back)
    tint(a,.77)
    tint(a+1,.56)
    uv.setXY(a,.5+x/540+y/750,.36)
    uv.setXY(a+1,.5+x/540+y/750,.53)
    indices.push(a,b,b+1,a,b+1,a+1,last,a+1,b+1)
  })
  const g=new T.BufferGeometry()
  g.setIndex(indices)
  g.setAttribute('position',position)
  g.setAttribute('color',color)
  g.setAttribute('uv',uv)
  g.boundingSphere=new T.Sphere(new T.Vector3(),200)
  const mesh=new T.Mesh(g,material)
  mesh.name=tiles[id][0]
  mesh.userData={id, description:tiles[id][1]}
  mesh.position.set(col*300,-row*200,0)
  function cut(phase,fraction=1,brush=null){
    const p=center ? Math.max(0,phase-2) : 0
    const to=H[p],from=H[Math.max(0,p-1)], target=A[p],start=A[Math.max(0,p-1)]
    for(let k=0;k<count;k++){
      const amount=brush ? brush[k] : fraction>=1 ? 1 : fraction<=0 ? 0 :
        phase<=2 ? smooth((fraction*1.09-(k%stride)/nx)/.09) : smooth((fraction*1.09-order[phase-3][k]+.01)/.1)
      const line=(phase===2 ? amount : phase===3 ? 1-amount : 0)*ink[k]
      const level=mix(start[k],target[k],amount)*(1-.36*edge[k])
      tint(k,level*(1-line*.97),line*.75)
      position.setZ(k,mix(from[k],to[k],amount)-edge[k]*1.95)
    }
    perimeter.forEach((k,e)=>position.setZ(count+2*e,position.getZ(k)))
    position.needsUpdate=true
    color.needsUpdate=true
    g.computeVertexNormals()
  }
  cut(5)
  return {mesh,cut,nx,ny,count,col,row}
}

export function createPanel(data,detail=198) {
  const root=new T.Group()
  root.name='固原砖雕 · 缠枝牡丹'
  root.userData={note:'刻活教学示意。原创纹样与分块，未按实物测绘。'}
  const material = new T.MeshStandardMaterial({name:'青砖',roughness:.94,vertexColors:true})
  if(data.map)material.map=data.map
  const pieces=tiles.map((_,i)=>block(i,i===4?Math.max(detail,252):detail,data.panel,data.stages,material))
  pieces.forEach(p=>root.add(p.mesh))
  return {root,pieces,center:pieces[4]}
}

export function brushAt(mask,center,x,y,radius=37){
  const {nx,ny}=center
  const cx=nx*(x/298.15+.5),cy=ny*(.5-y/198.15)
  const rx=nx*radius/298.15, ry=ny*radius/198.15
  for(let j=Math.max(0,Math.floor(cy-ry));j<=Math.min(ny,cy+ry);j++)
    for(let i=Math.max(0,Math.floor(cx-rx));i<=Math.min(nx,cx+rx);i++){
      const k=j*(nx+1)+i
      mask[k]=Math.max(mask[k],smooth((1-Math.hypot((i-cx)/rx,(j-cy)/ry))/.37))
    }
}



