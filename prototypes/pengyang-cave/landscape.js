import * as T from 'three'
import { width, back, yard, spring, height, front, smooth } from './terrain.js'
import { workshop } from './pieces.js'

const {sin,cos,abs,max,min,floor,PI,hypot}=Math
const mix=T.MathUtils.lerp
const tint=hex=>new T.Color(hex)

function random(x,z){
  let n=Math.imul(x,1597334677)^Math.imul(z,3812015801)
  n=Math.imul(n^(n>>>15),2246822519)
  return ((n^(n>>>13))>>>0)/4294967296
}
function noise(x,z){
  const i=floor(x),j=floor(z),a=smooth(0,1,x-i),b=smooth(0,1,z-j)
  return mix(mix(random(i,j),random(i+1,j),a),mix(random(i,j+1),random(i+1,j+1),a),b)
}

// The footpath starts at the very last flagstone, then winds down the gully.
export function field(x,z){
  const r=hypot(x,z),u=max(0,z-yard)
  const path=abs(x-2.3*sin(u*.34)*smooth(0,6,u)+.17*u)
  const hill=noise(.032*x+11,z*.032)
  const coarse=noise(x*.153,z*.153),fine=noise(x*1.84,z*1.84)
  const away=smooth(20,52,r)
  const slope=1.5+hill*9+1.2*coarse+sin((x+.2*z)*.115)*1.35+sin(z*.14)*.97
  const shelf=slope/1.13,step=shelf-floor(shelf)
  const hillY=slope+.88*(smooth(.68,.98,step)-step)
  const verge=smooth(0,3,max(abs(x)-width,z-yard,-z-back))
  const local=-.024+verge*((coarse-.5)*.42+(fine-.5)*.077-.052*u)
  const y=mix(local,hillY,away)
  return {y,path,step,coarse,fine,away,hill}
}

const wing=15
// Both shoulders meet the model at the exact cliff outline. Farther from
// the building the cut gives way to untrimmed, rounder folds in the loess.
function ridge(x,z,trim){
  const dx=max(0,abs(x)-width),dz=max(0,-z-back)
  const joint=height(T.MathUtils.clamp(x,-width,width),max(-back,z),trim)
  const blend=smooth(0,2.75,dx+dz)
  const shoulder=4.24+.65*sin(.76*x+z*.25)+.43*cos(.83*z-x*.4)+1.7*noise(x*.22,z*.25)
  const edge=1-smooth(8.5,wing,max(dx,dz))
  return mix(-.54,mix(joint,shoulder,blend),edge)
}
function lip(x){
  const d=abs(x)-width
  return smooth(0,3,d)*(1.15*sin(.81*x)+.53*cos(2.34*x)-.19*d)
}

function grid(group,name,material,n,m,reverse=false){
  const g=new T.BufferGeometry(),faces=[],count=(n+1)*(m+1)
  const attr=(key,size)=>{
    const a=new T.BufferAttribute(new Float32Array(count*size),size)
    g.setAttribute(key,a)
    return a
  }
  const position=attr('position',3),color=attr('color',3),uv=attr('uv',2)
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){
    const a=j*(n+1)+i,b=a+1,c=a+n+1,d=c+1
    faces.push(...(reverse?[a,c,b,b,c,d]:[a,b,c,b,d,c]))
  }
  g.setIndex(faces)
  const mesh=new T.Mesh(g,material)
  mesh.name=name
  mesh.receiveShadow=true
  group.add(mesh)
  return sample=>{
    let k=0
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const [x,y,z,c,s=x/5,t=z/5]=sample(i/n,j/m,i,j)
      position.setXYZ(k,x,y,z)
      uv.setXY(k,s,t)
      color.setXYZ(k++,c.r,c.g,c.b)
    }
    position.needsUpdate=color.needsUpdate=uv.needsUpdate=true
    g.computeVertexNormals()
    g.computeBoundingSphere()
  }
}

