import * as T from 'three'

export const R = 1.88, spring = 2.05, length = 6.25, width = 5.4, back = 8.1, yard = 4.9
export const smooth = (a,b,x) => T.MathUtils.smoothstep(x,a,b)
const { sin, cos, PI, max, min, abs } = Math
const mix = T.MathUtils.lerp
const rock = (x,z) => .065*sin(x*3.7+z)*cos(z*2.28-x)+.038*cos(8*x-4*z)+.016*sin(19*x+9*z)
// The shoulder, cross section and gully share one elevation profile. A slight
// crown at the centre gives both outlets an uninterrupted fall to the sides.
export const drainZ = -back*9/68
export function height(x,z,trim=1) {
  const natural=5.07 + .24*sin(.86*x+.4*z)+.13*cos(x*.93-z)+.13*sin(2*x+.3*z)
    + .48*sin(-z*.39)+.07*(-z)+rock(x,z) - .64*smooth(3.7,width,abs(x))
  const shoulder=5.37-.064*abs(x)-.016*x*x
  const trench=1-smooth(.075,.407,abs(z-drainZ))
  const grade=shoulder+.17*max(0,drainZ-z)-.19*trench*trim
    +(.02*cos(x*2.3)+.012*rock(x,z))*(1-trench)
  return mix(grade,natural,smooth(1.52,3.54,-z))
}
const crown = spring + R
const erode = (x,y) => {
  const u=x+.044*sin(x*3+y*1.25)+.019*sin(7*x+2*y)
  return .2*sin(u*3)+.1*sin(11*u)+.046*sin(u*26)+.025*sin(x*48-y*3)+rock(x,y)
}
// A shared surface equation keeps the crown, jambs, plateau and section joined
// as the original sloping bank retreats to a prepared cliff.
export function front(x,y,trim) {
  const t = min(1,y/height(x,0))
  const side = smooth(2.1,4.95,abs(x))
  const rim = smooth(3.95,4.95,y)
  const rough = erode(x,y)
  const raw = (3.55+.36*cos(x*1.14)+.74*rough)*(1-t)**.81
  const face = (1-t)*side*(.68+.55*sin(x*2)) + rough*(.09+.68*side+.55*rim)
  const lip=smooth(R,R+.4,Math.hypot(x,max(0,y-spring)))
  return mix(raw,face*lip,trim) * (1-t**8)
}

// Parametric grids reuse their buffers throughout the excavation.
function surface(parent, material, name, nx, ny, reverse, sample) {
  const n=(nx+1)*(ny+1), geometry=new T.BufferGeometry(), index=[]
  const attribute=(size,key)=>{
    const a=new T.BufferAttribute(new Float32Array(size*n),size)
    geometry.setAttribute(key,a)
    return a
  }
  const xyz=attribute(3,'position'), uv=attribute(2,'uv'), color=attribute(3,'color')
  for(let j=0;j<ny;j++) for(let i=0;i<nx;i++){
    const a=j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1
    index.push(...(reverse?[a,c,b,b,c,d]:[a,b,c,b,d,c]))
  }
  geometry.setIndex(index)
  const mesh=new T.Mesh(geometry,material)
  mesh.name=name
  mesh.castShadow=mesh.receiveShadow=true
  parent.add(mesh)
  const update=()=>{
    let k=0
    for(let j=0;j<=ny;j++) for(let i=0;i<=nx;i++){
      const [x,y,z,s,t,value=1]=sample(i/nx,j/ny)
      xyz.setXYZ(k,x,y,z)
      color.setXYZ(k,value,value,value)
      uv.setXY(k++,s,-t)
    }
    xyz.needsUpdate=uv.needsUpdate=color.needsUpdate=true
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
    geometry.computeBoundingBox()
  }
  update.geometry=geometry
  return update
}

