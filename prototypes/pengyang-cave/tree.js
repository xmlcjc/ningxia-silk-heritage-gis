import {smooth} from './terrain.js'

const {sin,cos,PI}=Math
const bark=0x63412d
const sun=[0xa49a36,0xb69332,0xd9942b,0xcc6823,0xd6a43a,0xdb7927,0xb05829]
const shade=[0x685e24,0x82762f,0x90732c,0x875021,0x9b5826]

// Branches fork at different heights on a bent trunk. Short leafy shoots
// follow each leader so the spaces between the boughs stay open.
export function persimmon(w,parent){
  const {batch,rand,pick,moves}=w
  const tree=batch(parent,'院中柿树',({rod,round,leaf,gem})=>{
    const tau=2*PI
    const step=([x,y,z],a,d,dy)=>[x+cos(a)*d,y+dy,z+sin(a)*d]
    const branch=(a,b,r)=>{
      rod(a,b,r,bark,'wood',true)
      if(r>.045)round(b,[r*.74,r*.77,r*.74],bark,'wood')
    }
    const trunk=[[0,-.03,0],[-.07,.54,.06],[.07,1.21,.04],[.03,1.69,-.09],
      [.21,2.12,-.16],[.19,2.61,-.06],[.34,3.15,-.16]]
    for(let j=1;j<trunk.length;j++)branch(trunk[j-1],trunk[j],[0,.208,.159,.135,.108,.081,.057][j])
    for(let j=0;j<8;j++){
      const a=tau*j/8+rand()*.25
      branch([-.035,.32,.03],step([0,0,0],a,.26+rand()*.24,-.02),.094)
    }
    function blade(p,a,size,lift,tint){
      const q=step(p,a,size,lift)
      const mid=step(p,a,size*.45,lift*.54+size*.13)
      const spread=size*(.2+.1*rand())
      const l=step(mid,a-PI/2,spread,-.018),r=step(mid,a+PI/2,spread,.005)
      leaf(p,r,l,tint)
      leaf(l,r,q,tint)
    }
    function shoot(p,a,span,rise){
      const end=step(p,a,span,rise)
      rod(p,end,.009,bark,'wood',true)
      const tint=pick(sun)
      for(let j=0;j<12;j++){
        const s=.11+j*.073
        const base=step(p,a,span*s,rise*s)
        const color=rand()<.36?pick(shade):rand()>.7?pick(sun):tint
        blade(base,a+(j%2?1:-1)*(.48+rand()*1.05),.109+.079*rand(),rand()*.128-.085,color)
      }
      if(rand()<.19){
        const [x,y,z]=end
        rod(end,[x,y-.074,z],.007,bark)
        round([x,y-.117,z],[.069,.058,.067],pick([0xdb5312,0xe87717,0xcf450f]))
        gem([x,y-.065,z],[.048,.02,.051],0x5b5728)
      }
    }
    for(const [j,a,d,h] of [[2,.42,1.18,.91],[2,3.5,.88,1.11],[3,1.86,.96,.99],
      [3,5.32,1.04,1.09],[4,2.65,.78,1.05],[4,.94,.84,.98],
      [5,4.09,.72,.83],[5,.1,.69,.82],[6,2.1,.43,.68]]){
      const start=trunk[j],joint=step(start,a-.19,d*.49,h*.67)
      branch(start,joint,.078-(j-2)*.009)
      const tip=step(joint,a+.17,d*.52,h*.33)
      branch(joint,tip,.047-(j-2)*.005)
      for(let k=0;k<5;k++){
        const origin=k<2?joint:tip
        const dir=a+(k%2?1:-1)*(.27+rand()*1.26)
        const fork=step(origin,dir,.18+rand()*.26,.16+rand()*.41)
        branch(origin,fork,.022)
        for(let l=0;l<6;l++){
          const axis=dir+l*2.4
          const end=step(fork,axis,.1+.18*rand(),rand()*.28-.04)
          branch(fork,end,.014)
          shoot(end,axis+.31,.14+.18*rand(),rand()*.26-.09)
          if(l%2===0)shoot(end,axis-.95,.185,rand()*.28)
        }
      }
    }
    for(let j=0;j<85;j++){
      const p=step([0,.013,0],tau*rand(),.3+1.03*rand(),0)
      blade(p,rand()*tau,.09+.073*rand(),0,pick(sun))
    }
  })
  tree.position.set(-3.84,0,2.61)
  moves.push(t=>{
    const f=smooth(3.44,3.89,t)
    tree.visible=f>0
    tree.scale.set(.87*f,f,.91*f)
  })
}
