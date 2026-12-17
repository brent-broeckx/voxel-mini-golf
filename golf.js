export const courses = [
  ['Pine Bend', 2, [
    '.............',
    '........=====',
    '.......======',
    '....=======H=',
    '============.',
    '=S=====......',
    '=====........',
    '.===.........',
    '.............']],
  ['Turbo Trail', 3, [
    '.........====',
    '.........==H=',
    '.........====',
    '.........==^=',
    '.........====',
    '============.',
    '=S==>=======.',
    '============.',
    '.............']],
  ['Twin Tides', 2, [
    '.............',
    '......======.',
    '......=O==H=.',
    '......======.',
    '.............',
    '.======......',
    '.=S==O=......',
    '.======......',
    '.............']],
  ['Clockwork Cove', 3, [
    '.............',
    '.......======',
    '.......===H==',
    '.......==T===',
    '....========.',
    '========.....',
    '=S==T===.....',
    '========.....',
    '.............']],
  ['Island Express', 3, [
    '.....========',
    '.....=O=>=TH=',
    '.....========',
    '.............',
    '.....====....',
    '.....==O=....',
    '=========....',
    '=S=>==T==....',
    '=========....']]
].map(([name,par,rows]) => ({name,par,map:rows.join('')}))

export const width = 13, height = 9, radius = .19
export const point = i => ({x:i%width,z:Math.floor(i/width)})
export const directions = {'>':[1,0], '<':[-1,0], '^':[0,-1], v:[0,1]}
export const tiles = '.=SHO>T<^v'

export function validate(map) {
  if (map.length !== width*height || [...map].some(t=>!tiles.includes(t)))
    return 'Invalid hole layout'
  for (const t of 'SH') if (map.split(t).length !== 2)
    return 'Place one tee and one cup'
  if (![1,3].includes(map.split('O').length)) return 'Place two portals or remove both'
}

export function courseData(map) {
  const walls = [], portals = [], traps = [], pads = []
  for (let i=0;i<map.length;i++) {
    const t=map[i], p=point(i)
    if (t==='.') continue
    if (t==='O') portals.push(p)
    if (t==='T') {
      const open=[map[i-width],map[i+width]].every(tile=>tile && tile!=='.')
      traps.push({...p,travel:open ? .53 : .17})
    }
    if (directions[t]) pads.push({...p,dir:directions[t]})
    for (const [dx,dz] of Object.values(directions)) {
      const x=p.x+dx,z=p.z+dz
      if (x<0 || x>=width || z<0 || z>=height || map[z*width+x]==='.')
        walls.push({x:p.x+dx*.5,z:p.z+dz*.5,dx,dz})
    }
  }
  return {walls,portals,traps,pads,tee:point(map.indexOf('S')),cup:point(map.indexOf('H'))}
}

export const trapZ = (p,time)=>p.z+p.travel*Math.sin(time*3)
export const distance = (a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const clamp = v=>Math.max(-.5,Math.min(.5,v))

function collide(b,x,z,r,vz=0) {
  const dx=b.x-x,dz=b.z-z,d=Math.hypot(dx,dz)
  if (d>=r || !d) return
  const nx=dx/d,nz=dz/d
  b.x+=nx*(r-d)
  b.z+=nz*(r-d)
  const impulse=1.76*Math.min(0,b.vx*nx+(b.vz-vz)*nz)
  b.vx-=impulse*nx
  b.vz-=impulse*nz
  return impulse < -.8
}

export function advance(b,c,time,dt) {
  b.x+=b.vx*dt
  b.z+=b.vz*dt
  let event
  for (const t of c.traps) {
    if (collide(b,t.x,trapZ(t,time),radius+.32,3*t.travel*Math.cos(time*3))) event='bounce'
  }
  for (const w of c.walls) {
    const x=w.x+(w.dz ? clamp(b.x-w.x):0),z=w.z+(w.dx ? clamp(b.z-w.z):0)
    if (collide(b,x,z,radius)) event='bounce'
  }
  const portal=c.portals.find(p=>distance(b,p)<.4)
  if (portal && !b.lock) {
    const other=c.portals.find(p=>p!==portal)
    b.x=other.x
    b.z=other.z
    event='portal'
  }
  b.lock=!!portal
  const pad=c.pads.find(p=>distance(b,p)<.46)
  if (pad && pad!==b.pad) {
    b.vx=pad.dir[0]*7
    b.vz=pad.dir[1]*7
    event='boost'
  }
  b.pad=pad
  const speed=Math.hypot(b.vx,b.vz)
  if (distance(b,c.cup)<.31 && speed<6) return 'cup'
  const factor=Math.max(0,1-3.4*dt/(speed||1))
  b.vx*=factor
  b.vz*=factor
  b.age+=dt
  if (speed<.06 || b.age>12) {
    b.vx=b.vz=0
    return 'stop'
  }
  return event
}
