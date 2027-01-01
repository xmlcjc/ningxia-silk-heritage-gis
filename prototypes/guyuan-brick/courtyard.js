import * as T from 'three'
import {createHouse} from '../guyuan-house/house.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// The house uses metres. The workbench uses drawing units (one millimetre here).
// The installation point is the centre of the recess on the south-facing wall.
export const inset = [0,1.35,9.12]
export const anchors = {
  wall:[0,1.35,9.16], gate:[0,2.83,11.75], hall:[0,3.22,3.34], path:[-1.79,.04,8.45]
}
const sides=[-1,1]
const gray=0x889095, dark=0x454c50, tile=0x576269, stone=0xada895, red=0x8e3b24
export function courtyard(){
  const kit=createHouse()
  const {root,layer,layers,place,box,rod,part,random,materials}=kit
  // Replace the closed entrance and the old straight path. The new paths skirt
  // the screen on both sides and rejoin the centre line at the main house.
  for(const l of layers)if(l.until||['砖门楼','院内石径'].includes(l.group.name))root.remove(l.group)
  const masonry=(...args)=>box('stone',...args)
  const wood=(...args)=>box('wood',...args)
  const ball=new T.SphereGeometry(1,12,8)
  const ring=new T.TorusGeometry(1,.16,8,24)
  const cap=new T.CylinderGeometry(1,1,1,10,1,false,Math.PI/2,Math.PI)
  function roof(width,top,z,half,slope,count,support){
    const angle=Math.atan(slope)
    const span=Math.hypot(half,half*slope)
    // Fill the gable from the lintel or coping up into the tile bed, leaving
    // an overhang on all sides. The gate and the screen have different spans.
    const {material,tint,base,depth,length}=support
    const peak=top-.055, heel=peak-depth/2*slope
    place(0,0,z,-Math.PI/2)
    kit.panel(material,tint,[[-depth/2,base],[depth/2,base],[depth/2,heel],
      [0,peak],[-depth/2,heel]],0,length)
    place()
    for(const s of sides){
      const bottom=top-half*slope
      masonry(dark,0,bottom-.082,z+s*(half-.055),width,.11,.11)
      masonry(tile,0,(top+bottom)/2-.033,z+s*half/2,width,.071,span,[s*angle,0,0])
      for(let row=1;row<=3;row++){
        const f=row/3
        masonry(0x434b51,0,top-half*slope*f+.004,z+s*half*f,width,.018,.018,[s*angle,0,0])
      }
      for(let j=0;j<=count;j++){
        const x=(j/count-.5)*width
        part(cap,'stone',0x75818a,x,(top+bottom)/2+.002,z+s*half/2,.041,span+.021,.042,[Math.PI/2+s*angle,0,0])
        rod('stone',gray,[x,bottom,z+s*half],[x,bottom-.013,z+s*(half+.032)],.045,14)
        rod('stone',tile,[x,bottom-.013,z+s*(half+.032)],[x,bottom-.015,z+s*(half+.039)],.031,12)
        rod('stone',gray,[x,bottom-.015,z+s*(half+.039)],[x,bottom-.015,z+s*(half+.046)],.013,8)
      }
    }
    masonry(dark,0,top+.026,z,width+.1,.085,.185)
    masonry(gray,0,top+.09,z,width+.13,.045,.156)
    for(const s of sides)masonry(tile,s*width/2,top+.127,z,.1,.061,.18)
  }
  function band(y,z,width,h,d,n,tint){
    for(let i=0;i<n;i++)masonry(tint,(i-(n-1)/2)*width/n,y,z,width/n-.004,h,d)
  }

  layer('影壁',0,0)
  const z=8.935
  // The face of the backing is at z=9.070, just behind the nine brick backs.
  masonry(0x555753,0,1.342,z,2.19,1.69,.27)
  box('loess',0xcfb993,0,1.35,8.79,1.97,1.7,.031)
  for(const s of sides){
    // Deliberately leave the central 91 × 61 cm pocket empty.
    box('loess',0xe4d0ac,0,1.35+s*.582,9.091,1.94,.55,.042)
    box('loess',0xe2cdaa,s*.714,1.35,9.091,.516,.619,.042)
    for(let j=0;j<17;j++)
      masonry(j%4?gray:0x757e83,s*1.053,.55+j*.098,z,.193,.095,.423)
    for(const sign of sides){
      masonry(0x646c73,s*.94,1.35,z+sign*.192,.063,1.646,.052)
      masonry(0x4c575c,s*.886,1.35,z+sign*.193,.016,1.526,.03)
    }
    for(let j=0;j<2;j++){
      const size=j?.108:.074
      masonry(j?gray:tile,s*(.457+size/2+j*.062),1.35,9.11,size, .77+j*.184,.071+j*.032)
      masonry(j?gray:tile,0,1.35+s*(.307+size/2+j*.062),9.11,.914+j*.128,size,.071+j*.032)
    }
    for(const b of sides){
      // Small right-angled corner keys around the outer plaster field.
      for(let i=0;i<2;i++){
        const x=.846-i*.052,y=.682-i*.052
        masonry(tile,s*x,1.35+b*(y-.114),9.128,.026,.254,.036)
        masonry(tile,s*(x-.114),1.35+b*y,9.128,.254,.026,.036)
      }
      masonry(gray,s*.733,1.35+b*.568,9.133,.093,.093,.037,[0,0,Math.PI/4])
      masonry(dark,s*.733,1.35+b*.568,9.156,.047,.047,.018,[0,0,Math.PI/4])
    }
  }
  for(const [y,w,h,d,n,t] of [[.074,2.58,.148,.72,5,stone],[.183,2.49,.068,.635,5,gray],
    [.244,2.35,.064,.574,7,tile],[.354,2.3,.151,.528,7,gray],[.459,2.4,.056,.61,6,dark],
    [.523,2.46,.074,.648,6,gray],[.585,2.27,.052,.496,6,tile],[2.111,2.27,.074,.472,6,tile],
    [2.227,2.442,.083,.607,7,gray],[2.302,2.529,.061,.719,7,dark]])band(y,z,w,h,d,n,t)
  for(let j=0;j<19;j++)masonry(gray,(j-9)*.119,2.169,z,.079,.077,.55)
  roof(2.694,2.552,z,.456,.43,21,{material:'stone',tint:tile,base:2.318,depth:.59,length:2.402})

  layer('敞开的院门',0,0)
  const g=11.72
  for(const s of sides){
    for(let j=0;j<19;j++)masonry(gray,s*1.106,.062+j*.126,g,.433,.123,.534)
    masonry(stone,s*1.093,.145,g+.095,.52,.29,.84)
    wood(0x673426,s*.886,1.193,g+.039,.121,2.32,.252)
    // Each leaf pivots about its jamb, opening inward.
    place(s*.912,0,g,-s*1.522)
    for(let j=0;j<6;j++)wood(red,-s*(.071+j*.142),1.162,0,.139,2.107,.087)
    for(const f of [.17,.687,1.64,2.151]){
      wood(0x632c22,-s*.423,f,0,.847,.103,.145)
      for(let j=0;j<4;j++)part(ball,'metal',0xc48e46,-s*(.085+j*.222),f,s*.08,.022,.022,.022)
    }
    for(const x of [.045,.795])wood(0x72301b,-s*x,1.16,0,.09,2.21,.146)
    part(ring,'metal',0xb88947,-s*.68,1.13,-.084,.082,.082,.082)
    place()
    const x=s*1.166
    rod('wood',dark,[x,2.395,12.152],[x,2.106,12.152],.011)
    part(ball,'plain',0xbc3219,x,1.955,12.152,.158,.184,.158)
    for(const k of sides)rod('metal',0xe3a547,[x,1.955+k*.15,12.152],[x,1.955+k*.19,12.152],.092)
    for(let i=-3;i<=3;i++)rod('plain',0xbc3018,[x,1.78,12.152],[x+.009*i,1.555,12.152],.008,6)
  }
  wood(0x813e27,0,2.34,g,2.66,.186,.32)
  wood(0x592f20,0,.075,g,1.77,.105,.234)
  masonry(stone,0,.031,g+.36,1.87,.063,.514)
  roof(3.08,2.735,g,.532,.438,20,{material:'wood',tint:0x603320,base:2.38,depth:.57,length:2.644})

  layer('绕行石径',0,0)
  for(let col=-1;col<=1;col++){
    for(let j=0;j<7;j++)masonry(0xb6a58e,col*.478,.002,4.02+j*.469,.465,.035,.458)
    for(let j=0;j<4;j++)masonry(0xb6a58e,col*.478,.002,9.887+j*.469,.465,.035,.458)
  }
  for(const s of sides){
    for(let j=0;j<16;j++){
      const a=j/15*Math.PI
      const x=1.812*Math.sin(a),y=8.557-1.419*Math.cos(a)
      if(x<.6)continue
      masonry(0xb6a58e,s*x,.001,y,.285,.031,.74,[0,-s*a,0])
    }
    // Flower pots and sprays on the two ends give a human scale to the wall.
    const pot=new T.LatheGeometry([[0,0],[.115,0],[.18,.244],[.185,.275],[.193,.301],[.148,.3],[.139,.25],[0,.25]].map(a=>new T.Vector2(...a)),20)
    const p=s*1.305,q=9.42
    part(pot,'stone',0x834e34,p,.013,q)
    for(let i=0;i<18;i++){
      const t=i*2.39996,h=.17+random()*.38,r=.11+random()*.164
      const end=[p+Math.cos(t)*r,.294+h,q+Math.sin(t)*r]
      rod('plain',0x54572b,[p,.249,q],end,.005,5,.5)
      const rot=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(Math.cos(t),.66,Math.sin(t)).normalize())
      part(ball,'plain',i%2?0x606735:0x858242,...end,.028,.106,.018,rot)
      if(i%3===0)part(ball,'plain',0xc0562c,end[0],end[1]+.037,end[2],.028,.035,.026)
    }
  }
  kit.flush()
  // Merge static geometry, retaining separate named architectural landmarks.
  for(const [partName,filter] of [['三合院',o=>!['影壁','敞开的院门','绕行石径'].includes(o.name)]]){
    const groups=root.children.filter(filter)
    const merged=new T.Group()
    merged.name=partName
    for(const material of Object.values(materials)){
      const geometries=groups.flatMap(o=>o.children.filter(m=>m.material===material).map(m=>m.geometry))
      if(!geometries.length)continue
      const mesh=new T.Mesh(mergeGeometries(geometries),material)
      mesh.name=partName+' · '+material.name
      mesh.castShadow=mesh.receiveShadow=true
      merged.add(mesh)
    }
    root.remove(...groups)
    root.add(merged)
  }
  root.name='院门内的影壁'
  return {root,materials}
}