function valley(group,soil){
  const axis=[0]
  for(let v=.22;v<160;v+=max(.22,(v-5)*.063))axis.push(v)
  axis.unshift(...axis.slice(1).reverse().map(v=>-v))
  const grass=tint(0x928342),wheat=tint(0xc6a159),clay=tint(0xedbd84),bank=tint(0x705f39)
  const c=new T.Color()
  grid(group,'塬下梯田与土路',soil,axis.length-1,axis.length-1,true)((u,v,i,j)=>{
    const x=axis[i],z=axis[j]
    const {y,path,step,coarse,fine,away,hill}=field(x,z)
    const distance=max(abs(x)-width,z-yard,-z-back)
    c.copy(grass).lerp(wheat,.28+.4*coarse+.32*fine)
    c.lerp(bank,smooth(.6,.81,step)*away*.7)
    c.lerp(clay,.9*(1-smooth(.05,1.6,distance+.7*(fine-.5))))
    const dirt=1-smooth(.78,1.34,path+.29*(fine-.5))
    c.lerp(clay,dirt*smooth(4.4,5.48,z)*(1-away)*.98)
    c.multiplyScalar(.72+fine*.19+coarse*.13+hill*.07)
    return [x,y,z,c,x/6,z/6]
  })
  // Several independent mountain silhouettes ring the viewer. Perspective
  // and haze separate the yellow fields from the cooler distant ridges.
  const colors=[0xad8856,0x8d8062,0x797e70,0x637781,0x537083]
  colors.forEach((hex,i)=>{
    const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,fog:false})
    const base=tint(hex),air=tint(0xd7d3b9)
    grid(group,'远山',material,400,14)((u,v)=>{
      const a=u*2*PI,dx=sin(a),dz=cos(a)
      const r=65+i*53+v*39
      const h=.066+.023*i+.058*noise(dx*5+11*i,dz*5)
        +.032*sin(a*(8+i)+17*i)+.013*sin(22*a+8*i)+.024*noise(dx*40,dz*40+5*i)
      const y=-4+(r*h+4)*v+1.55*sin(v*PI)*sin(a*30+v*4)
      c.copy(base).lerp(air,.12+i*.132+.18*(1-v))
      c.multiplyScalar(.75+.16*noise(dx*30+v,dz*30)+.085*v)
      return [dx*r,y,dz*r,c]
    })
  })
}

function shoulders(group,soil){
  const tan=tint(0xfbc184),gold=tint(0xc4a151),green=tint(0x868044)
  const c=new T.Color(),moving=[]
  function crown(x,z,offset,trim){
    const y=ridge(x,z,trim)
    const s=noise(x*1.5,z*1.5)
    c.copy(tan).lerp(green,.48*noise(x*.64,z*.74)).lerp(gold,.3*s)
    c.lerp(tan,1-smooth(0,1,offset))
    return [x,y,z+lip(x)*smooth(-back,0,z),c.multiplyScalar(.83+.17*s),x/3,z/3]
  }
  for(const sign of [-1,1]){
    const top=grid(group,'崖畔坡地',soil,60,68,sign<0)
    const face=grid(group,'黄土沟壑',soil,60,70,sign<0)
    moving.push(trim=>{
      top((u,v)=>crown(sign*(width+u*wing),-back*v,u*wing,trim))
      face((u,v,i,j)=>{
        const d=u*wing,x=sign*(width+d),h=ridge(x,0,trim)
        const y0=j<=22?spring*j/22:mix(spring,height(sign*width,0),(j-22)/48)
        const w=smooth(0,3.7,d)
        const y=mix(y0-.035*(1-v),mix(-.55,h,v),w)
        const z0=front(sign*width,y0,trim)
        const raw=(1-v)*(3.4+sin(x*1.6)+.41*sin(6.5*x+y*.25)+.13*sin(15*x))
        c.copy(tan).multiplyScalar(.83+.064*sin(y*3+.4*x)+.07*noise(x*5,y))
        c.lerp(green,w*smooth(.87,1,v)*.47)
        return [x,y,lip(x)+mix(z0,raw,w),c,x/3.5,-y/3.5]
      })
    })
  }
  const end=width+wing
  grid(group,'塬后缓坡',soil,216,50)((u,v,i)=>{
    const x=i<60?-end+wing*i/60:i<=156?width*(i-108)/48:width+wing*(i-156)/60
    return crown(x,-back-v*wing,v*wing,1)
  })
  let last
  return trim=>{
    if(trim===last)return
    for(const update of moving)update(trim)
    last=trim
  }
}

