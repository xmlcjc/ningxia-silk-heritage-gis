import * as T from 'three'

const {sin,cos,exp,PI}=Math
const ease=(a,b,t)=>T.MathUtils.smoothstep(t,a,b)
// These same travelling waves drive the surface mesh and the four samples
// supporting the raft. Coordinates are in the translating camera frame.
const waves=[
  [.051,.43,1.22,1.84,.35],
  [.032,1.71,-.66,1.36,1.9],
  [.017,-2.3,2.8,2.62,.4],
  [.009,4.72,3.41,3.66,1.3]
]
export function waveHeight(x,z,t){
  let h=0
  for(const [a,kx,kz,omega,phase] of waves)h+=a*sin(kx*x+kz*z-omega*t+phase)
  return h
}
export function floatingPose(t,entry=1){
  const x=.19*sin(.61*t)+.072*sin(1.13*t+.8)
  const z=.21*sin(t*.45-1)+.074*sin(.89*t)
  const yaw=.077*sin(.74*t)+.049*cos(.38*t)
  const c=cos(yaw),s=sin(yaw)
  const sample=(u,v)=>waveHeight(x+c*u+s*v,z-s*u+c*v,t)
  const l=sample(-.77,0),r=sample(.77,0),bow=sample(0,.91),aft=sample(0,-.91)
  const heave=(l+r+bow+aft)*.25
  const settle=.041*sin(4.5*PI*entry)*sin(PI*entry)**2
  return {x,z,y:heave+settle,pitch:Math.atan2(aft-bow,1.82),roll:Math.atan2(r-l,1.54),yaw}
}
function noiseMap(){
  let seed=3179
  const data=new Uint8Array(256*256*4)
  for(let i=0;i<data.length;i++){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    data[i]=seed>>>24
  }
  const m=new T.DataTexture(data,256,256)
  m.wrapS=m.wrapT=T.RepeatWrapping
  m.magFilter=T.LinearFilter
  m.minFilter=T.LinearMipmapLinearFilter
  m.generateMipmaps=true
  m.needsUpdate=true
  return m
}
const vertexShader=`
  uniform float clock;
  uniform float waterline;
  varying vec3 wp;
  varying vec3 wn;
  void wave(inout vec3 result, vec2 k, float a, float phase, vec2 p){
    float h = dot(p,k)+phase;
    result += vec3(-k.x*cos(h),sin(h),-k.y*cos(h))*a;
  }
  void main(){
    vec2 p=position.xy;
    vec3 w=vec3(0.);
    ${waves.map(([a,kx,kz,s,p])=>'wave(w,vec2('+kx+','+kz+'),'+a+','+p+'-'+s+'*clock,p);').join('\n')}
    wp=vec3(p.x,waterline+w.y,p.y);
    wn=vec3(w.x,1.,w.z);
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
  }`
