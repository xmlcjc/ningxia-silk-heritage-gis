// Original patterns in local hinge coordinates. Positive y runs down the hide.
const ink='#32161b', wine='#7f1619', red='#c5331b', gold='#ffbc44', jade='#09645a',
  light='#ffe1a1', green='#549147', blue='#193c48', flesh='#ffc778'
const path=(d,fill='none',stroke=ink,w=2)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`
const dot=(x,y,r,fill=gold,w=1.3,stroke=ink)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`
const group=(x,y,a,body,sx=1,sy=sx)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${sx} ${sy})">${body}</g>`
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const satin=(d,c=gold,w=1.7)=>path(d,'none',c,w)
const aperture=(d)=>path(d,'black','none',0)
const pierce=(x,y,r)=>dot(x,y,r,'black',0)
function flower(x,y,r,color=red,n=8) {
  const petals=repeat(n,i=>group(0,0,i*360/n,
    path('M0 -3 Q-7 -13 0 -16 Q7 -13 0 -3Z',color,ink,1.3)+satin('M0 -6 Q-2 -10 0 -13',light,1.35)))
  return group(x,y,0,dot(0,0,19,gold)+dot(0,0,17,wine,1)+petals+dot(0,0,5,gold)+dot(0,0,2,jade,.6),r/19)
}
function rosette(x,y,r,n=8) {
  return group(x,y,0,repeat(n,i=>group(0,0,i*360/n,aperture('M0 -7 Q-4 -12 0 -15 Q4 -12 0 -7Z'))),r/19)
}
function fringe(x,y,l,c=red) {
  return group(x,y,0,dot(0,0,4,gold)+dot(0,6,3,jade)+path(`M0 8 Q-3 9 -6 ${l} L0 ${l-4} L5 ${l} Q3 11 0 8Z`,c,ink,1.6)+
    satin(`M-2 12 L-3 ${l-5} M1 12 L2 ${l-6}`,gold,1))
}
function feather(a,scale) {
  const f=t=>[ -12-293*t, -144-178*t+122*t*t+70*t*t*t ]
  const points=Array.from({length:64},(_,i)=>f(i/63))
  const line='M'+points.map(p=>p.join(' ')).join(' L')
  return group(-12,-144,a,group(12,144,0,
    satin(line,ink,4.3)+repeat(31,i=>{
      const t=(i+1)/32,[x,y]=f(t),angle=Math.atan2(-178+244*t+210*t*t,-293)*180/Math.PI
      return group(x,y,angle,path('M-6 0Q1 -10 11 -12 L5 -3 L11 -3 L7 0 L11 7 Q0 6 -6 0Z',i%3===0?red:i%3===1?jade:gold,ink,1.3),.65+Math.sin(t*Math.PI)*.48)
    })+satin(line,gold,1.25)+group(-304,-130,139,path('M-25 0Q-3 -24 21 0Q-6 20 -25 0Z',jade)+dot(-2,0,7,gold)+dot(-1,0,4,wine))),scale)
}

