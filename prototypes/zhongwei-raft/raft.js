import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const {sin,cos,PI,pow,abs,exp,min,max}=Math, tau=PI*2
const V=(...p)=>new T.Vector3(...p)
const tint=(hex)=>new T.Color(hex)
const geometry=(pos,norm,uv,index,col)=>{
  const g=new T.BufferGeometry()
  for(const [key,list,n] of [['position',pos,3],['normal',norm,3],['uv',uv,2],['color',col,3]])
    if(list) g.setAttribute(key,new T.Float32BufferAttribute(list,n))
  g.setIndex(index)
  if(!norm) g.computeVertexNormals()
  return g
}
function coloured(g,c=0xffffff) {
  const arr=[], C=tint(c)
  for(let k=0;k<g.attributes.position.count;k++)arr.push(C.r,C.g,C.b)
  g.setAttribute('color',new T.Float32BufferAttribute(arr,3))
  return g
}
// Sweep an irregular, closed cross-section along a succession of rings.
// The duplicated UV edge shares the mean surface normal to keep highlights continuous.
function sweep(n,m,fn) {
  const p=[],uv=[],tri=[],c=[]
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
    const [x,y,z,u,v,shade]=fn(i/n,j/m*tau,i,j)
    p.push(x,y,z);uv.push(u,v);c.push(...shade)
    const a=i*(m+1)+j,b=a+m+1
    if(i<n&&j<m) tri.push(a,a+1,b,b,a+1,b+1)
  }
  const g=geometry(p,null,uv,tri,c),N=g.attributes.normal
  for(let i=0;i<=n;i++){
    const a=i*(m+1),b=a+m
    const q=V().fromBufferAttribute(N,a).add(V().fromBufferAttribute(N,b)).normalize()
    for(const k of [a,b])N.setXYZ(k,q.x,q.y,q.z)
  }
  return g
}
function line(points,r,steps=24,sides=7,c=0xffffff,loop=false) {
  const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)),loop)
  const g=new T.TubeGeometry(curve,steps,r,sides,loop)
  const uv=g.attributes.uv
  for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*curve.getLength()/(r*13),uv.getY(i))
  return coloured(g,c)
}
function oval(x,y,z,w,d,r,c=0xffffff,tilt=0){
  const pts=[]
  for(let i=0;i<12;i++){
    const a=i*tau/12
    pts.push([x+w*cos(a),y+tilt*cos(a),z+d*sin(a)])
  }
  return line(pts,r,20,6,c,true)
}
const materials={}
for(const [name,roughness] of [['hide',.46],['wood',.77],['twine',.86]]){
  materials[name]=new T.MeshStandardMaterial({name,roughness,vertexColors:true})
}
// Keep the original draw ranges for the interactive assembly. The exported
// static model retains its merged meshes and shared texture/occlusion data.
const ranges=new WeakMap()
export function partsOf(mesh) { return ranges.get(mesh) }
const mesh=(g,material,name)=>{
  const merged=Array.isArray(g)?mergeGeometries(g):g
  const obj=new T.Mesh(merged,materials[material])
  if(Array.isArray(g)){
    let start=0,first=0
    ranges.set(obj,g.map(part=>{
      const count=part.index.count,n=part.attributes.position.count
      const span={start,first,count,n}
      start+=count
      first+=n
      return span
    }))
  }
  obj.name=name
  obj.castShadow=obj.receiveShadow=true
  return obj
}
const group=(name,parent)=>{
  const obj=new T.Group()
  obj.name=name
  parent?.add(obj)
  return obj
}
function section(profile,t){
  const u=t*(profile.length-1),i=min(profile.length-2,Math.floor(u)),f=u-i
  return profile[i].map((v,k)=>{
    const a=profile[max(0,i-1)][k],b=profile[i+1][k],d=profile[min(profile.length-1,i+2)][k]
    return v+.5*f*(b-a+f*(2*a-5*v+4*b-d+f*(3*(v-b)+d-a)))
  })
}
// A whole inflated hide. Its gathered tail, four tied leg ends and inward-facing
// neck are described separately so that the airbag can be inspected from below.
function makeHide(seed) {
  const parent=group('皮囊')
  const skin=[],cord=[]
  const profile=[
    [-.433,.0005,.0005,.050],[-.426,.026,.023,.049],[-.410,.017,.016,.045],
    [-.39,.046,.04,.027],[-.365,.107,.116,.008],[-.306,.158,.171,.003],
    [-.22,.190,.205,-.002],[-.128,.201,.217,-.004],[-.012,.198,.222,-.008],
    [.096,.187,.214,-.003],[.194,.171,.197,.005],[.267,.14,.154,.022],
    [.32,.103,.102,.049],[.354,.068,.062,.078],[.374,.046,.043,.102],
    [.386,.033,.031,.117],[.401,.053,.045,.129],[.416,.043,.038,.138],[.418,.001,.001,.14]
  ]
  skin.push(sweep(69,48,(t,a)=>{
    const [z,w,h,y]=section(profile,t)
    const end=pow(abs(t*2-1),1.8)
    const ridge=sin(11*a+3*sin(5*t+seed)+.4*sin(a*7+t*14))
    const wrinkles=sin(19*a-8*t+seed)*.36+ridge*.6+.32*cos(31*a+6*t+1.7*sin(3*a))
    const folds=wrinkles*end*.155+.019*sin(3*a+16*t+seed)+.012*sin(6*a-11*t)+.008*sin(23*a+8*t)
    const r=(1+folds)*(1-.055*max(0,sin(a))**8)
    const shade=(.92+.12*wrinkles*end+.03*sin(a*4+t*24)-.21*max(0,sin(a))**4-.09*end)
    return [cos(a)*w*r+.008*sin(t*6+seed),y+sin(a)*h*r,z+.004*sin(3*a+seed)*sin(PI*t),a/tau,t*1.21,[shade,shade,shade]]
  }))
  for(const end of [-1,1]){
    const z=end===1?.385:-.411,y=end===1?.117:.045
    for(let i=-1;i<=1;i++){
      const r=end===1?.038:.021
      const ring=oval(0,0,0,r,r*.94,.004,0xd5b481)
      ring.rotateX(end===1?1.04:1.78).translate(.006*sin(seed+end),y+i*.003*end,z+i*.006)
      cord.push(ring)
    }
  }
  for(const side of [-1,1])for(const end of [-1,1]){
    const f=seed*.89+side*2+end
    const z0=end===1?.216:-.257
    const profile=[
      [.065,.067,.010],[.115,.079,.014],[.151,.065,.028],[.176,.048,.044],
      [.199,.032,.069],[.213,.023,.082],[.221,.021,.091],[.231,.038,.098],
      [.248,.032,.107],[.252,.001,.109]
    ]
    const X=t=>side*(.092+.049*t+.009*sin(4*t+f))
    const Z=q=>z0+end*q
    const H=.96+.044*sin(f)
    skin.push(sweep(19,19,(t,a)=>{
      const [y,w,q]=section(profile,t)
      const r=w*(1+.12*sin(7*a+2*t+f)+.06*sin(4*a-t*6))
      const s=.83+.07*sin(7*a+2*t+f)-.16*exp(-((t-.62)**2)*80)
      return [X(t)+cos(a)*r,y*H+r*sin(a)*.26*end,Z(q)-sin(a)*r*.88,2*a/tau,t*.42,[s,s,s]]
    }))
    const x=X(.61),y=.216*H,z=Z(.086)
    for(let i=0;i<3;i++) cord.push(oval(x,y+(i-1)*.007,z+end*(i-1)*.003,.026,.023,.004,0xedd3a9,.002))
    cord.push(line([[x,y,z+.02],[x+side*.026,y+.004,z+.014],[x+.028*side,y-.007,z+.021],[x+.047*side,y-.028,z+.024]],.004,7,5))
  }
  const skinObj=mesh(skin,'hide','熟制羊皮')
  const color=tint([0xfff1da,0xe6c5ac,0xf5ceb5,0xd5b9ab][seed%4])
  const a=skinObj.geometry.attributes.color
  for(let i=0;i<a.count;i++)a.setXYZ(i,a.getX(i)*color.r,a.getY(i)*color.g,a.getZ(i)*color.b)
  parent.add(skinObj,mesh(cord,'twine','扎口细绳'))
  return parent
}