// Closed, battered earth parapet. Each half has an end face at the section
// plane, including when the wall is only part way through construction.
function parapet(shell,side,material){
  const soil=material('loess',0xdda169)
  const profile=[[-.10,-.036],[-.14,.21],[-.17,.22],[-.18,.24],[-.198,.45],
    [-.211,.462],[-.219,.485],[-.236,.616],[-.271,.646],[-.377,.663],
    [-.49,.644],[-.54,.598],[-.636,-.036]]
  const last=profile.length-1
  let rise
  function point(u,j){
    const x=side*width*u,[z,h]=profile[j]
    const d=.029*sin(2*x)+.016*cos(6*x)+.012*sin(13*x+j*.16)
    const y=height(x,-.39)+h*rise*(1+.042*sin(2.9*x)+.02*rock(x,j))-.01
    const shade=j===1||j===4?.68:j===0?.51:j>6?1:.89
    return [x,y,z+d,x*.6,y*.65-z,shade]
  }
  const wall=surface(shell,soil,'崖畔挡水土墙',64,last,side<0,(u,v)=>point(u,Math.round(v*last)))
  const faces=[0,1].map(edge=>surface(shell,soil,'崖畔挡水土墙',last,1,(edge===1)===(side>0),(u,v)=>{
    const [,y,z]=point(edge,Math.round(u*last))
    const base=height(side*width*edge,-.39)-.01
    return [side*width*edge,mix(base,y,v),mix(-.38,z,v),z,y,.83]
  }))
  const parts=shell.children.slice(-3)
  return trim=>{
    const next=smooth(.55,1,trim)
    if(next===rise)return
    rise=next
    parts.forEach(m=>m.visible=rise>0)
    if(rise>0){wall();faces.forEach(update=>update())}
  }
}