function head() {
  const face='M-16 8L-13 -33 Q-45 -59 -26 -98 Q-9 -124 45 -103 Q64 -96 58 -78 L57 -72 Q60 -65 68 -57 Q68 -54 60 -54 L62 -49 L58 -47 L61 -44 L58 -40 Q61 -32 55 -30 Q42 -28 27 -37 L20 -29 L21 9 Q4 24 -16 8Z'
  const crest='M-49 -73 Q-84 -105 -61 -129 L-80 -147 Q-62 -149 -44 -142 Q-42 -166 -27 -168 L-15 -153 Q0 -179 14 -177 L19 -159 Q45 -172 51 -155 L42 -145 Q76 -145 62 -120 L72 -113 L56 -95 Q25 -112 -11 -77Z'
  const veil='M-26 -96 Q-53 -86 -66 -64 Q-99 -4 -159 -59 Q-119 -33 -117 -71 Q-105 -54 -91 -82 Q-62 -132 -26 -96Z'
  let art=feather(0,1)+feather(-12,.86)+path(veil,red)+satin('M-41 -94 C-89 -100 -77 -11 -143 -49',gold,3)+
    path('M-29 -79 Q-44 -16 -98 -15 L-90 -27 Q-114 -17 -143 -32 Q-91 6 -69 -2 Q-20 -10 -15 -71Z',jade)+
    satin('M-27 -62 Q-49 -2 -95 -9',gold)+path(face,flesh,ink,3)+
    path('M-18 -46 Q-1 -28 18 -34 L24 -50 Q11 -44 9 -62 L29 -97 L-16 -105Z',ink)+
    path('M-22 -40 Q-55 -55 -39 -92 Q-13 -129 50 -104 L28 -90 Q13 -78 13 -58 Q0 -48 -1 -36Z',ink)+
    path('M-1 -63 Q12 -68 10 -52 Q7 -39 -1 -47 Q-12 -57 -1 -63Z',flesh)+
    satin('M1 -50Q-7 -55 2 -58L5 -55',wine,1.6)+
    path('M15 -87Q35 -80 50 -80Q54 -80 56 -75Q35 -75 15 -87Z',ink,ink,1)+
    path('M17 -76 Q37 -66 54 -68 Q49 -62 37 -63 Q27 -66 17 -76Z',ink,ink,1)+dot(47,-66,3.5,ink,.4)+dot(48,-67,1,light,0)+
    satin('M54 -73 Q60 -60 64 -58 L57 -57',wine,1.4)+path('M49 -49 L61 -50 L58 -47 L60 -45 Q55 -43 49 -49Z',red,wine,1)+
    satin('M25 -57 Q33 -52 40 -55',red,1.5)+satin('M24 -38Q37 -30 46 -31',wine)+
    path(crest,wine,ink,3)+path('M-63 -124 Q-13 -112 0 -160 Q4 -122 54 -140 L39 -113 L9 -94 L-30 -81Z',jade)+
    path('M-65 -142 Q-28 -147 -34 -105 Q-31 -127 1 -132 L-9 -102 Q20 -136 52 -121 Q5 -109 -18 -80Z',gold)+
    satin('M-28 -83Q8 -134 65 -108',ink,9)+satin('M-28 -83 Q8 -134 65 -108',gold,5)+
    repeat(12,i=>dot(-24+7.4*i,-89-6.7*i+.45*i*i,2.2,i%2?jade:light,.75))+
    flower(-50,-126,15,red)+flower(-24,-155,15,jade)+flower(7,-169,17,red)+flower(37,-155,14,jade)+flower(56,-132,13)+
    flower(-8,-132,19,red)+flower(22,-131,11,green,6)+flower(-29,-100,23,red,10)+flower(-54,-88,13,jade)+
    flower(60,-106,10,jade,6)+fringe(68,-100,35)+fringe(-42,-82,48)+fringe(-54,-76,53,jade)+fringe(-64,-73,36)+
    dot(0,-43,5,jade)+fringe(0,-37,38)+satin('M12 -27L11 -12 M-7 -27 L-7 -15',wine)
  const cuts=rosette(-29,-100,23,10)+rosette(-8,-132,19)+rosette(7,-169,17)+rosette(-50,-126,15)+
    aperture('M20 -82Q41 -73 53 -74 Q52 -69 34 -71Z M15 -72 Q34 -57 52 -61 L55 -54 L48 -51 Q28 -49 15 -72Z M14 -67Q21 -50 46 -49Q47 -42 53 -39Q28 -36 14 -55Z M22 -93Q37 -103 53 -98L54 -83Q38 -84 22 -93Z')+
    repeat(7,i=>pierce(-92+6.5*i,-53-4.8*i,2.3))
  return {art,cuts,box:[-336,-234,420,254]}
}
function body() {
  const coat='M-31 -7 Q-31 -45 -56 -94 L-63 -119 Q-81 -142 -62 -159 L-20 -178 Q-4 -198 27 -184 L52 -162 Q65 -151 57 -129 Q75 -111 54 -90 L36 -49 L39 9 Q3 24 -31 -7Z'
  let art=path(coat,red,ink,3)+path('M-44 -72L-67 -149L-24 -173 L10 -141 L50 -169 L60 -142L8 -91Z',jade)+
    path('M-28 -172 Q7 -129 52 -152 L48 -135 Q8 -112 -44 -163Z',gold)+
    path('M-14 -183Q15 -159 43 -165 L52 -151 Q4 -145 -37 -177Z',wine)+
    satin('M-22 -178Q11 -155 47 -160',gold,2.5)+
    path('M-47 -89 L10 -48 L55 -85 L47 -64 L8 -29 L-39 -61Z',blue)+
    repeat(3,i=>satin(`M-38 ${-61+i*9} L8 ${-31+i*8} L43 ${-63+i*9}`,gold,3))+
    flower(12,-95,36,jade,12)+flower(12,-95,21,red)+flower(-34,-117,17,jade)+flower(51,-109,11)+
    repeat(6,i=>dot(-25+i*11,-151+i*4-i*i*.3,3,light,1))
  let cuts=rosette(12,-95,35,12)+rosette(-34,-117,17)+repeat(7,i=>pierce(-27+i*10,-57+Math.sin(i*.5)*16,2.8))
  return {box:[-80,-199,160,229],art,cuts}
}
function skirt() {
  const panel='M-36 -26 Q-54 27 -116 86 Q-101 104 -80 95 Q-80 111 -59 112 Q-49 132 -25 119 Q-15 138 9 129 Q34 140 54 118 Q67 123 80 107 Q99 115 115 89 Q64 43 39 -26Z'
  const ribbon='M-35 -14 C-123 -9 -109 113 -237 37 Q-227 70 -201 82 L-227 90 C-130 141 -87 44 -24 22Z'
  let art=path(ribbon,red,ink,3)+satin('M-36 -6C-122 13 -123 118 -225 56 M-44 19Q-164 126 -209 91',gold,3)+
    path('M-40 -6 C-125 19 -110 166 -192 121 Q-173 140 -149 145 L-165 155 C-89 170 -95 99 -31 30Z',jade)+
    satin('M-149 148 Q-101 144 -95 74',gold,3)+path(panel,wine,ink,3)
  let cuts=''
  for(let i=-2;i<=2;i++){
    const k=[-2,2,-1,1,0][i+2], angle=-k*21
    const len= k===0?1:.96
    art+=group(0,-12,angle,path('M-9 4 L-27 116 Q-21 134 0 141 Q21 134 27 116 L9 4Z',k%2?jade:red)+
      satin('M-7 15 L-21 115 L0 133 L21 115 L7 15',gold,3)+flower(0,89,18,k%2?red:jade)+
      path('M0 29 Q-23 57 0 70 Q23 57 0 29Z',gold)+satin('M-13 113 L0 122 L13 113',light,2.5)+
      fringe(0,140,23,k%2?jade:red),1,len)
    cuts+=group(0,-12,angle,rosette(0,89,18)+aperture('M0 38 Q-12 58 0 65Q12 58 0 38Z M-15 109L0 114 L15 109 L0 119Z'),1,len)
  }
  art+=path('M-44 -29L44 -27 L48 -2 L-44 0Z',blue)+repeat(7,i=>dot(-37+12*i,-14,5,gold))+flower(3,-13,20,jade)+flower(3,-13,11,red)
  return {box:[-248,-40,380,209],art,cuts}
}