// Local X follows the tree grain; vary the cut and UV offset from board to board.
function plank(length,thick,width,seed,color){
  const original=new RoundedBoxGeometry(length,thick,width,2,.007)
  // Split long faces to capture slight bowing and the shadow of each binding.
  const pos=[],norm=[],tex=[],idx=[]
  const {position:P,normal:N,uv:UV}=original.attributes
  function vertex(i,j,t){
    const a=V().fromBufferAttribute(P,i).lerp(V().fromBufferAttribute(P,j),t)
    const b=V().fromBufferAttribute(N,i).lerp(V().fromBufferAttribute(N,j),t).normalize()
    if(length>1){
      const d=a.x/length
      a.z+=.0033*sin(8*d+seed)+.0011*sin(21*d+seed*6)
      a.y+=.0016*cos(12*d+seed*3)
    }
    pos.push(...a.toArray());norm.push(...b.toArray())
    tex.push(UV.getX(i),UV.getY(i))
    return pos.length/3-1
  }
  for(let i=0;i<P.count;i+=3){
    const a=[i,i+1,i+2]
    if(length>1&&Math.max(...a.map(j=>P.getX(j)))-Math.min(...a.map(j=>P.getX(j)))>length*.85){
      for(let k=0;k<3&&abs(P.getX(a[1])-P.getX(a[2]))>.04;k++)a.push(a.shift())
      let prev=vertex(a[0],a[0],0),next=prev
      for(let j=1;j<=55;j++){
        const u=vertex(a[0],a[1],j/55),v=vertex(a[0],a[2],j/55)
        idx.push(prev,u,v)
        if(j>1)idx.push(prev,v,next)
        prev=u;next=v
      }
    }else idx.push(...a.map(j=>vertex(j,j,0)))
  }
  const g=mergeVertices(geometry(pos,norm,tex,idx))
  const {position:p,normal:n,uv}=g.attributes
  const col=[]
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const v=abs(n.getY(i))>abs(n.getZ(i))?z:y+width*.5
    uv.setXY(i,x/2.32+seed*.277,(v*.97+y*.06)/.56+seed*.193)
    const k=1+.09*(1-abs(n.getY(i))**5-abs(n.getZ(i))**5)-.12*max(0,-n.getY(i))
    const c=tint(color).multiplyScalar(k)
    col.push(c.r,c.g,c.b)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(col,3))
  return g
}
const rails=[-.91,-.445,0,.445,.91]
const barZ=i=>(i-8)*.154
function frame(root){
  const wood=group('木架',root),base=[],top=[],weave=[]
  for(const [i,x] of rails.entries()){
    base.push(plank(2.57+.02*cos(i),.055,.075,i,0xcca584).rotateY(PI/2).translate(x,.234,0))
  }
  for(let i=0;i<17;i++){
    const z=barZ(i)
    const outer=i===0||i===16
    const w=outer?.114:.091+.006*sin(47*i)
    const color=[0xf9eade,0xffefde,0xf2dbbf,0xf5e4d4,0xe0c7ae][i%5]
    top.push(plank(2.09+.021*sin(93*i),.033,w,i+8,color).translate(.006*sin(i),.278,z))
    for(const x of rails){
      if(abs(x)<.85&&!outer&&i%4!==0)continue
      const tight=outer||abs(x)>.85
      const knot=tight?3:2
      for(let j=0;j<knot;j++){
        const shift=(j-(knot-1)/2)*.0105
        // Cross the upper slat and loop below the longitudinal rail.
        const d=.045,b=w/2+.008
        const pts=[[d+shift,.291,b-.006],[d+shift,.298,b-.02],
          [-d+shift,.298,-b+.02],[-d+shift,.291,-b+.006],[-d,.258,-b],
          [-d,.211,-b],[0,.201,-b+.005],[d,.21,-b],[d,.263,-.012]]
        weave.push(line(pts,.0058,32,6,0xddae75,true).translate(x,0,z))
        if(tight)weave.push(line(pts.map(([a,b,c])=>[a,b,-c]),.0055,32,6,0xe8bd89,true).translate(x,.006,z))
      }
    }
  }
  wood.add(mesh(base,'wood','纵梁'),mesh(top,'wood','横板'),mesh(weave,'twine','交叉绑结'))
  return wood
}
function finish(root) {
  const accessories=group('随筏用具',root),oar=group('木桨',accessories)
  const profile=[
    [-1.133,.001,.001],[-1.13,.072,.012],[-1.104,.102,.014],[-.997,.108,.015],
    [-.82,.101,.018],[-.64,.082,.021],[-.548,.049,.023],[-.483,.024,.023],
    [-.355,.022,.022],[-.021,.021,.021],[.35,.020,.02],[.76,.019,.019],[.99,.02,.02],[1.02,.014,.013],[1.029,.001,.001]
  ]
  const shaft=sweep(85,28,(t,a)=>{
    const [z,w,h]=section(profile,t)
    const x=w*cos(a),y=h*sin(a)*(1+.54*Math.exp(-((x/.021)**2))*(z<-.55?1:0))
    const shade=.77+.13*abs(sin(a))
    const band=z<-.89 && (abs(z+1.014)<.013||abs(z+1.066)<.009)
    const finish=band?.24:.68
    return [x,y,z,z*.54+.2,(x+y*.22)*1.82+.78,[shade*finish,.61*shade*finish,.39*shade*finish]]
  })
  const parts=[shaft,plank(.156,.041,.047,2,0xe6b68f).translate(0,0,1.017)]
  oar.add(mesh(parts,'wood','桨叶和桨柄'))
  const bands=[]
  for(const z of [-.414,.771]) for(let i=0;i<12;i++){
    bands.push(oval(0,0,0,.025,.025,.0039,i===0||i===11?0x92613d:0xf9e0b4).rotateX(PI/2).translate(0,0,z+.007*i))
  }
  oar.add(mesh(bands,'twine','缠柄麻绳'))
  oar.rotation.y=.18
  oar.position.set(-.14,.335,.064)
  const coil=[]
  for(let i=0;i<=420;i++){
    const t=i/420,a=t*tau*7.35,r=.085+t*.145
    coil.push([.55+cos(a)*r,.319+.006*sin(a*2+1.2*t)+.004*sin(a*3),-.55+sin(a)*r*1.22])
  }
  coil.push([.32,.329,-.489],[.309,.338,-.657],[.44,.351,-.760],[.71,.351,-.82],[.85,.341,-.89],[.899,.31,-.94])
  accessories.add(mesh(line(coil,.0102,540,8,0xfde2bb),'twine','盘绳'))
  return accessories
}
export function createRaft(occlusion){
  const root=group('中卫羊皮筏子')
  const skins=group('浑脱 · 五四五',root), lashings=group('系筏绳',root)
  const variants=Array.from({length:4},(_,i)=>makeHide(i))
  const lash=[]
  for(const row of [-1,0,1]){
    const count=row?5:4
    for(let j=0;j<count;j++){
      const i=skins.children.length
      const x=(j-(count-1)*.5)*(row?.433:.465)
      const z=row*.895+(row?.011: .008)*sin(2*i)
      const s=variants[[0,1,3,2,1,2,0,1,3,2,0,3,1,0][i]].clone()
      skins.add(s)
      s.name='浑脱 '+String(i+1).padStart(2,'0')
      const direction=row?-row:(j%2?-1:1)
      s.position.set(x,.001+.003*cos(i),z)
      s.rotation.y=(direction<0?PI:0)+.036*sin(i*4.31)
      const f=abs(x)>.8?1.035:.98+.018*sin(i*3)
      s.scale.set(f*(row?1:1.07),.998+.019*cos(i*7),f)
      s.updateMatrix()
      const q=V(0,.118,.386).applyMatrix4(s.matrix)
      const b=barZ(row?8+row*3:8+direction*2)
      const D=direction
      for(let k=0;k<2;k++){
        const u=k*.015-.008
        const a=q.x+u
        const pts=[[a-.043,q.y,q.z],[a-.044,.186,b+D*.058],
          [a-.025,.266,b+D*.057],[a-.019,.302,b+D*.041],
          [a+.01,.304,b-D*.04],[a+.016,.283,b-D*.055],
          [a+.035,.193,b-D*.046],[a+.04,q.y,q.z],[a,q.y-.039,q.z+D*.012]]
        lash.push(line(pts,.0074,35,7,0xf2ce92,true))
      }
    }
  }
  lashings.add(mesh(lash,'twine','皮囊颈部与横板绑扎'))
  const deck=frame(root),gear=finish(root)
  if(occlusion){
    const seen=new Set()
    let index=0
    root.traverse(o=>{
      if(!o.isMesh||seen.has(o.geometry))return
      seen.add(o.geometry)
      const color=o.geometry.attributes.color
      for(let i=0;i<color.count;i++){
        const factor=occlusion[index++]/255
        color.setXYZ(i,color.getX(i)*factor,color.getY(i)*factor,color.getZ(i)*factor)
      }
    })
    if(index!==occlusion.length)throw Error('Run bake.mjs after changing the geometry.')
  }
  return {root,skins,lashings,deck,gear,materials}
}

