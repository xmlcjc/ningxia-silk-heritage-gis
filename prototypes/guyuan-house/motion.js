import { MathUtils } from 'three'
const { smoothstep, lerp } = MathUtils

export const steps = [
  ['选址','定出主房的位置','木桩之间牵起准线，围出主房的轮廓。门朝南开，东西两侧留给偏房。','动土筑台',[0,.48,1.55]],
  ['动土','筑出台基','沿准线整地筑台。在前檐和后墙附近安置柱础，留出进门的踏步。','打胡墼',[0,.55,0]],
  ['打胡墼','用木模打土坯','把和好的泥填进木模，压实后脱模、晾干。这样制成的土坯，当地叫胡墼（jī）。','砌起墙体',[0,.89,.55]],
  ['砌墙','先砌碱砖，再垒胡墼','墙脚先砌三至五层碱砖，这里取四层。上面用掺粗麦草的泥浆错缝垒砌土坯。','立柱架梁',[0,2.7,2.4]],
  ['立木','立柱、架梁、排椽','柱子落在石础上，梁上架檩，檩上排椽。沿屋脊看，两面屋坡的骨架已经成形。','铺青瓦',[0,4.32,.98]],
  ['铺瓦','从檐口铺到屋脊','两坡的青瓦从下往上逐行铺好，最后合上砖瓦脊。固原民居的脊上不设吻兽。','抹草泥',[4.91,1.8,1.17]],
  ['抹泥','抹上细草泥','在墙面抹上掺了细麦草和麦薏的泥。主房落成，向南展开院落，看看两侧的偏房。','展开三合院',[0,.20,3.52]]
]

export const views = {
  home:  {theta:.51, elev:.392, title:'双坡顶安架房', text:'主房坐北朝南，屋脊把青瓦顶分成前后两坡。点击构件查看名称，或从选址开始，亲手搭起这座民居。'},
  frame: {theta:.57, elev:.50, title:'揭瓦看木架', text:'青瓦揭去后，可以看见密排的椽子。沿屋脊方向横贯各榀梁架的圆木叫檩，承托着椽子。'},
  cut:   {theta:1.10, elev:.295, title:'剖看东山墙', text:'移开部分山墙，露出下方的四层碱砖和上方的胡墼。转到正面，还能看见细草泥抹面。'},
  yard:  {theta:.40, elev:.69, title:'一座三合院', text:'双坡顶主房居北，东西两侧各有一座单坡顶趄厦房。院墙接住三面房屋，南面留出门楼。再往远处看，村路把各家院落连在一起。'},
  village: {theta:.22,elev:.33,title:'冬日村落',text:'十五户人家依坡而建。各家院门前的小径汇入村道，坡上是层层梯田。点选一户看近景，或切换天气观察雪地上的日影。'}
}

export const stageDuration=[0,400,1650,1720,3150,2850,2550,1730,2640]
export const yardExtension={start:7.01,end:7.29,depth:8.35}

export function plinthDepth(step) {
  return yardExtension.depth*smoothstep(step,yardExtension.start,yardExtension.end)
}

// A piece keeps its shape as it travels. The brief entrance scales uniformly
// around its own centre. A small, damped rebound finishes exactly at rest.
export function flight(t) {
  if(t<=0)return 1
  if(t>=1)return 0
  if(t<.79)return 1-Math.pow(t/.79,1.68)
  const u=(t-.79)/.21
  return .048*4*u*(1-u)
}
function assemble(batch,progress){
  const {geo,spans,positions,normals}=batch
  if(batch.progress===progress)return
  batch.progress=progress
  const {position,normal}=geo.attributes
  const p=position.array,n=normal.array
  if(progress===1){
    p.set(positions)
    n.set(normals)
  }else for(const {motion,first,end} of spans){
    const {start,duration,height,tilt,slide,forward,center}=motion
    const t=MathUtils.clamp((progress-start)/duration,0,1)
    if(t===1){
      p.set(positions.subarray(first,end),first)
      n.set(normals.subarray(first,end),first)
      continue
    }
    const rise=flight(t)
    const size=smoothstep(t,0,.19)
    const drift=1-smoothstep(t,.04,.76)
    const a=tilt*drift,c=Math.cos(a),s=Math.sin(a)
    const x=center.x+slide*drift,y=center.y+height*rise,z=center.z+forward*drift
    for(let i=first;i<end;i+=3){
      const u=positions[i]-center.x,v=positions[i+1]-center.y
      p[i]=x+size*(c*u-s*v)
      p[i+1]=y+size*(s*u+c*v)
      p[i+2]=z+size*(positions[i+2]-center.z)
      n[i]=c*normals[i]-s*normals[i+1]
      n[i+1]=s*normals[i]+c*normals[i+1]
    }
  }
  position.needsUpdate=normal.needsUpdate=true
  geo.boundingSphere=geo.boundingBox=null
}

export function arrange(layers, step, lift=0, cut=0) {
  // On a direct jump to the cutaway, the upper bricks travel up as they
  // leave. Give them headroom first, and reseat them before the roof returns.
  const opening = Math.min(cut, smoothstep(lift,.48,.93))
  for(const {group,start,end,until,roof,peel,cut:corner,drop=.29,wipe,extend,base,batches} of layers) {
    const progress = start === 0 ? 1 : MathUtils.clamp((step-start)/(end-start),0,1)
    const leave = until ? smoothstep(step,until-.21,until) : 0
    group.visible = progress>0 && leave<1 && !(roof && lift>=1) && !((peel || corner) && opening>=1)
    const reveal = 1 - (peel || corner ? opening : leave)
    const scale = Math.max(.0001, smoothstep(progress,0,1)*reveal)
    group.scale.set(1,1,1)
    group.position.set(0,0,0)
    if(batches.length){
      if(group.visible)for(const batch of batches)assemble(batch,progress*reveal)
      if(roof)group.position.y=lift*1.72
    }else if(extend){
      group.scale.z=scale
      group.position.z=3.99*(1-scale)
    }else if(wipe) {
      group.scale.y=scale
      group.position.y=.64*(1-scale)
    }else if(start>0 || until){
      group.position.y=drop*(1-progress)+base*(1-scale)
      group.scale.y=scale
    }
  }
}

// Interpolate the focus and camera only while an operation changes the view.
export function focus(step,cut,print=false) {
  const yard=smoothstep(step,7,8)
  const close=smoothstep(step,2,3)*(1-smoothstep(step,3,4))
  const centre=print ? .16+4.27*yard : .17+plinthDepth(step)/2
  return {
    x:3.94*cut, y:lerp(.11,1.96,smoothstep(step,3,4.65))-.64*yard+.30*cut,
    z:centre+.56*cut+.24*close,
    extent:1-.44*close
  }
}
