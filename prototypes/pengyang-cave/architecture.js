import * as T from 'three'
import { R, spring as S } from './terrain.js'

const {PI,sin,cos,sqrt}=Math
const wood=0x985331, dark=0x60311d, honey=0xb87448, mortar=0x49423b
const grey=[0x78776e,0x84827a,0x99968b,0x8e8b81,0x757575,0x797c7e,0x878584]
const rock=[0xb99c78,0xc4b296,0xbba485,0xc7af8e]
const red=0xb12818, brass=0xc8934a

// Wedge-shaped units meet on radial joints instead of overlapping rectangular bricks.
function voussoir(inner,outer,angle,depth){
  const p=new T.Shape()
  const c=cos(angle/2),s=sin(angle/2)
  p.moveTo(-inner*s,inner*c)
  p.lineTo(inner*s,inner*c)
  p.lineTo(outer*s,outer*c)
  p.lineTo(-outer*s,outer*c)
  p.closePath()
  return new T.ExtrudeGeometry(p,{depth,bevelThickness:.008,bevelSize:.006,bevelSegments:1})
}
export function architecture(w,halves){
  const {batch,appear,rand,pick,moves}=w
  const inner=R-.07,outer=R+.43
  for(const [i,{half}] of halves.entries()){
    const side=i*2-1
    for(let row=0;row<12;row++){
      const y=(row+.5)*S/12
      const course=batch(half,'砖石窑腿',({box})=>{
        const span=outer-inner
        box([side*(R+.18),y,.08],[span,.17,.52],mortar,'stone')
        const n=row%2?2:1
        for(let j=0;j<n;j++){
          box([side*(inner+(j+.5)*span/n),y,.115],[span/n-.009,.16,.568],pick(grey),'stone',undefined,true)
        }
        box([side*(outer+.084),y,.071],[.149,.16,.52],pick(grey),'stone',undefined,true)
        if(row===0||row===11)box([side*(R+.25),y,.11],[.748,.178,.672],pick(rock),'stone',undefined,true)
      })
      appear(course,2+row*.026,.118,.43)
    }
    for(let j=0;j<19;j++){
      const angle=PI/38,rot=[0,0,-side*(PI/2-angle*(j+.5))]
      const arch=batch(half,'砖券窑脸',({put})=>{
        const block=(a,b,z,d,tint,gap)=>put(voussoir(a,b,angle-gap,d),[0,S,z],[1,1,1],tint,'stone',rot)
        block(inner+.012,outer+.146,-.15,.427,mortar,0)
        block(inner,outer,-.171,.574,pick(grey),.009)
        block(outer+.022,outer+.168,-.09,.461,pick(grey),.009)
        block(inner-.016,inner+.091,.39,.05,pick(rock),.011)
      })
      appear(arch,2.33+j*.025,.152,.51)
    }
    const sidework=batch(half,'窑口护墙',({box})=>{
      for(let j=0;j<6;j++){
        const count=5-(j>>1)
        for(let k=0;k<count;k++){
          const x=side*(2.49+(k+.5)*.46)
          box([x,.112+j*.215,.14],[.45,.211,.61],pick(rock),'stone',[0,rand()*.035,rand()*.023],true)
          if(k===count-1&&j%2===1||j===5)box([x,.25+j*.215,.15],[.465,.066,.72],pick(grey),'stone',undefined,true)
        }
      }
    })
    appear(sidework,2.05,.32)
    const frame=batch(half,'木格窗',({box,rod,put})=>{
      const x=v=>v*side
      const pane=0xffedc0
      const mullion=(cx,y,b,h,d=.115,z=.018,color=wood)=>box([x(cx),y,z],[b,h,d],color)
      // Muntins and opaque lower wall under each window.
      box([x(1.23),.35,-.072],[1.16,.7,.27],0xe1bd8d,'stone')
      for(let row=0;row<4;row++)for(let j=0;j<3;j++){
        box([x(.68+(j+.5)*.372),.086+row*.174,.077],[.361,.165,.122],pick(grey),'stone',undefined,true)
      }
      mullion(.669,1.087,.134,2.174,.24,.055,dark)
      mullion(1.746,1.055,.12,2.11,.22,.062,dark)
      mullion(1.23,.735,1.15,.119,.224,.071,dark)
      box([x(1.23),1.387,-.058],[.945,1.136,.035],pane,'paper')
      for(let k=0;k<=6;k++)mullion(.744+.159*k,1.38,k%3===0?.049:.026,1.19,.111,.018)
      for(let k=0;k<=6;k++)mullion(1.222,.81+k*.191,1.008,k%3===0?.044:.025,.114,.021)
      mullion(.902,S,1.804,.161,.274,.049,dark)
      mullion(.904,S+.119,1.77,.072,.205,.072,honey)
      // Arched transom with individually trimmed horizontal and vertical slats.
      const radius=1.757, arc=new T.Shape()
      arc.moveTo(0,0)
      arc.lineTo(radius,0)
      arc.absarc(0,0,radius,0,PI/2,false)
      arc.closePath()
      put(new T.ShapeGeometry(arc,32),[0,S,-.088],[1,1,1],pane,'paper',[0,side<0?PI:0,0])
      for(let k=0;k<=10;k++){
        const a=k*.163,b=sqrt(radius**2-a**2)
        mullion(a,S+b/2,k%4===0?.053:.03,b,.102,.012)
        if(k)mullion(b/2,S+a,b,k%4===0?.054:.03,.102,.018)
      }
      for(let k=0;k<24;k++){
        const point=t=>[x(1.763*cos(t)),S+1.763*sin(t),.028]
        rod(point(k*PI/48),point((k+1)*PI/48),.062,dark)
      }
      mullion(.668,1.11,.097,1.75,.018,.185,red)
      for(let k=0;k<7;k++)box([x(.668),.46+k*.216,.196],[.048,.048,.008],brass,'plain',[0,0,PI/4])
    })
    appear(frame,3.008,.252,.26)
    const hinge=new T.Group()
    hinge.position.set(.601*side,0,-.029)
    half.add(hinge)
    const shutter=batch(hinge,'木门',({box,put,round})=>{
      for(let j=0;j<5;j++)box([-side*(j+.5)*.119,.998,0],[.117,1.962,.079],j%2?wood:0x884328)
      for(const y of [.14,.75,1.79,1.923])box([-.3*side,y,.059],[.58,.077,.068],dark)
      for(const x of [.052,.55])box([-x*side,.99,.061],[.067,1.958,.071],dark)
      for(const y of [.16,.75,1.8])for(const x of [.056,.545])round([-x*side,y,.097],[.018,.018,.009],brass)
      round([-.48*side,1.06,.103],[.052,.052,.019],brass)
      put(new T.TorusGeometry(.048,.008,5,16),[-.48*side,1.02,.133],[1,1,1],brass)
      // Centre the diamond between the stiles, just clear of the door ring.
      // Only the paper is tilted. The ink is counter-rotated in the texture.
      put(new T.PlaneGeometry(.282,.282),[-.301*side,1.385,.042],[1,1,1],0xffffff,'fu',[0,0,PI/4])
    })
    appear(shutter,3.16,.21,.28)
    moves.push((t,open)=>{hinge.rotation.y=-side*open*1.34})
  }
}

