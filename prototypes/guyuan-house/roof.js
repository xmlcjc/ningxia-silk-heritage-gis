// The construction model and the winter scene share the same roof planes.
// Heights are measured at the ridge centreline. Runs are horizontal distances.
export const pitch = .48
export const mainRoof = { width:10.54, ridge:4.793, run:3.56, verge:.12 }
export const wingRoof = { width:6.85, ridge:3.71, run:3.45, back:1.58, x:4.23, z:7.27 }
export const gateRoof = { width:2.99, ridge:2.555, run:.571, z:11.72, capHeight:.122 }
export const wingHead = outward => wingRoof.ridge - (wingRoof.back-outward)*pitch