const fragmentShader=`
  precision highp float;
  uniform float clock, blend, launch, yaw;
  uniform vec2 raft;
  uniform sampler2D grain;
  varying vec3 wp;
  varying vec3 wn;
  vec4 detail(vec2 p){return texture2D(grain,p/256.);}
  void main(){
    vec2 p=wp.xz;
    vec3 eye=normalize(cameraPosition-wp);
    float dist=distance(cameraPosition,wp);
    float t=clock;
    // Advection with two cross-currents breaks up repeated specular bands.
    vec2 flow=p-vec2(.083*sin(p.y*.6+t*.41),.43*t);
    vec4 base=detail(flow*vec2(.64,1.3));
    vec4 n=detail(flow*vec2(2.65,6.)+base.xy*1.18+vec2(-.34*t,.48*t));
    vec4 rip=detail(flow*vec2(9.,28.)+n.xy*1.5+vec2(.77*t,0.));
    vec4 micro=detail(flow*vec2(31.,80.)+n.zy*2.-vec2(.56*t,.91*t));
    vec2 slopes=(n.xy-.5)*.105+(rip.zw-.5)*.108+(micro.xy-.5)*.049;
    float c=cos(yaw),s=sin(yaw);
    vec2 q=mat2(c,s,-s,c)*(p-raft);
    // Distance to the outer edge of the immersed bags. Their individual
    // contact patches scallop the broken line of surface foam.
    vec2 da=abs(q)-vec2(.845,1.055);
    float hull=length(max(da,vec2(0)))+min(max(da.x,da.y),0.)-.153;
    float tip=q.x-.433*clamp(floor(q.x/.433+.5),-2.,2.);
    float scallop=length(vec2(tip,(abs(q.y)-.91)*.61))-.156;
    float rim=mix(hull,scallop,smoothstep(.94,1.14,abs(q.y)));
    float wakeZ=max(0.,-q.y-.76);
    float flank=abs(q.x)-.99-wakeZ*.24;
    float wake=exp(-abs(flank)*7.8-wakeZ*.63)*smoothstep(.35,1.34,-q.y);
    float swash=exp(-abs(rim)*6.);
    float ring=length(q*vec2(1.,.84))-1.04-launch*1.62;
    float entry=(1.-smoothstep(.12,1.,launch))*exp(-abs(ring)*5.);
    float ridge=sin(rim*35.-t*4.4+base.a*2.)*swash+sin(31.*flank-t*4.)*wake+cos(ring*32.)*entry;
    vec3 normal=normalize(wn+vec3(slopes.x,0.,slopes.y)+vec3(q.x,0.,q.y)*ridge*.065);
    vec3 R=reflect(-eye,normal);
    float fresnel=pow(1.-max(.0,dot(normal,eye)),3.3);
    vec3 silt=mix(vec3(.257,.38,.341),vec3(.67,.535,.255),base.z*.57+n.y*.2);
    vec3 sky=mix(vec3(.99,.835,.59),vec3(.50,.718,.80),smoothstep(.05,.57,R.y));
    float bank=1.-smoothstep(.02,.26,R.y+(.5-n.x)*.12);
    sky=mix(sky,vec3(.51,.45,.283),bank*.69);
    vec3 color=mix(silt,sky,.23+.70*fresnel);
    color+=.052*(n.b-.5)+.027*(rip.g-.5)+.031*wn.x;
    vec3 sun=normalize(vec3(-.843,.34,-.52));
    float sunDot=max(0.,dot(R,sun));
    float glint=pow(sunDot,520.)*.89+pow(sunDot,41.)*.14;
    color+=vec3(1.,.83,.55)*glint;
    float shadow=exp(-max(hull,0.)*3.2)*(.41+.07*n.b);
    color*=1.-shadow;
    vec2 reflected=q-vec2(eye.x,eye.z)*(.24+n.w*.21+rip.g*.1);
    float refl=(1.-smoothstep(.93,1.18,abs(reflected.x)))*(1.-smoothstep(1.2,1.4,abs(reflected.y)));
    color=mix(color,vec3(.32,.18,.093),refl*(.15+.37*fresnel));
    float foam=swash*.71+wake*.72+entry*.89+max(0.,ridge)*.22;
    float froth=smoothstep(.59,1.01,foam*(.13+.88*rip.x+.48*micro.z));
    float flecks=smoothstep(.875,.987,rip.r*.6+micro.b*.4);
    color=mix(color,vec3(1.,.969,.84),min(1.,froth*.92+flecks*.79+.18*foam));
    color=mix(color,vec3(.94,.828,.64),smoothstep(10.,56.,dist)*.79);
    gl_FragColor=vec4(color,blend);
  }`

