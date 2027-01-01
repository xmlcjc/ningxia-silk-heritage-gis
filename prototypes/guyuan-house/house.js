import * as T from 'three'
import { workshop } from './parts.js'
import { yardExtension } from './motion.js'
import { pitch, mainRoof, wingRoof, gateRoof, wingHead } from './roof.js'

const wood = 0x77422b, beam = 0x935435, dark = 0x4c2c21, oak = 0xac7145
const adobe = 0xc29060, plaster = 0xe3bd86, gray = 0x737575, rock = 0xa29a89
const tile = 0x55616a, cap = 0x67737b
const both = [-1,1]
const trusses = [-4.56, -1.52, 1.52, 4.56]
const roofAngle = Math.atan(pitch)
const slope = Math.hypot(1,pitch)
const {ridge:wingRidge,back:wingBack,run:wingDepth,x:wingX,z:wingZ} = wingRoof
const wallHead = outward => wingHead(outward)-.075
const {ridge:mainRidge,run:mainRun,width:mainWidth,verge:vergeWidth} = mainRoof
const halfRound = new T.CylinderGeometry(1,1,1,8,1,false,Math.PI/2,Math.PI)
const orb = new T.SphereGeometry(1,16,10)
const pebble = new T.IcosahedronGeometry(1,0)

