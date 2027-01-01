import {width,height,back,smooth} from './terrain.js'
import {persimmon} from './tree.js'

const {sin,cos,PI}=Math
const dried=[0xc39a4a,0xc29e55,0x908337,0x919049,0x735e30,0xddae5c]
const gravel=[0xe0b888,0xa17e57,0xc39468,0xc2a079,0xeac999]
const plank=0x935639

export function courtyard(w,halves){
  const {batch,rand,pick,moves,appear}=w
  const left=halves[0].half,right=halves[1].half
  // Grass and exposed stones on the plateau and either side of the path.
  for(const [i,{shell,half}] of halves.entries()){
    const sign=i*2-1
    function field({leaf,gem},top){
      for(let k=0;k<(top?420:98);k++){
        const x=sign*(top?.12+rand()*(width-.2):2.08+rand()*3.16),z=top?-1.95-rand()*(back-2.12):.6+rand()*4.1
        const y=top?height(x,z):0
        if(rand()>.57||!top){
          const r=(top?.16:.065)*rand()+.023
          gem([x,y,z],[r,r*.64,r*.91],pick(gravel),'stone',[0,rand()*PI,.19])
          if(!top&&rand()<.88)continue
        }
        const size=.12+rand()*(top?.39:.19)
        const tint=pick(dried)
        for(let j=0;j<17;j++){
          const a=rand()*PI*2,dx=size*cos(a),dz=size*sin(a)
          const b=rand()*.45,s=b+.13+rand()*.62
          const u=x+b*dx,v=z+b*dz
          leaf([u-.04*dz,y-.042,v+.04*dx],[u+.04*dz,y-.042,v-.04*dx],
            [x+s*dx,y+(.27+rand()*.7)*size,z+s*dz],rand()>.26?tint:pick(dried))
        }
      }
    }
    batch(shell,'塬上草木',b=>field(b,true))
    const grass=batch(half,'院坪',b=>field(b,false))
    moves.push(t=>{grass.visible=t>.97})
    for(let row=0;row<9;row++){
      const path=batch(half,'石板小径',({box})=>{
        const n=row%2===0?2:3
        const span=1.043/n
        for(let j=0;j<n;j++)box([sign*(j+.5)*span,.02,.741+.475*row],
          [span-.017,.069,.452],pick([0xcdb99d,0xb0a18c,0xd3ba9b,0xbfb09e]),'stone',[0,rand()*.022,0],true)
      })
      appear(path,3.24+row*.043,.131,.219)
    }
    appear(batch(half,'门前踏步',({box})=>{
      box([sign*.883,.051,.254],[1.759,.116,.439],0xb5a799,'stone',undefined,true)
    }),3.15,.17)
  }
  persimmon(w,left)
  const pots=batch(right,'陶瓮',({lathe})=>{
    const jar=[[0,0],[.215,0],[.272,.089],[.36,.45],[.352,.592],[.292,.704],[.235,.756],[.226,.799],[.256,.824],[.255,.85],[.223,.856],[.202,.833],[.201,.769],[.316,.565],[.218,.09],[0,.055]]
    for(const [x,z,s,tint] of [[3.45,1.033,1.22,0x784027],[2.791,1.425,.857,0x643627],[3.411,1.722,.627,0xa25c33]]){
      lathe([x,0,z],jar,s,tint)
      for(const h of [.474,.522,.571])lathe([x,0,z],[[.365,h],[.366,h+.015]],s,0x502416)
    }
  })
  appear(pots,3.6,.227)
  const bench=batch(left,'院中木凳',({box,rod})=>{
    box([-2.54,.464,1.19],[1.675,.098,.449],plank,'wood',undefined,true)
    for(const k of [-1,1])for(const l of [-1,1])box([-2.54+.62*k,.22,1.19+.128*l],[.088,.451,.094],plank,'wood',[.09*l,0,-.106*k])
    rod([-3.16,.21,1.19],[-1.92,.21,1.19],.047,plank)
  })
  appear(bench,3.74,.221)
  const logs=batch(right,'柴垛',({rod})=>{
    for(let row=0;row<4;row++)for(let k=0;k<6-row;k++){
      const x=3.97+row*.098+k*.195,y=.104+row*.172
      const z=2.466+rand()*.127
      rod([x,y,z-1.61],[x,y,z],.103,0x71412a)
      rod([x,y,z],[x,y,z+.008],.084,0xeabe81)
    }
  })
  appear(logs,3.71,.225)
  for(const [i,{half}] of halves.entries()){
    const sign=i*2-1
    const harvest=batch(half,'晾晒的辣椒与玉米',({rod,round})=>{
      rod([sign*1.8,2.53,.488],[sign*2.54,2.53,.493],.037,plank)
      for(let j=0;j<3;j++){
        const x=sign*(1.922+.217*j)
        const n=8+Math.floor(5*rand())
        rod([x,2.53,.505],[x,2.39-n*.082,.509],.011,0xba8a47)
        for(let k=0;k<n;k++){
          const y=2.38-k*.082
          const a=(k%2?1:-1)
          if(i===0){
            round([x+.035*a,y,.549],[.045,.131,.048],pick([0xe7a82e,0xf9c148,0xdb8a20]),'plain',[0,.1,.29*a])
          }else for(let b=0;b<3;b++){
            const dx=rand()*.14-.07
            rod([x+dx,y,.544],[x+dx*1.58,y-.164,.607+rand()*.073],.032,pick([0xc42410,0xba260c,0xf74e1b,0xa71c0d]),'plain',true)
          }
        }
      }
    })
    appear(harvest,3.78,.22,.25)
  }
  const stakes=batch(left,'选址标记',({rod,leaf})=>{
    for(const x of [-2.04,2.04]){
      rod([x,0,4.12],[x,.85,4.12],.036,plank)
      leaf([x,.84,4.12],[x,.61,4.12],[x+.42,.712,4.157],0xb63716)
    }
    rod([-2.04,.36,4.12],[2.04,.36,4.12],.009,0xa13419)
  })
  moves.push(t=>{stakes.visible=t<.96;stakes.position.y=-.86*smooth(.47,.96,t)})
  // As the cavity deepens, spoil collects outside and then clears for masonry.
  for(const [i,{half}] of halves.entries()){
    const spoil=batch(half,'挖出的黄土',({gem})=>{
      for(let k=0;k<112;k++){
        const a=rand()*2*PI,r=rand()**.53
        gem([r*cos(a),.41*(1-r),r*sin(a)*.92],[rand()*.18+.06,rand()*.26+.08,.21],pick(gravel),'loess',[0,rand()*6,rand()*.5])
      }
    })
    spoil.position.set(i?2.18:-2.17,0,2.81)
    moves.push(t=>{
      const scale=smooth(1,1.8,t)*(1-smooth(2,2.4,t))
      spoil.visible=scale>.001
      spoil.scale.setScalar(scale)
    })
  }
}