// Far ridges, alluvial sand banks and groups of riparian trees. The near
// bank moves faster across the image than the hazy high ground behind it.
function makeBanks(){
  const p=[],colors=[]
  let seed=473
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const color=h=>new T.Color(h)
  function emit(a,b,c,col){
    p.push(...a,...b,...c)
    for(let i=0;i<3;i++)colors.push(col.r,col.g,col.b)
  }
  function quad(a,b,c,d,col){
    emit(a,b,c,col);emit(a,c,d,col)
  }
  function bank(z){
    return 10.9+1.55*sin(z*PI/12)+.72*sin(z*PI/6+.6)+.18*cos(z*PI/2)
  }
  function crown(x,y,z,r,h,base){
    const N=7
    const top=[x+.11*r,y+h,z]
    const foot=[x,y,z]
    const ring=Array.from({length:N},(_,i)=>{
      const a=i*2*PI/N
      return [x+r*cos(a),y+h*(.26+random()*.21),z+r*sin(a)]
    })
    for(let i=0;i<N;i++){
      const a=ring[i],b=ring[(i+1)%N]
      emit(a,b,top,base.clone().multiplyScalar(.65+random()*.35+.18*cos(i)))
      emit(b,a,foot,base.clone().multiplyScalar(.48+random()*.18))
    }
  }
  for(const side of [-1,1]){
    for(let i=0;i<144;i++){
      const z=i/3-24,v=z+1/3
      const row=a=>{
        const w=bank(a),q=a*PI/24
        return [[w-1.6,-.65],[w,.015],[w+.74,.26],[w+2.3,.41+.15*cos(3*q)],[w+4.1,.66+.2*sin(6*q)],
          [w+6.5,1.33+.5*cos(2*q)],[w+10,2.44+1.17*cos(2*q-.85)+.59*sin(3*q)],
          [w+13,1.6+.82*cos(2*q)],[w+18,3.63+.88*cos(4*q)+.67*sin(2*q)],
          [w+25,2.7+sin(4*q)],[w+33,5.72+2.4*sin(2*q+.08)+.65*cos(6*q)],[w+39,-1]].map(([x,y])=>[side*x,y,a])
      }
      const a=row(z),b=row(v)
      const shades=['#958363','#cba667','#e6c58e','#c0a065','#d2a86d','#e7b777','#e5b775','#f1c78c','#d9a36c','#e3b88d','#c9997e']
      for(let j=0;j<a.length-1;j++){
        const light=.965+.045*cos((j+3)*PI*z/24)+random()*.017
        quad(a[j],b[j],b[j+1],a[j+1],color(shades[j]).multiplyScalar(light))
      }
      if(random()<.17){
        const x=(bank(z)+1.6+random()*2)*side
        for(let k=0;k<6;k++){
          const width=.15+.24*random()
          crown(x+.41*random(),.28,z+random()*1.4,width,width*(.7+random()),color(random()>.6?'#929452':'#767344'))
        }
        if(random()<.54){
          const h=.74+random()*1.08
          crown(x,.3,z,.086,h,color('#59462e'))
          for(let k=-1;k<=1;k++)crown(x+.065*k,.39+h*(.2+random()*.25),z+k*.155,h*.145,h*(k===0?1:.73),color(k===1?'#999446':'#697336'))
        }
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:true})
  const group=new T.Group()
  for(let k=-2;k<=2;k++){
    const bank=new T.Mesh(g,m)
    bank.position.z=k*48
    bank.renderOrder=-4
    group.add(bank)
  }
  return {group,m}
}
export function river(scene){
  const sceneWater=new T.Group()
  sceneWater.visible=false
  scene.add(sceneWater)
  const {group:land,m:landMat}=makeBanks()
  sceneWater.add(land)
  const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{blend:{value:0}},transparent:true,depthTest:false,depthWrite:false,
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,.9999,1.);}',
    fragmentShader:`uniform float blend;varying vec2 v;
    void main(){
      vec3 col=mix(vec3(.99,.895,.739),vec3(.695,.814,.837),smoothstep(.73,1.07,v.y));
      col+=vec3(.09,.061,.023)*exp(-distance(v,vec2(.29,.91))*4.);
      gl_FragColor=vec4(col,blend);
    }`
  }))
  // Sky must be behind all opaque parts even while it fades into the studio.
  sky.material.depthTest=true
  sky.frustumCulled=false;sky.renderOrder=-5
  sceneWater.add(sky)
  const g=new T.PlaneGeometry(2,2,152,152)
  const positions=g.attributes.position
  const bend=s=>s*5+s**7*72
  for(let i=0;i<positions.count;i++)positions.setXY(i,bend(positions.getX(i)),bend(positions.getY(i)))
  const uniforms={
    clock:{value:0},blend:{value:0},waterline:{value:0},grain:{value:noiseMap()},
    launch:{value:0},yaw:{value:0},raft:{value:new T.Vector2()}
  }
  const plane=new T.Mesh(g,new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,side:T.DoubleSide,transparent:true,depthWrite:true}))
  plane.material.forceSinglePass=true
  plane.frustumCulled=false;plane.renderOrder=-3
  sceneWater.add(plane)
  return (amount,t,root)=>{
    sceneWater.visible=amount>0
    const wet=ease(.025,.61,amount)
    const entry=ease(.28,1,amount)
    const pose=floatingPose(t,entry)
    root.position.set(pose.x*entry,pose.y*entry,pose.z*entry)
    root.rotation.set(pose.pitch*entry,pose.yaw*entry,pose.roll*entry,'YXZ')
    if(!sceneWater.visible)return
    uniforms.clock.value=t
    uniforms.blend.value=landMat.opacity=sky.material.uniforms.blend.value=wet
    uniforms.launch.value=ease(.49,1,amount)
    uniforms.waterline.value=-.45+.354*ease(.19,.76,amount)-.034*entry
    uniforms.raft.value.set(root.position.x,root.position.z)
    uniforms.yaw.value=root.rotation.y
    land.position.z=-((t*.95)%48)
  }
}