export function createHouse() {
  const kit = workshop()
  const {place, layer, part, piece, box, panel, rod, random} = kit
  const timber = (...args) => box('wood', ...args)
  const stone = (...args) => box('stone', ...args)
  const earth = (...args) => box('loess', ...args)
  function site() {
    layer('黄土地台', 0, 0)
    earth(0xd3ad79,0,-.18,.17,11.86,.36,7.64)
    earth(0xa0734d,0,-.396,.17,11.74,.076,7.52)
    timber(dark,0,-.502,.17,11.89,.14,7.68)
    timber(0xba854a,0,-.46,.17,11.902,.02,7.69)
    layer('放线木桩', 0, 1, {until:1.45})
    for (const s of both) {
      for (const t of both) {
        rod('wood',oak,[s*4.92,0,t*2.5],[s*4.92,.61,t*2.5],.049,8)
        rod('plain',0xad3824,[s*4.92,.44,t*2.5],[s*4.92,.51,t*2.5],.054,8)
      }
      rod('plain',0x943421,[-4.92,.48,s*2.5],[4.92,.48,s*2.5],.017,6)
      rod('plain',0x943421,[s*4.92,.48,-2.5],[s*4.92,.48,2.5],.017,6)
    }
    layer('台基', 1, 1.86)
    piece(0,.32,.25,0,0)
    earth(0xb99164,0,.117,.26,10.15,.234,6.04)
    for(let i=0;i<18;i++) {
      for (const z of [-2.74,3.26]) {
        piece(.11+i*.018+(z>0 ? .055:0),.22,.79,.12,-.16)
        stone(rock,(i-8.5)*.574,.117,z,.568,.234,.19)
      }
    }
    for(const s of both) for(let i=0;i<11;i++) {
      piece(.19+i*.027,.23,.82,s*.1,s*.14)
      stone(rock,s*5.084,.117,-2.478+i*.546,.16,.234,.539)
    }
    for(let i=0;i<20;i++) {
      piece(.38+i*.017,.22,.72,-.14,.12)
      stone(0xb3a48c,(i-9.5)*.512,.245,2.929,.507,.042,.87)
    }
    for(let i=0;i<6;i++) {
      piece(.68+i*.026,.18,.56)
      stone(rock,(i-2.5)*.414,.065,3.55,.408,.13,.39)
    }
    layer('柱础', 1.53, 2)
    for(const x of trusses) for(const z of [-2.06,2.96]) {
      piece(.04+(x+4.56)*.041+(z>0 ? .17:0),.39,1.03)
      stone(rock,x,.31,z,.39,.1,.39)
      rod('stone',gray,[x,.36,z],[x,.45,z],.19,12,.8)
    }
    layer('胡墼木模',2.03,2.46,{until:3.78})
    for (const s of both) {
      piece(s>0 ? .28:0,.55,.8,.16*s)
      timber(oak,0,.342,.54+s*.33,1.59,.21,.056)
      timber(beam,s*.70,.342,.54,.068,.21,.62)
    }
    piece(.41,.59,.82)
    timber(beam,0,.342,.54,.048,.21,.62)
    for(let i=0;i<5;i++){
      layer('晾晒的胡墼',2.23+i*.115,2.54+i*.115,{until:3.22+(4-i)*.124})
      for(let j=0;j<3;j++) for(const s of both) {
        piece(.03+j*.174+(s>0 ? .085:0),.50,.84,s*.15,s*-.42)
        earth(adobe,s*(1.69+.43*(i%2)+j*.695),.34+.2*i,.52,.68,.192,.6)
      }
      if(i===0) for(const s of both) {
        piece(.14,.46,.52,0,0)
        earth(adobe,s*.34,.337,.54,.62,.19,.59)
      }
    }
  }

  // Courses are clipped at the door, windows and gable. The east corner
  // comes out in sections, so exposed brick ends are real surfaces.
  function course(a,b,y,z,h,d,odd,brick,offset,span) {
    const size=brick ? .356:.636, gap=brick ? .009:.016
    for(let x=a-(odd?size/2:0);x<b-.001;x+=size){
      const left=Math.max(a,x),right=Math.min(b,x+size)
      if(right-left<gap)continue
      const center=(left+right)/2
      const phase=offset+span*(center-a)/(b-a)
      piece(phase,.315,brick ? .73:.96,odd ? .12:-.12,odd?-.17:.17)
      box(brick?'stone':'loess',brick?gray:adobe,(left+right)/2,y,z,
        right-left-gap,h-gap*.76,d+(random()-.5)*.013)
      box(brick?'stone':'loess',brick?0x47423a:0x886242,center,y,z,right-left,h,d-.033)
    }
  }
  const front = (row) => row<4 ? [[-4.5,-.96],[.96,4.5]]
    : row<12 ? [[-4.5,-4.2],[-1.8,-.96],[.96,1.8],[4.2,4.5]] : [[-4.5,4.5]]
  function masonry() {
    for(let i=0;i<22;i++){
      const brick=i<4, h=brick ? .1:.2
      const y=brick ? .29+i*.1:.74+(i-4)*.2, gable=i>=18
      const limit=gable?Math.min(2.5,(4.48-y)/pitch):2.5
      const start=3+i*.035
      const row=(a,b,z,at,width)=>course(a,b,y,z,h,.42,i%2,brick,at,width)
      const label=brick?'碱砖墙脚':'胡墼墙'
      layer(label,start,start+.262)
      if(!gable){
        row(-4.5,4.5,-2.29,0,.51)
        for(const [a,b] of front(i))row(a,b,2.29,.11+(a+4.5)*.06,(b-a)*.06)
      }
      // Local X points south on both gables.
      place(-4.71,0,0,-Math.PI/2)
      row(-limit,limit,0,.045,.33)
      place(4.71,0,0,-Math.PI/2)
      const edge = Math.min(limit,-.4+Math.floor(i/4)*.42)
      row(-limit,edge,0,.25,(edge+limit)*.085)
      if(limit>edge+.01){
        layer(label,start,start+.262,{cut:true})
        row(edge,limit,0,.25+(edge+limit)*.085,(limit-edge)*.085)
      }
      place()
    }
    layer('山墙收顶',3.88,4)
    for(const side of both){
      place(4.71*side,0,0,-Math.PI/2)
      piece(side>0 ? .18:0,.81,.53,0,0)
      panel('loess',adobe,[[-.84,4.23],[.84,4.23],[0,4.61]],0,.40)
    }
    place()
  }

  function windowGrid(x,y,z,w,h,cols=12,rows=6) {
    box('plain',0xdcbf91,x,y,z,w,h,.075)
    for(let j=0;j<=cols;j++){
      const rail=j%(cols/2)===0
      timber(rail?dark:wood,x+w*(j/cols-.5),y,z+.058,rail ? .076:.029,h+.06,.07)
    }
    for(let j=0;j<=rows;j++) {
      const rail=j===0||j===rows
      timber(rail?dark:beam,x,y+h*(j/rows-.5),z+.056,w+.08,rail ? .092:.03,.079)
    }
    for(const side of both) timber(beam,x,y+side*(h/2+.04),z+.06,w+.24,.062,.21)
  }
  function entry(x,y,z,w,h) {
    timber(dark,x,y+h/2,z,w,h,.135)
    for(const s of both) {
      const cx=x+s*w*.246
      for(let j=0;j<5;j++) timber(wood,cx+(j-2)*w*.094,y+.5*h,z+.05,w*.091,h-.09,.081)
      for(const t of both) timber(beam,cx+t*w*.209,y+.5*h,z+.10,w*.06,h-.06,.067)
      for(const f of [.04,.315,.68,.965]) timber(beam,cx,y+f*h,z+.095,w*.47,.104,.081)
      timber(dark,x+s*w*.52,y+h*.5,z+.033,.13,h+.15,.23)
      const px=x+s*w*.11
      box('metal',0x3d3024,px,y+.45*h,z+.145,.117,.149,.044)
      part(new T.TorusGeometry(.066,.013,6,16),'metal',0xcd913d,px,y+.45*h-.035,z+.191)
      const r=w*.137
      box('plain',0xb73521,cx,y+.805*h,z+.148,r,r,.014,[0,0,Math.PI/4])
      box('plain',0xe9ab53,cx,y+.805*h,z+.159,r*.50,r*.50,.012,[0,0,Math.PI/4])
      box('plain',0x933525,cx,y+.805*h,z+.171,r*.32,r*.32,.012,[0,0,Math.PI/4])
    }
    timber(dark,x,y+h+.03,z,w+.46,.144,.28)
    timber(beam,x,y+.058,z+.04,w+.12,.112,.31)
  }

  function frame() {
    for(const [index,x] of trusses.entries()) {
      layer('檐柱与梁架',4+index*.057,4.58+index*.057)
      for(const z of [-2.06,2.96]) {
        piece(z>0 ? .078:0,.35,1.82,index%2?-.14:.14,.16)
        rod('wood',wood,[x,.45,z],[x,2.96,z],.127,16,.88)
        for (const y of [.5,2.84]) rod('wood',dark,[x,y-.035,z],[x,y+.035,z],.136)
        timber(beam,x,2.875,z,.32,.15,.50)
      }
      piece(.32,.29,1.28,.022,.08)
      timber(beam,x,2.995,0,.22,.192,6.27)
      piece(.60,.25,1.16,.025,-.06)
      timber(wood,x,3.71,0,.184,.165,3.34)
      piece(.77,.23,.84,.025,.08)
      timber(beam,x,4.185,0,.15,.149,1.47)
      timber(beam,x,4.08,0,.154,.63,.153)
      for(const s of both){
        piece(.49,.24,.81,.04,s*.12)
        timber(beam,x,3.36,s*1.43,.182,.584,.176)
        timber(dark,x,3.57,s*1.43,.273,.12,.327)
        piece(.7,.19,.67)
        timber(beam,x,3.96,s*.56,.148,.372,.135)
        piece(.36,.24,.34,.03)
        for(const t of both) timber(oak,x+t*.26,2.73,s<0?-2.06:2.96,.595,.098,.114,[0,0,t*.64])
      }
    }
    // Fit doors and windows from the front of the opening.
    layer('木门与窗棂',4.29,4.71)
    piece(.19,.61,.42,-.025,0,1.58)
    entry(0,.25,2.38,1.89,2.55)
    for(const s of both){
      piece(s>0 ? .4:0,.60,.36,.028*s,0,1.33)
      windowGrid(3*s,2.04,2.395,2.39,1.58)
      timber(dark,3*s,1.2,2.471,2.64,.118,.25)
      timber(beam,s*1.48,1.64,2.532,.128,2.77,.134)
    }
    layer('檩木',4.56,4.88)
    for(let i=-2;i<=2;i++){
      piece(.19*(2-Math.abs(i))+(i>0 ? .085:0),.51,.92,.022,0)
      const z=i*1.45,y=4.5-Math.abs(z)*pitch
      rod('wood',wood,[-5.17,y,z],[5.17,y,z],.108,14)
    }
    for(let j=0;j<6;j++) {
      layer('椽子',4.77+.023*j,4.885+.023*j)
      for(let k=0;k<6;k++){
        const x=(j*6+k-17.5)*.29
        for(const s of both){
          piece(.029*k+(s>0 ? .061:0),.78,.74,0,0)
          rod('wood',oak,[x,4.65,0],[x,4.65-3.47*pitch,s*3.47],.056,8)
        }
      }
    }
  }
  // Butt adjacent courses together. The raised lips cover the seams without
  // two coplanar strips competing for the same pixels when seen from above.
  function roofStrip(width, high, start, length, sign, first, last, rows, moving=false,verge=0) {
    const count = Math.round(width/.213), span = width/count
    for(let j=first;j<last;j++){
      const a = length*j/rows, b = length*(j+1)/rows
      const z=start+sign*(a+b)/2, y=high-(a+b)*pitch/2
      const rot=[sign*roofAngle,0,0]
      for(let k=0;k<=count;k++) {
        const x=k*span-width/2
        // The raised stone verge replaces the two outer half-round tiles.
        // Keep the last pan just inside the verge, including its drip edge.
        if(verge&&k===count)break
        if(moving)piece((last-1-j)*.172+k/count*.40+(sign>0 ? .06:0),.36,.84,.065,-.04)
        if(k<count){
          const left=x+(k===0?verge/2:0),right=x+span-(k===count-1?verge/2:0)
          const center=(left+right)/2
          stone(tile,center,y-.046,z,right-left,.096,(b-a)*slope,rot)
          stone(0x41484d,center,high-b*pitch+.012,start+sign*b,right-left,.022,.024,rot)
        }
        if(verge&&k===0)continue
        part(halfRound,'stone',cap,x,y+.001,z,.053,(b-a)*slope,.059,
          [Math.PI/2+sign*roofAngle,0,0])
        if(j===rows-1){
          const edge=start+sign*length,h=high-length*pitch
          rod('stone',cap,[x,h,edge],[x,h-.019,edge+sign*.041],.062,10)
        }
      }
    }
  }
  function roof() {
    for(let i=0;i<7;i++){
      const start=5+i*.098
      layer('青瓦',start,start+.283,{roof:true})
      for(const s of both) {
        roofStrip(mainWidth,mainRidge,0,mainRun,s,(6-i)*2,(7-i)*2,14,true,vergeWidth)
        if(!i){
          piece(0,.36,.57,.01)
          timber(dark,0,3.005,3.446*s,10.58,.154,.14)
        }
        if(i===6) for(const t of both){
          piece(.37,.57,.84,.014,t*.095)
          // Vertical mitre at the ridge, so the two outer faces never overlap.
          const edge=mainRidge-mainRun*pitch
          place(t*mainWidth/2,0,0,-s*Math.PI/2)
          panel('stone',gray,[[0,mainRidge-.175],[mainRun,edge-.175],
            [mainRun,edge+.052],[0,mainRidge+.052]],0,vergeWidth)
          place()
        }
      }
    }
    layer('砖瓦脊',5.8,6,{roof:true})
    piece(0,.35,.48,0,0)
    stone(0x393d40,0,4.84,0,10.74,.126,.34)
    for(let i=0;i<27;i++) {
      piece(.14+i*.015,.34,.74)
      stone(gray,(i-13)*.394,4.971,0,.389,.161,.214)
    }
    piece(.67,.33,.53,0,0)
    stone(cap,0,5.08,0,10.78,.078,.284)
    for(const s of both) stone(gray,s*5.32,5.085,0,.17,.165,.29)
  }

  function plastering() {
    layer('细草泥抹面',6.03,6.74,{wipe:true})
    earth(plaster,0,2.04,-2.515,9.85,2.8,.037)
    // Preserve the openings. Cover only the wall faces above the plinth.
    for(const [i,j] of [[4,7],[7,15],[15,18]]) {
      for(const [a,b] of front(i)){
        earth(plaster,(a+b)/2,.64+((i+j)/2-4)*.2,2.515,b-a,(j-i)*.2,.038)
      }
    }
    for(const s of both) {
      layer('山墙抹面',6.05,6.79,{wipe:true,peel:s>0})
      place(4.93*s,0,0,-Math.PI/2)
      panel('loess',plaster,[[-2.5,.64],[2.5,.64],[2.5,3.38],[0,4.575],[-2.5,3.38]],0,.042)
      place()
      earth(plaster,s*4.72,2.04,2.515,.445,2.8,.036)
    }
  }

  function lamp(x,y,z,scale,hookY) {
    const red=0xb83218
    const bronze=0xe8ad4e
    rod('plain',dark,[x,y,z],[x,hookY,z],.011)
    part(orb,'plain',red,x,y,z,.218*scale,.245*scale,.218*scale)
    for (const s of both){
      rod('metal',bronze,[x,y+s*.207*scale,z],[x,y+s*.26*scale,z],.129*scale)
    }
    for(let i=-2;i<=2;i++){
      rod('plain',red,[x,y-.26*scale,z],[x+.018*i,y-.473*scale,z],.014*scale,5)
    }
    rod('metal',bronze,[x,y-.284*scale,z],[x,y-.326*scale,z],.048*scale)
  }
  function pot(x,y,z,size) {
    const profile=[[.02,0],[.32,0],[.38,.1],[.48,.46],[.46,.62],[.41,.71],[.30,.77],
      [.28,.83],[.32,.86],[.33,.9],[.245,.9],[.243,.78],[.28,.74],[.01,.63]]
    part(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),22),'stone',0x674538,x,y,z,size,size,size)
    rod('plain',0x372721,[x,y+.643*size,z],[x,y+.672*size,z],.254*size)
  }
  function scatter(x,z,r,count) {
    for(let i=0;i<count;i++){
      const a=random()*Math.PI*2, dx=Math.cos(a)*r*random(), dz=Math.sin(a)*r*random()
      part(pebble,'stone',i%3?rock:0xbb986d,x+dx,.014,z+dz,.025+random()*.078,.027,.025+random()*.065,[.16,a,0])
    }
    for(let i=0;i<count*.8;i++) {
      const dx=random()-.5,dz=random()-.5
      const bx=x+dx*r,bz=z+dz*r
      rod('plain',i%2?0x948342:0x72713d,[bx,0,bz],[bx+dx*.24,.078+random()*.195,bz+dz*.24],.018,4,.013)
    }
  }
  function details() {
    layer('檐下灯笼',6.65,7,{drop:.26})
    for(const s of both){
      // Hang each lantern from a rafter. Bring the cord up from below
      // the finished roof, including when the step is scrubbed backwards.
      piece(s>0 ? .18:0,.8,-.28,.09,s*.14,.17)
      lamp(6.5*.29*s,2.57,3.145,.91,4.65-3.145*pitch)
    }
    layer('檐下陈设',6.73,7,{drop:.215})
    pot(-4.01,.266,2.89,.73)
    pot(-3.54,.266,3.07,.45)
    timber(beam,3.31,.66,2.98,1.44,.082,.32)
    for(const s of both) for(const t of both) timber(wood,3.31+s*.52,.454,2.98+t*.095,.067,.40,.058,[0,0,s*.15])
    timber(oak,3.31,.49,2.98,1.13,.041,.086)
    for(let i=0;i<4;i++) {
      for(let j=0;j<4-i;j++){
        const x=-5.49+j*.159+i*.079
        const y=.085+i*.135
        rod('wood',i%2?oak:wood,[x,y,.56],[x,y,2+random()*.16],.083,9)
      }
    }
    for(const s of both){
      scatter(s*5.29,3.36,.49,38)
      scatter(s*5.53,-2.68,.37,21)
      scatter(s*4.01,-3.10,.3,17)
    }
    scatter(5.45,.49,.39,33)
  }

  function wing(s) {
    // Local front faces into the courtyard, ridge at the outside wall.
    place(s*wingX,0,wingZ,-s*Math.PI/2)
    const label=s>0?'东偏房':'西偏房'
    layer(label,7.17+(s>0 ? .078:0),7.74+(s>0 ? .078:0))
    piece(0,.32,.73,0,s*.25)
    stone(gray,0,.179,0,6.44,.358,2.7)
    piece(.21,.39,1.1,.025,s*.29)
    // All four wall heads follow the same plane inside the tile bedding.
    place(s*wingX,0,wingZ,s===1?0:Math.PI)
    const longWall=(a,b)=>panel('loess',plaster,[[a,.346],[a,wallHead(a)],
      [b,wallHead(b)],[b,.346]],0,6.38)
    longWall(-1.306,-.986)
    piece(.11,.41,1.24,.024,s*.35)
    longWall(.996,1.336)
    place(s*wingX,0,wingZ,-s*Math.PI/2)
    for(const t of both) {
      piece(t>0 ? .31:.23,.34,.91,.022)
      earth(plaster,t*3.022,1.288,0,.31,1.897,2.54)
      const mid=wingDepth/2-wingBack
      timber(beam,3.17*t,wingHead(-mid)-.142,mid,.115,.14,(wingDepth-.12)*slope,[roofAngle,0,0])
      piece(t>0 ? .43:.37,.31,1.04,.035)
      rod('wood',wood,[t*3.02,.067,1.59],[t*3.02,1.98,1.59],.095)
      piece(t>0 ? .61:.5,.36,.18,.018,-s*.8)
      windowGrid(t*1.918,1.37,1.325,1.78,1.06,8,4)
    }
    piece(.6,.34,.69,.02)
    timber(dark,0,1.963,1.59,6.67,.149,.145)
    piece(.54,.41,.24,.02,-s*.84)
    entry(0,.068,1.33,1.282,1.84)
    stone(rock,0,.051,1.523,1.73,.102,.483)
    for(const t of both) {
      place(s*wingX,0,wingZ+t*3.025, s===1?0:Math.PI)
      piece(.46,.29,.79,.018)
      panel('loess',plaster,[[-.986,2.19],[-.986,wallHead(-.986)],
        [.996,wallHead(.996)],[.996,2.19]],0,.308)
    }
    place(s*wingX,0,wingZ,-s*Math.PI/2)
    layer(label+'单坡顶',7.61+(s>0 ? .075:0),7.90+(s>0 ? .075:0))
    for(let row=11;row>=0;row--){
      piece((11-row)*.047,.38,.77,.018)
      roofStrip(wingRoof.width,wingRidge,-wingBack,wingDepth,1,row,row+1,12)
    }
    piece(.69,.31,.62,.015)
    stone(gray,0,wingRidge+.049,-wingBack,wingRoof.width+.10,.19,.214)
    place()
  }

  function yard() {
    layer('院落',yardExtension.start,yardExtension.end,{extend:true})
    earth(0xd3ad79,0,-.18,8.165,11.86,.36,yardExtension.depth)
    earth(0xa0734d,0,-.396,8.165,11.74,.076,yardExtension.depth)
    timber(dark,0,-.502,8.18,11.89,.14,8.34)
    timber(0xba854a,0,-.46,8.18,11.902,.02,yardExtension.depth)
    layer('院内石径',7.24,7.51,{drop:.12})
    for(let i=0;i<15;i++) for(let j=-1;j<=1;j++){
      piece(i*.047+(j+1)*.045,.25,.56,.08)
      stone(0xb19e82,j*.494,0,4.05+i*.559,.476,.035,.542,[0,(random()-.5)*.036,0])
    }
    for(const s of both){
      wing(s)
      // Turn the north ends in to meet the narrower main gables.
      // Both side runs extend into the wing walls (z = 4.08 to 10.46).
      layer('夯土院墙',7.41,7.94)
      const wall=(x,z,w,d,at)=>{
        for(let j=0;j<9;j++){
          piece(at+j*.053,.26,.47,0,0)
          earth(0xc69c67,x*s,.089+j*.178,z,w,.178,d)
        }
        piece(at+.54,.26,.57,0,0)
        stone(gray,x*s,1.636,z,w+.054,.085,d+.072)
      }
      wall(5.265,2.28,.868,.35,0)
      wall(5.51,3.302,.338,1.764,.042)
      wall(5.51,10.967,.338,1.218,.116)
      wall(3.37,11.72,4.63,.358,.186)
      layer('墙脚草木',7.7,7.97)
      scatter(s*2.42,10.78,.51,37)
    }
    layer('砖门楼',7.72,8,{drop:.42})
    piece(.24,.46,.75,.03)
    const {width,ridge,z,run,capHeight}=gateRoof
    entry(0,.04,z-.01,1.78,2.014)
    // Bridge the posts with a pitched head, seated just inside the tile bed.
    piece(.45,.32,.68,.015,0)
    place(0,0,z,-Math.PI/2)
    const peak=ridge-.078, heel=peak-.31*pitch
    panel('wood',dark,[[-.31,2.141],[.31,2.141],[.31,heel],[0,peak],[-.31,heel]],0,width-.26)
    place()
    for(const s of both) {
      for(let j=0;j<17;j++){
        piece(.024*j,.23,.66,.04)
        stone(gray,s*1.117,.066+j*.132,z,.432,.128,.567)
      }
      piece(.65,.34,-.21,.035,0,.16)
      lamp(s*1.20,1.81,z+.369,.61,ridge-.369*pitch-.082)
      piece(.55,.34,.87,.035)
      roofStrip(width,ridge,z,run,s,0,3,3)
    }
    piece(.76,.24,.73,.03)
    // Bed the gate ridge into both pans, including the spaces between rolls.
    stone(gray,0,ridge+capHeight-.076,z,width+.07,.152,.169)
    piece(.42,.5,.75)
    pot(-1.86,.014,10.38,.914)
    pot(-1.32,.014,10.4,.44)
  }

  site()
  masonry()
  frame()
  roof()
  plastering()
  details()
  yard()
  kit.flush()
  return kit
}