export function terrain(root,material) {
  let trim=1, depth=length
  const halves=[], cliffs=[], tunnels=[], caps=[], walls=[]
  const face=(x,y)=>front(x,y,trim)
  const ao=(y)=>.52+.48*smooth(0,.65,y)
  const shade=(x,y)=>ao(y)*(.92+.07*sin(y*2.4+x*.57)+.06*sin(x*11+y))
  const lining=(z,y)=>ao(y)*(.5+.36*Math.exp(z*.75))
  // The radius remains constant along the chamber. The end wall is translated
  // into the hill, leaving an actual opening under continuous earthen cover.
  for(const side of [-1,1]){
    const half=new T.Group()
    root.add(half)
    half.name=side<0?'左侧黄土崖体':'右侧黄土崖体'
    const shell=new T.Group(), hollow=new T.Group()
    half.add(shell,hollow)
    halves.push({half,shell,hollow})
    const soil=material('loess',0xffc486)
    const cliff=material('loess',0xfbc184)
    const earth=material('cut',0xe6aa74)
    const inside=material('loess',0xffda9e)
    const add=(part,m,n,nx,ny,flip,fn)=>surface(part,m,n,nx,ny,flip!==(side<0),fn)
    const bank=(x,y)=>[x,y,face(x,y),x/3.5,y/3.5,shade(x,y)]
    cliffs.push(add(shell,cliff,'黄土崖面',48,22,false,(u,v)=>bank(side*mix(R,width,u),v*spring)))
    // Square outer contour and semicircular inner contour, with matching samples
    // on each of the four terrain edges.
    cliffs.push(add(shell,cliff,'黄土崖面',96,31,true,(u,v)=>{
      const a=u*PI*.5, x=side*width*min(1,2*(1-u))
      const top=mix(spring,height(x,0),min(1,2*u))
      return bank(mix(side*R*cos(a),x,v),mix(spring+R*sin(a),top,v))
    }))
    for(const [from,to,name] of [[0,6,'塬顶'],[6,12,'崖顶排水沟'],[12,68,'塬顶']]){
      const top=add(shell,soil,name,48,to-from,false,(u,v)=>{
        const x=side*u*width,z=-mix(from,to,v)*back/68,h=height(x,z,trim)
        const bed=1-smooth(.075,.407,abs(z-drainZ))
        return [x,h,z,x/3,z/3,.74+.11*sin(x*2+z)+.06*cos(x-z)-.29*bed]
      })
      if(from<12)cliffs.push(top)
      else top()
    }
    walls.push(parapet(shell,side,material))
    // X and Z edges of the specimen are cut faces, with horizontal silt bands.
    add(shell,earth,'黄土剖层',48,22,true,(u,v)=>{
      const x=side*width*u,y=v*height(x,-back)
      return [x,y,-back,x/5,y/5,.88]
    })()
    for(let band=0;band<2;band++){
      cliffs.push(add(shell,earth,'黄土剖层',68,band?48:22,false,(u,v)=>{
        const x=width*side
        const y=band?mix(spring,height(x,-back*u,trim),v):v*spring
        const z=mix(face(x,y),-back,u)
        return [x,y,z,z/5,y/5,.9]
      }))
    }
    function throat(x,y,v) {
      const z=-depth*v
      const s=y<=spring?y:spring+R*Math.acos(Math.min(abs(x/R),1))
      return [x,y,z,z/3,s/3,lining(z,y)]
    }
    tunnels.push(add(hollow,inside,'窑壁',12,24,false,(u,v)=>throat(side*R,spring*u,v)))
    tunnels.push(add(hollow,inside,'窑拱',48,24,false,(u,v)=>{
      const a=u*PI*.5
      return throat(side*R*cos(a),spring+R*sin(a),v)
    }))
    const end=(x,y)=>{
      const d=max(0,R-Math.hypot(x,max(0,y-spring)))
      const z=face(x,y)-depth+smooth(.02,.44,depth)*smooth(0,.45,d)*(.16+.42*rock(x,y))
      const tint=mix(shade(x,y),(.68+.32*smooth(0,.45,d))*lining(z,y),smooth(0,1.6,depth))
      return [x,y,z,x/3.5,y/3.5,tint]
    }
    tunnels.push(add(hollow,cliff,'窑底后壁',24,20,false,(u,v)=>end(side*R*u,v*spring)))
    tunnels.push(add(hollow,cliff,'窑底后壁',48,18,true,(u,v)=>{
      const a=u*PI*.5
      return end(side*R*cos(a)*v,spring+R*sin(a)*v)
    }))
    // Before excavation the earthen end wall spans the mouth of the arch.
    // It meets the sloping bank along the full outline.
    const base=material('cut',0xe5aa73)
    add(half,base,'黄土地基',65,6,false,(u,v)=>{
      const x=u*side*width,y=-.92*(1-v)
      return [x,y,yard,x/5,y/5, .86+.12*v]
    })()
    add(half,base,'黄土地基',65,6,true,(u,v)=>{
      const x=u*side*width,y=-.92*(1-v)
      return [x,y,-back,x/5,y/5,.77+.17*v]
    })()
    add(half,base,'黄土地基',80,6,false,(u,v)=>{
      const z=mix(yard,-back,u),y=-.92*(1-v)
      return [side*width,y,z,z/5,y/5,.77+.17*v]
    })()
    add(half,base,'黄土地基',1,1,true,(u,v)=>[side*width*u,-.92,mix(yard,-back,v),u,v,.66])()
    cliffs.push(add(half,soil,'院坪',60,40,false,(u,v)=>{
      const x=side*width*u, z=mix(yard,face(x,0),v)
      return [x,0,z,x/3,z/3,.73+.1*sin(x*3+z)+.06*cos(x-z*2)]
    }))
    tunnels.push(add(hollow,inside,'窑内地面',20,35,false,(u,v)=>{
      const x=side*R*u,z=-depth*v
      return [x,.002,z,x/3,z/3,lining(z,.28)*(.69+.31*smooth(0,.5,R-abs(x)))]
    }))
  }
  // A live longitudinal section is closed even while dragging the depth.
  const cut=new T.Group()
  cut.name='纵剖面'
  root.add(cut)
  const cross=material('cut',0xffcc8b)
  caps.push(surface(cut,cross,'覆土',68,10,false,(u,v)=>{
    const y=mix(crown,height(0,-back*u,trim),v),z=mix(face(0,y),-back,u)
    return [0,y,z,z/5,y/5,.95]
  }))
  caps.push(surface(cut,cross,'后部黄土',16,26,false,(u,v)=>{
    const y=crown*v,z=mix(trim<1?face(0,y):-depth,-back,u)
    return [0,y,z,z/5,y/5,.95]
  }))
  surface(cut,cross,'黄土地基',60,3,false,(u,v)=>{
    const z=mix(yard,-back,u),y=-.92*(1-v)
    return [0,y,z,z/5,y/5,.9]
  })()
  // Precompute the two bank contours once. No erosion sampling is needed
  // per frame when visitors drag through the cliff preparation stage.
  const contours=cliffs.map(update=>{
    const g=update.geometry
    trim=0
    update()
    const raw=g.attributes.position.array.slice(),initialUV=g.attributes.uv.array.slice()
    trim=1
    update()
    const flat=g.attributes.position.array.slice(),finalUV=g.attributes.uv.array.slice()
    return ()=>{
      for(const [attr,a,b] of [[g.attributes.position,raw,flat],[g.attributes.uv,initialUV,finalUV]]){
        for(let i=0;i<a.length;i++)attr.array[i]=mix(a[i],b[i],trim)
        attr.needsUpdate=true
      }
      g.computeVertexNormals()
      g.computeBoundingBox()
      g.computeBoundingSphere()
    }
  })
  let lastTrim,lastDepth
  return {halves,cut,update(t,d){
    trim=t
    depth=d
    if(lastTrim!==trim){
      contours.forEach(f=>f())
      walls.forEach(f=>f(trim))
    }
    if(lastTrim!==trim||lastDepth!==depth){
      tunnels.forEach(f=>f())
      caps.forEach(f=>f())
      lastTrim=trim
      lastDepth=depth
    }
  }}
}
