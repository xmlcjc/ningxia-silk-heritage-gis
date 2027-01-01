import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { smooth } from './terrain.js'

const unitBox=new T.BoxGeometry()
const tile=new RoundedBoxGeometry(1,1,1,1,.047)
const sphere=new T.SphereGeometry(1,12,8)
const pebble=new T.IcosahedronGeometry(1,0)
const tube=new T.CylinderGeometry(1,1,1,9)
const twig=new T.CylinderGeometry(.66,1,1,6)
const yaxis=new T.Vector3(0,1,0)

export function workshop(){
  const materials=new Map(), moves=[]
  const root=new T.Group()
  root.name='彭阳靠崖式窑洞'
  let seed=1471
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const pick=colors=>colors[Math.floor(rand()*colors.length)]
  function material(map,tint=0xffffff){
    const key=map+'-'+tint
    if(!materials.has(key)){
      const m=new T.MeshStandardMaterial({name:key,color:tint,side:T.DoubleSide,vertexColors:true,roughness:.91})
      m.userData.map=map
      if(map==='paper')m.emissive.set(0x8d6738)
      if(map==='leaves')m.emissive.set(0x573706)
      materials.set(key,m)
    }
    return materials.get(key)
  }

  // Merge small pieces per moving part and per surface. A whole tree, window
  // lattice or course of paving only costs one draw call per material.
  function batch(parent,name,draw){
    const group=new T.Group(), layers=new Map()
    group.name=name
    parent.add(group)
    const p=new T.Vector3(),q=new T.Quaternion(),c=new T.Color()
    const m=new T.Matrix4(),n=new T.Matrix3(),v=new T.Vector3()
    function layer(map){
      if(!layers.has(map))layers.set(map,{pos:[],norm:[],uv:[],col:[],idx:[]})
      return layers.get(map)
    }
    function put(geo,center,size,tint,map='plain',rotation=[0,0,0]){
      const {pos,norm,uv,col,idx}=layer(map),base=pos.length/3
      if(rotation.isQuaternion)q.copy(rotation)
      else q.setFromEuler(new T.Euler(...rotation))
      m.compose(p.set(...center),q,v.set(...size))
      n.getNormalMatrix(m)
      c.set(tint)
      const {position,normal,uv:tex}=geo.attributes
      const ox=rand(),oy=rand()
      for(let i=0;i<position.count;i++){
        v.fromBufferAttribute(position,i).applyMatrix4(m)
        pos.push(v.x,v.y,v.z)
        const {x,y,z}=v
        v.fromBufferAttribute(normal,i).applyMatrix3(n).normalize()
        norm.push(v.x,v.y,v.z)
        const t=Math.abs(v.y)>.61?z:y
        const s=Math.abs(v.x)>.65?z:x
        if(map==='fu')uv.push(tex.getX(i),1-tex.getY(i))
        else if(map==='wood'&&size[1]>size[0])uv.push(t*.68+ox,s*.85+oy)
        else uv.push(s*.7+ox,-t*.8+oy)
        col.push(c.r,c.g,c.b)
      }
      if(geo.index)for(const j of geo.index.array)idx.push(base+j)
      else for(let j=0;j<position.count;j++)idx.push(base+j)
    }
    const box=(at,size,color,map='wood',rot,bevel=false)=>put(bevel?tile:unitBox,at,size,color,map,rot)
    function rod(a,b,r,color,map='wood',taper=false){
      const end=new T.Vector3(...b),start=new T.Vector3(...a)
      const dir=end.clone().sub(start)
      put(taper?twig:tube,start.lerp(end,.5).toArray(),[r,dir.length(),r],color,map,new T.Quaternion().setFromUnitVectors(yaxis,dir.normalize()))
    }
    const round=(at,size,color,map='plain',rot)=>put(sphere,at,size,color,map,rot)
    const gem=(at,size,color,map='plain',rot)=>put(pebble,at,size,color,map,rot)
    const lathe=(at,profile,scale,color,map='plain')=>{
      const geo=new T.LatheGeometry(profile.map(pair=>new T.Vector2(...pair)),24)
      put(geo,at,[scale,scale,scale],color,map)
    }
    function leaf(a,b,d,color){
      const {pos,norm,uv,col,idx}=layer('leaves'),i=pos.length/3
      c.set(color)
      pos.push(...a,...b,...d)
      idx.push(i,i+1,i+2)
      uv.push(0,0,1,0,.5,1)
      norm.push(0,1,0,0,1,0,0,1,0)
      col.push(c.r*.62,c.g*.62,c.b*.62,c.r*.62,c.g*.62,c.b*.62,c.r,c.g,c.b)
    }
    draw({box,rod,round,gem,put,leaf,lathe})
    for(const [map,{pos,norm,uv,col,idx}] of layers){
      const g=new T.BufferGeometry()
      for(const [key,array,d] of [['position',pos,3],['normal',norm,3],['uv',uv,2],['color',col,3]]){
        g.setAttribute(key,new T.Float32BufferAttribute(array,d))
      }
      g.setIndex(idx)
      const mesh=new T.Mesh(g,material(map))
      mesh.name=name
      mesh.receiveShadow=mesh.castShadow=true
      group.add(mesh)
    }
    return group
  }
  // Stage values are continuous. Animations are deterministic when reversed.
  function appear(group,from,span=.13,rise=.36){
    const pivot=new T.Box3().setFromObject(group).getCenter(new T.Vector3())
    for(const mesh of group.children)mesh.position.sub(pivot)
    group.position.add(pivot)
    const y=group.position.y
    moves.push(t=>{
      const u=smooth(from,from+span,t)
      group.visible=u>0
      group.position.y=y+rise*(1-u)
      group.scale.setScalar(.001+.999*u)
    })
    return group
  }
  return {root,batch,material,materials,moves,appear,rand,pick}
}