function plants(near,bank,far,soil){
  const kit=workshop(),{batch,rand,pick}=kit
  const ochre=[0xcda241,0xb7912f,0xe0ad30,0x92823a,0x85782c,0xebbd49]
  const twig=0x62452e
  const crown=new T.IcosahedronGeometry(1,0)
  function poplar({rod,put},x,y,z,h,tall=1){
    const drift=h*(rand()-.5)*.15
    const at=t=>[x+t*drift,y+h*t,z+.031*h*sin(4*t)]
    rod(at(-.065),at(.87),.018*h,twig,'plain',true)
    const tint=pick(ochre)
    for(let i=0;i<15;i++){
      const a=i*2.4+.4*rand(),t=.27+i*.04
      const p=at(t),radius=h*(.121-.048*t)*(.6+.6*rand())/tall
      const end=[p[0]+radius*cos(a),p[1]+h*.111,p[2]+radius*sin(a)]
      rod(p,end,h*.006,twig,'plain',true)
      for(let j=0;j<4;j++){
        const k=a+j*2.4,r=radius*(.32+rand()*.44)
        const pos=[end[0]+r*cos(k)*.86,end[1]+h*(rand()*.12-.049),end[2]+r*sin(k)*.94]
        put(crown,pos,[r,h*(.049+rand()*.067),r*.92],rand()<.54?tint:pick(ochre),'plain',[.2,k,.31])
      }
    }
  }
  batch(bank,'塬边秋杨',tools=>{
    for(const [x,z,h] of [[-8.1,-3.5,4.1],[-9.3,-4.3,4.9],[-10.7,-5,3.6],
      [6.5,-4.4,3.8],[7.44,-4.7,5.2],[8.47,-5.4,4.7],[10.3,-6.2,3.2],
      [4.8,-10.5,2.7],[4.15,-11,2.3],[-12,-8,3.4]]){
      poplar(tools,x,ridge(x,z,1)-.19,z+lip(x)*smooth(-back,0,z),h)
    }
  })
  batch(far,'坡间疏林',tools=>{
    for(let i=0;i<23;i++){
      const a=rand()*2*PI,r=32+rand()*33
      for(let j=0;j<3;j++){
        const x=r*sin(a)+j*1.86,z=r*cos(a)+rand()*2
        poplar(tools,x,field(x,z).y-.37,z,3.4+rand()*3.9,.75)
      }
    }
  })
  // Split rails and irregular saplings frame the yard without blocking its entrance.
  batch(near,'柴篱与草丛',({rod,leaf,gem})=>{
    const stalks=[0x826529,0x8f8136,0xc79433,0xd8b85d,0xe2c37a,0xa58540]
    for(const sign of [-1,1]){
      let prev
      for(let i=0;i<12;i++){
        const x=sign*(5.84+i*.2+.09*rand()),z=1.4+i*.63
        const y=field(x,z).y
        const post=[x+.09*rand(),y+.87+rand()*.27,z+.1*rand()]
        rod([x,y-.15,z],post,.048,twig,'wood',true)
        if(prev){
          for(const f of [.36,.71])rod([prev[0],prev[1]+f,prev[2]],[x,y+f,z],.037,0x80532c)
          for(let j=1;j<6;j++){
            const t=j/6,u=mix(prev[0],x,t),v=mix(prev[2],z,t)
            rod([u,y-.14,v],[u+.09*rand(),y+.64+rand()*.31,v+.17*rand()],.012+rand()*.013,pick([0x85522c,0x785029,0xa37143]),'wood',true)
          }
        }
        prev=[x,y,z]
      }
    }
    for(let k=0;k<1500;k++){
      const x=(rand()-.5)*34,z=.9+rand()*17
      if(abs(x)<width&&z<yard)continue
      const {y,path}=field(x,z)
      if(z>yard&&path<1.15||noise(x*.84,z*.61)<.27)continue
      const size=.085+rand()*.34
      if(k%7===0)gem([x,y,z],[size*.49,size*.34,size*.61],pick([0x967050,0x97754c,0xb49b79]),'stone')
      const color=pick(stalks)
      for(let j=0;j<9;j++){
        const a=rand()*6.28,b=rand()*.16,r=size*rand()*.75
        const u=x+cos(a)*b,v=z+sin(a)*b
        leaf([u-.021,y-.048,v],[u+.021,y-.048,v+.008],[u+r*cos(a)+.064,y+size*(.44+rand()*.57),v+r*sin(a)],color)
      }
    }
  })
  // The same local maps as the house keep the distant wood muted.
  for(const mat of kit.materials.values())if(mat.userData.map==='stone'||mat.userData.map==='wood')mat.map=soil.map
}

