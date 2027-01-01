import * as T from 'three'

// Measurements are illustrative. +Y is up and +Z faces the south entrance.
// Bake repetitive details into a few indexed meshes for each moving assembly.
export function workshop() {
  const root = new T.Group()
  root.name = '固原三合院'
  const layers = []
  const materials = {}
  for (const name of ['loess', 'stone', 'wood', 'plain', 'metal']) {
    materials[name] = new T.MeshStandardMaterial({
      name, vertexColors: true, roughness: name === 'metal' ? .42 : .89,
      metalness: name === 'metal' ? .58 : 0
    })
  }
  let seed = 23607
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const V = T.Vector3, up = new V(0, 1, 0)
  const cube = new T.BoxGeometry()
  const vec = new V(), normal = new V(), matrix = new T.Matrix4(), normalMatrix = new T.Matrix3()
  let bins, group, motion, frame = new T.Matrix4()
  // A logical piece may include more than one material (e.g. a post and its collars).
  // Keep spans in the merged buffers so hundreds of bricks need no separate draws.
  function piece(start, duration, height, tilt=.1, slide=.12, forward=0) {
    motion={ start, duration, height, tilt, slide, forward, center:new V(), count:0 }
  }
  function place(x = 0, y = 0, z = 0, yaw = 0) {
    frame = new T.Matrix4().makeRotationY(yaw).setPosition(x, y, z)
  }
  function flush() {
    if (!bins) return
    for (const [material, data] of bins) {
      const geo = new T.BufferGeometry()
      for (const key of ['position', 'normal', 'uv', 'color']) {
        geo.setAttribute(key, new T.Float32BufferAttribute(data[key], key === 'uv' ? 2 : 3))
      }
      geo.setIndex(data.index)
      if(data.spans.length){
        const {position,normal}=geo.attributes
        layers.at(-1).batches.push({geo,spans:data.spans,positions:position.array.slice(),normals:normal.array.slice()})
      }
      const mesh = new T.Mesh(geo, materials[material])
      mesh.name = group.name + ' · ' + material
      mesh.castShadow = mesh.receiveShadow = true
      group.add(mesh)
    }
    const bounds = new T.Box3().setFromObject(group)
    layers.at(-1).base = bounds.min.y
    bins = null
  }
  function layer(name, start, end, options = {}) {
    flush()
    group = new T.Group()
    group.name = name
    root.add(group)
    motion=null
    layers.push({ group, start, end, batches:[], ...options })
    bins = new Map()
  }
  function part(geo, material, tint, x, y, z, w = 1, h = 1, d = 1, rot = null) {
    if (!bins.has(material)) bins.set(material, {position: [], normal: [], uv: [], color: [], index: [], spans:[]})
    const bin = bins.get(material)
    const base = bin.position.length / 3
    const color = new T.Color(tint)
    const variation = material === 'plain' || material === 'metal' ? 1 : .86 + random() * .27
    const u = random(), v = random()
    const q = rot?.isQuaternion ? rot : new T.Quaternion().setFromEuler(new T.Euler(...(rot || [])))
    matrix.compose(new V(x, y, z), q, new V(w, h, d)).premultiply(frame)
    normalMatrix.getNormalMatrix(matrix)
    const {position, normal: normals, uv} = geo.attributes
    if(motion){
      motion.center.lerp(vec.setFromMatrixPosition(matrix),1/++motion.count)
      const last=bin.spans.at(-1)
      if(last?.motion===motion)last.end+=position.count*3
      else bin.spans.push({motion,first:base*3,end:(base+position.count)*3})
    }
    for (let i = 0; i < position.count; ++i) {
      vec.fromBufferAttribute(position, i)
      normal.fromBufferAttribute(normals, i)
      let a = uv.getX(i), b = uv.getY(i)
      if (geo === cube) {
        const wide = normal.x ? d : w
        const high = normal.y ? d : h
        if (material === 'wood' && high > wide) [a, b] = [b, a]
        const texel = material === 'wood' ? 2.65 : 1.45
        a *= (material === 'wood' ? Math.max(wide, high) : wide) / texel
        b *= (material === 'wood' ? Math.min(wide, high) : high) / texel
      } else if (material === 'wood') [a,b] = [b * h / 3, a * w * 1.7]
      bin.uv.push(a+u, b+v)
      vec.applyMatrix4(matrix)
      normal.applyNormalMatrix(normalMatrix)
      const occlusion = T.MathUtils.lerp(.68, 1, T.MathUtils.smoothstep(vec.y, 0, 1.1))
      const light = (y <= 0 ? 1 : occlusion) * variation
      bin.color.push(color.r*light, color.g*light, color.b*light)
      bin.position.push(vec.x, vec.y, vec.z)
      bin.normal.push(normal.x, normal.y, normal.z)
    }
    if (geo.index) {
      for (const index of geo.index.array) bin.index.push(index + base)
    } else {
      for (let i = 0; i < position.count; i++) bin.index.push(i+base)
    }
  }
  const box = (mat, tint, x, y, z, w, h, d, rot) => part(cube, mat, tint, x,y,z,w,h,d,rot)
  const circle = new Map()
  function rod(mat, tint, a, b, radius, segments = 12, taper = 1) {
    const key = segments + '/' + taper
    if (!circle.has(key)) circle.set(key, new T.CylinderGeometry(taper, 1, 1, segments))
    const start = new V(...a), end = new V(...b)
    const mid = start.clone().lerp(end, .5), dir = end.sub(start)
    const q = new T.Quaternion().setFromUnitVectors(up, dir.clone().normalize())
    part(circle.get(key), mat, tint, mid.x, mid.y, mid.z, radius, dir.length(), radius, q)
  }
  function panel(mat, tint, coords, z, depth) {
    const shape = new T.Shape(coords.map(([x,y]) => new T.Vector2(x,y)))
    const geo = new T.ExtrudeGeometry(shape, {depth, bevelEnabled:false})
    part(geo, mat, tint, 0, 0, z-depth/2)
    geo.dispose()
  }
  return {root, layers, materials, layer, flush, place, part, piece, box, panel, rod, random}
}
