// Visibility sampling in parallel projection. Store one occlusion byte per
// vertex. Repeated pieces use the mean across their placements.
import * as T from 'three'
import { createRaft } from './raft.js'
import { writeFile } from 'node:fs/promises'
const {root}=createRaft()
root.updateMatrixWorld(true)
const layers=new Map(),meshes=[]
let count=0,offset=0
root.traverse(o=>{
  if(!o.isMesh)return
  const g=o.geometry,n=g.attributes.position.count
  if(!layers.has(g)){
    layers.set(g,offset)
    offset+=n
  }
  meshes.push({g,base:count,world:o.matrixWorld,n})
  count+=n
})
const arr=()=>new Float32Array(count)
const x=arr(),y=arr(),z=arr(),nx=arr(),ny=arr(),nz=arr()
const sum=new Float32Array(offset),weights=new Float32Array(offset)
const sizes=new Uint32Array(count),indices=[]
for(const {g,base,world,n} of meshes){
  const nm=new T.Matrix3().getNormalMatrix(world)
  const {position,normal}=g.attributes
  for(let k=0;k<n;k++){
    const i=base+k
    const p=new T.Vector3().fromBufferAttribute(position,k).applyMatrix4(world)
    const e=new T.Vector3().fromBufferAttribute(normal,k).applyMatrix3(nm).normalize()
    x[i]=p.x;y[i]=p.y;z[i]=p.z; nx[i]=e.x;ny[i]=e.y;nz[i]=e.z
    sizes[i]=layers.get(g)+k
  }
  for(let v of g.index.array)indices.push(v+base)
}
const index=new Uint32Array(indices)
const size=1536,scale=size/3.7,U=arr(),V=arr(),D=arr(),buffer=new Float32Array(size**2)
function sample(i,total){
  const phi=i*2.399963,el=Math.asin(2*(i+.5)/total-1)
  const ray=new T.Vector3(Math.sin(phi)*Math.cos(el),Math.sin(el),Math.cos(phi)*Math.cos(el))
  const right=ray.clone().cross(new T.Vector3(0,1,0)).normalize()
  const up=ray.clone().cross(right)
  for(let k=0;k<count;k++){
    U[k]=(right.x*x[k]+right.y*y[k]+right.z*z[k])*scale+size/2
    V[k]=(up.x*x[k]+up.y*y[k]+up.z*z[k])*scale+size/2
    D[k]=ray.x*x[k]+ray.y*y[k]+ray.z*z[k]
  }
  buffer.fill(-10)
  for(let k=0;k<index.length;k+=3){
    const a=index[k],b=index[k+1],c=index[k+2]
    const ax=U[a],ay=V[a],bx=U[b],by=V[b],cx=U[c],cy=V[c]
    const det=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay)
    if(det<=.0001)continue
    const lowX=Math.ceil(Math.min(ax,bx,cx)),highX=Math.floor(Math.max(ax,bx,cx))
    const lowY=Math.ceil(Math.min(ay,by,cy)),highY=Math.floor(Math.max(ay,by,cy))
    const ux=(cy-ay)/det,uy=(ax-cx)/det,vx=(ay-by)/det,vy=(bx-ax)/det
    const d=D[a],db=D[b]-d,dc=D[c]-d
    for(let yy=lowY;yy<=highY;yy++){
      let u=(lowX-ax)*ux+(yy-ay)*uy,v=(lowX-ax)*vx+(yy-ay)*vy
      for(let xx=lowX;xx<=highX;xx++,u+=ux,v+=vx){
        if(u<0||v<0||u+v>1)continue
        const loc=yy*size+xx
        buffer[loc]=Math.max(buffer[loc],d+db*u+dc*v)
      }
    }
  }
  for(let k=0;k<count;k++){
    const dot=ray.x*nx[k]+ray.y*ny[k]+ray.z*nz[k]
    if(dot<.06)continue
    const id=sizes[k]
    const delta=buffer[Math.round(V[k])*size+Math.round(U[k])]-D[k]
    weights[id]+=dot
    if(delta>.00245/dot)sum[id]+=dot*(.46+.54*Math.exp(-delta*6))
  }
}
for(let i=0;i<72;i++)sample(i,72)
const result=new Uint8Array(offset)
for(let i=0;i<offset;i++)result[i]=Math.round(255*(1-Math.min(.75,1.02*sum[i]/(weights[i]||1))))
await writeFile(new URL('./textures/contact.bin',import.meta.url),result)
console.log('Baked contact shading',offset)