function skyDome(){
  // A sky in world directions keeps the cloud bank on the horizon as the viewer turns.
  const sky=new T.Mesh(new T.SphereGeometry(460,48,20),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:`
      varying vec3 dir;
      void main(){
        dir=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 dir;
      float hash(vec2 p){
        vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      float noise(vec2 p){
        vec2 f=fract(p),a=floor(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),
                   mix(hash(a+vec2(0,1)),hash(a+vec2(1,1)),f.x),f.y);
      }
      void main(){
        vec3 d=normalize(dir);
        float h=max(0.,d.y);
        float glow=pow(max(0.,dot(d,normalize(vec3(-.87,.21,-.62)))),11.);
        vec3 color=mix(vec3(.99,.815,.59),vec3(.12,.415,.72),smoothstep(.04,.31,h));
        color=mix(color,vec3(.073,.269,.49),smoothstep(.4,1.,h));
        vec2 p=d.xz*vec2(1.35,2.3)/(h+.14);
        float f=.51*noise(p)+.26*noise(p*2.28)+.154*noise(p*5.4)+.076*noise(p*13.3);
        color=mix(color,vec3(1.,.924,.768),smoothstep(.505,.695,f)*.74*smoothstep(.025,.22,h));
        color+=vec3(.31,.161,.056)*glow;
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`
  }))
  sky.name='秋日天空'
  sky.renderOrder=-2
  return sky
}

export function countryside(map){
  const root=new T.Group(),meadow=new T.Group(),bank=new T.Group(),near=new T.Group()
  const sky=skyDome()
  root.name='彭阳秋塬'
  root.add(meadow,bank,sky)
  meadow.add(near)
  const soil=new T.MeshStandardMaterial({map,vertexColors:true,roughness:1,side:T.DoubleSide})
  valley(meadow,soil)
  const setBank=shoulders(bank,soil)
  plants(near,bank,meadow,soil)
  return {root,update(stage,mode,camera){
    const cut=mode==='section'||mode==='glass'
    // A cutaway exposes the footing. Lower the surrounding field, including
    // its vegetation, so no grass or secondary hillside can fill the cut.
    meadow.position.y=cut?-.94:0
    near.visible=!cut
    bank.visible=!cut&&(mode==='inside'||camera.position.z>1.2||camera.position.y>12)
    if(bank.visible)setBank(smooth(0,1,stage))
    sky.position.copy(camera.position)
  }}
}