export function room(w,halves){
  const {batch,appear}=w
  const left=halves[0].half,right=halves[1].half
  // A shared kang and hearth occupy the window side, away from the door swing.
  // Leave the centre clear all the way to the grain storage at the far end.
  const cream=0xf1dab2,blue=0x285461,linen=0xdbc19b,iron=0x372e27
  function stand(box,x,z,dx,dz,h){
    box([x,h-.043,z],[dx,.086,dz],honey,'wood',undefined,true)
    for(const i of [-1,1])for(const j of [-1,1]){
      box([x+i*(dx/2-.069),(h-.08)/2,z+j*(dz/2-.069)],[.068,h-.08,.068],wood)
    }
    for(const j of [-1,1])box([x,h-.145,z+j*(dz/2-.073)],[dx-.1,.134,.041],dark)
    for(const i of [-1,1])box([x+i*(dx/2-.069),h*.32,z],[.043,.056,dz-.12],wood)
  }
  function bowl(lathe,x,y,z,s=1){
    lathe([x,y,z],[[0,0],[.051,0],[.054,.019],[.116,.079],[.118,.093],[.109,.093],[.096,.071],[.042,.028],[0,.026]],s,0xf2e4c7)
    lathe([x,y,z],[[.114,.076],[.12,.087]],s,blue)
  }
  const jar=[[0,0],[.21,0],[.245,.06],[.338,.45],[.326,.58],[.303,.65],[.32,.67],
    [.326,.707],[.295,.707],[.289,.664],[.31,.45],[.192,.081],[0,.071]]
  const bed=batch(left,'土炕与铺盖',({box,round,rod})=>{
    box([-1.237,.322,-1.555],[1.278,.64,2.56],0xd3a16b,'loess',undefined,true)
    box([-1.225,.63,-1.555],[1.301,.086,2.58],dark,'wood',undefined,true)
    box([-1.239,.7,-1.555],[1.245,.056,2.51],0xd0a260,'plain',undefined,true)
    for(let j=0;j<41;j++)box([-1.23,.73,-.336-j*.061],[1.21,.005,.006],0xac7e47,'plain')
    // The small firing opening faces the aisle, below the timber edging.
    box([-.595,.209,-2.478],[.034,.304,.334],iron,'stone')
    for(const z of [-2.67,-2.28])box([-.581,.218,z],[.055,.36,.062],0x896246,'stone')
    box([-.581,.41,-2.475],[.064,.075,.464],0xa47b57,'stone')
    box([-1.408,.75,-1.32],[.774,.04,1.86],blue,'plain',undefined,true)
    for(let j=0;j<4;j++){
      const y=.818+j*.104
      box([-1.297,y,-2.365],[.976,.105,.696],[blue,red,0x466163,0x9e3525][j],'plain',undefined,true)
      for(const x of [-1.63,-1.596,-1.016,-.982]){
        box([x,y,-2.365],[.016,.108,.702],j%2?0xf1b16a:cream,'plain')
      }
    }
    round([-1.31,1.236,-2.37],[.373,.105,.22],cream)
    // Woven wall hanging and timber border, above the bedding.
    box([-1.855,1.363,-1.539],[.04,1.137,2.354],0xcf9b68,'plain')
    for(const y of [.802,1.93])rod([-1.821,y,-.34],[-1.821,y,-2.718],.029,wood)
    for(let i=0;i<9;i++){
      const z=-.48-i*.262
      for(const y of [1.03,1.737])box([-1.828,y,z],[.012,.153,.153],red,'plain',[PI/4,0,0])
      box([-1.815,1.737,z],[.012,.07,.07],cream,'plain',[PI/4,0,0])
    }
  })
  appear(bed,3.18,.22,.1)
  const hearth=batch(left,'连炕锅灶',({box,lathe,rod,round})=>{
    box([-1.28,.39,-3.371],[1.17,.776,1.07],0xe4bb85,'loess',undefined,true)
    box([-1.279,.812,-3.371],[1.203,.084,1.104],0x746352,'stone',undefined,true)
    for(const y of [.113,.557])box([-.682,y,-3.366],[.076,.096,.61],0xa27f61,'stone')
    box([-.691,.335,-3.366],[.048,.352,.44],0x2d241c,'stone')
    for(const z of [-3.62,-3.11])box([-.687,.335,z],[.079,.36,.079],0x88664b,'stone')
    lathe([-1.295,.856,-3.356],[[0,0],[.335,0],[.409,.09],[.413,.113],[.363,.113],[.313,.05],[0,.05]],1,iron)
    lathe([-1.295,.965,-3.356],[[0,0],[.377,0],[.377,.023],[.299,.067],[.052,.102],[0,.102]],1,0xa87744,'wood')
    rod([-1.3,1.058,-3.45],[-1.3,1.058,-3.25],.031,dark)
    for(const z of [-3.779,-2.936])round([-1.29,.951,z],[.092,.028,.052],iron)
  })
  appear(hearth,3.25,.22,.1)
  const flue=batch(left,'窑外烟囱',({box})=>{
    for(let i=0;i<14;i++){
      box([-2.91,1.39+i*.152,.232],[.442-i*.007,.15,.422-i*.006],i>11?0x805736:0xbf905d,'loess',undefined,true)
    }
    box([-2.91,3.467,.232],[.443,.087,.415],0x815d41,'stone')
    box([-2.91,3.513,.232],[.273,.009,.248],iron,'plain')
  })
  appear(flue,3.28,.19)
  const prep=batch(left,'水缸与案板',({box,lathe,rod})=>{
    lathe([-.797,.002,-4.31],jar,1,0x794029)
    lathe([-.797,.606,-4.31],[[0,0],[.293,0]],1,0x4f6061)
    for(const h of [.497,.538,.58])lathe([-.797,h,-4.31],[[.34,0],[.34,.011]],1,0xab723e)
    stand(box,-1.499,-4.579,.628,1.219,.808)
    box([-1.505,.837,-4.635],[.572,.058,.786],0xd9a262,'wood',undefined,true)
    rod([-1.414,.892,-4.923],[-1.414,.892,-4.36],.027,honey)
    bowl(lathe,-1.579,.807,-4.118,.91)
    for(const y of [1.39,1.92]){
      box([-1.7,y,-4.552],[.33,.065,1.249],dark)
      for(let k=0;k<4;k++)bowl(lathe,-1.69,y+.033,-4.12-.278*k)
    }
  })
  appear(prep,3.45,.22,.14)
  const table=batch(right,'木桌与板凳',({box,lathe})=>{
    stand(box,1.323,-2.079,.896,1.194,.773)
    for(const z of [-1.162,-2.991])stand(box,1.309,z,.645,.364,.42)
    lathe([1.492,.774,-2.313],[[0,0],[.076,0],[.138,.13],[.127,.236],[.085,.28],[.08,.34],[.092,.35],[.08,.36],[.074,.28],[0,.16]],1,0x5b3020)
    for(const z of [-1.795,-2.247])bowl(lathe,1.147,.774,z)
    for(const z of [-1.962,-1.996])box([1.212,.783,z],[.277,.014,.014],dark)
  })
  appear(table,3.47,.22,.13)
  const cupboard=batch(right,'木柜',({box,round})=>{
    box([1.492,.54,-4.235],[.63,1.076,1.584],wood,'wood',undefined,true)
    box([1.492,1.107,-4.235],[.68,.07,1.674],dark)
    for(const z of [-3.86,-4.61]){
      box([1.164,.552,z],[.061,.891,.71],dark)
      box([1.122,.552,z],[.028,.778,.61],honey)
      round([1.089,.589,z> -4.235?z-.26:z+.26],[.05,.047,.047],brass)
    }
  })
  appear(cupboard,3.55,.22)
  const grain=batch(left,'窑掌粮囤',({lathe,box})=>{
    const at=[-1.133,.003,-5.614]
    lathe(at,[[0,0],[.41,0],[.401,1.29],[.44,1.33],[0,1.337]],1,0xc29250,'wood')
    for(let i=0;i<19;i++){
      const h=.035+i*.07
      lathe(at,[[.418,h],[.418,h+.014]],1,i%6?0x996634:0x653f25)
    }
    box([-1.133,.881,-5.193],[.293,.293,.023],red,'plain',[0,0,PI/4])
    lathe([-.371,.004,-5.412],jar,.853,0x995138)
  })
  appear(grain,3.625,.2,.12)
  const sacks=batch(right,'窑掌面袋',({round,lathe,rod})=>{
    for(const [x,z,h] of [[.314,-5.567,.79],[.92,-5.688,.99],[1.491,-5.538,.69]]){
      round([x,h*.42,z],[.272,h*.444,.281],linen)
      lathe([x,h*.619,z],[[.229,0],[.079,.183],[.157,.273],[0,.25]],1,linen)
      rod([x,h*.619+.161,z],[x,h*.619+.2,z],.099,0x9e4227)
    }
  })
  appear(sacks,3.68,.19,.11)
  const light=batch(left,'吊灯',({rod,lathe})=>{
    rod([-.035,3.931,-3.14],[-.035,3.103,-3.14],.012,dark)
    lathe([-.035,2.792,-3.14],[[.05,0],[.162,.051],[.199,.159],[.163,.264],[.059,.34]],1,0xffda88)
    rod([-.035,3.132,-3.14],[-.035,3.178,-3.14],.08,dark)
    rod([-.035,2.777,-3.14],[-.035,2.812,-3.14],.074,dark)
  })
  appear(light,3.72,.2,.09)
}