function upper() {
  const art=path('M-23 -4Q0 -45 24 -5L28 48L16 93Q0 120 -15 93L-30 53Z',red)+
    path('M-29 47Q0 66 30 47L21 73Q0 90 -22 73Z',jade)+
    path('M-37 5Q-23 -31 0 -26Q24 -28 37 7 L28 8 L36 21 L26 22 L30 37 L0 51 L-30 37 L-25 22 L-36 21 L-28 10Z',wine)+
    satin('M-27 32L0 43L27 32 M-28 16L0 30L28 16 M-25 56L0 67L25 56 M-18 73L0 80L18 73',gold,3)+
    flower(0,6,24,jade,10)+flower(0,6,12)+dot(0,94,9,gold)+repeat(7,i=>dot(-18+6*i,34-Math.abs(i-3)*2.8,2.5,light,1))
  const cuts=rosette(0,6,23,10)+repeat(7,i=>pierce(-18+i*6,73-Math.abs(i-3)*2,2.1))
  return {box:[-42,-34,84,150],art,cuts}
}
function lower() {
  const art=path('M-16 0Q-12 -30 13 -8L26 17L17 78Q9 123 -12 98L-24 18Z',jade)+
    path('M-28 9Q-4 24 27 9L24 31L0 44L-26 31Z',red)+
    satin('M-24 17L0 31L24 17 M-20 29L0 39L21 29 M-17 64L-14 82L12 82L18 63',gold,3)+
    flower(0,54,17,red)+path('M-18 74L18 74L16 92L-16 92Z',wine)+
    repeat(5,i=>dot(-12+6*i,83,2.6,light,.9))
  return {box:[-34,-22,68,137],art,cuts:rosette(0,54,17)+repeat(5,i=>pierce(-12+i*6,26-Math.abs(i-2)*3.5,1.8))}
}
function hand() {
  const art=path('M-8 -5Q1 -17 9 -4L9 10L20 22Q23 29 17 27L10 21L7 27L16 44Q17 50 12 48L5 39 L6 53 Q4 58 1 54L-2 40L-4 51Q-8 55 -9 48L-10 37L-14 44Q-19 47 -18 40L-14 23Z',flesh,ink,1.9)+
    satin('M-8 13Q2 8 9 16 M-7 22Q1 26 3 33',wine,1.3)+path('M-12 2L11 2L12 10L-11 10Z',gold)
  return {box:[-22,-16,48,78],art,cuts:''}
}
function thigh() {
  const art=path('M-24 5Q-18 -35 16 -18Q39 0 28 49L38 71L30 76L34 89L22 121 Q0 165 -21 126 L-38 78L-29 67Z',wine)+
    repeat(4,i=>satin(`M${i*11-18} 14Q${i*12-10} 57 ${i*12-22} 89`,red,6))+
    path('M-37 75L0 91L35 75L27 108 L0 122L-28 108Z',jade)+
    satin('M-33 82L0 98L31 82 M-24 106L0 116L24 106',gold,3)+flower(0,94,18,red)
  return {box:[-46,-29,92,182],art,cuts:rosette(0,94,18)+repeat(5,i=>pierce(i*9-18,69,2.7))}
}
function shin() {
  const art=path('M-20 -2Q4 -35 24 -3L33 16L25 26 L19 85 L13 118Q-2 143 -16 119L-23 48 L-32 17Z',blue)+
    path('M-32 3L0 21L32 3L26 31L0 51L-27 31Z',red)+
    satin('M-29 10L0 29L29 10 M-25 26L0 42L25 26 M-20 43 L-14 93 L14 93 L19 43',gold,3)+
    flower(0,20,15,jade)+flower(0,60,16,red)+
    path('M-20 85L20 85L17 103L-18 103Z',red)+repeat(5,i=>dot(i*7-14,94,2.6,light,.8))
  return {box:[-39,-24,78,162],art,cuts:rosette(0,20,15)+rosette(0,60,16)}
}
function boot() {
  const art=path('M-19 -14L18 -14Q19 15 43 11Q56 12 57 -1Q77 11 56 30Q41 38 -24 34L-24 17Z',ink)+
    path('M-20 22 Q23 30 49 22 Q59 19 61 13L55 29 Q28 37 -22 32Z',gold)+
    satin('M-12 14 Q12 8 25 16T53 13',red,3)+satin('M-15 -8L15 -8',gold,3)+flower(21,13,8,jade,6)
  return {box:[-30,-20,104,62],art,cuts:aperture('M-12 16Q-3 12 9 16Q-3 20 -12 16Z')}
}
export const patterns={head:head(),body:body(),skirt:skirt(),upper:upper(),lower:lower(),hand:hand(),thigh:thigh(),shin:shin(),boot:boot()}
export function vector({art,cuts,box:[x,y,w,h]},scale=3) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w*scale}" height="${h*scale}" viewBox="${x} ${y} ${w} ${h}" stroke-linejoin="round" stroke-linecap="round"><defs><mask id="cut" maskUnits="userSpaceOnUse" x="${x}" y="${y}" width="${w}" height="${h}"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="white"/>${cuts}</mask></defs><g mask="url(#cut)">${art}</g></svg>`
}