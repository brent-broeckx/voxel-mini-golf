import * as T from 'three'
import {point,width,height,trapZ,radius} from './golf.js'

const canvas=document.querySelector('canvas')
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
const scene=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,.1,100)
const sun=new T.DirectionalLight(0xfff2d7,2.05)
sun.position.set(1,13,10)
sun.target.position.set(6,0,4)
sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-13,right:13,top:13,bottom:-13})
sun.shadow.mapSize.set(2048,2048)
sun.shadow.normalBias=.013
scene.add(sun,sun.target,new T.HemisphereLight(0xfffcff,0xb4d6ff,1.83))
const board=new T.Group(),cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,28,20)
const ring=new T.RingGeometry(.83,1,40),disc=new T.CircleGeometry(1,40)
const materials=new Map()
function mesh(geometry,color,x,y,z,size,parent=board,flat=false) {
  const key=color+flat
  if(!materials.has(key)) materials.set(key,flat?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color}))
  const m=new T.Mesh(geometry,materials.get(key))
  m.position.set(x,y,z)
  m.scale.setScalar(size)
  m.castShadow=!flat
  if(geometry===ring||geometry===disc) m.rotation.x=-Math.PI/2
  parent.add(m)
  return m
}
scene.add(board)
const ball=mesh(sphere,'#ffffff',0,0,0,radius,scene)
const marker=mesh(ring,'#ffffff',0,0,0,.37,scene,true)
const hover=mesh(cube,'#fff4a2',0,0,0,1,scene,true)
hover.scale.set(1,.03,1)
const dots=Array.from({length:36},()=>mesh(sphere,'#ffffff',0,0,0,.049,scene,true))
const boxes=[],temp=new T.Object3D()
function box(x,y,z,w,h,d,color,angle=0) {
  temp.position.set(x,y,z)
  temp.scale.set(w,h,d)
  temp.rotation.y=angle
  temp.updateMatrix()
  boxes.push([temp.matrix.clone(),color])
}
function flush(parent,shadows=true) {
  const batch=new T.InstancedMesh(cube,new T.MeshStandardMaterial(),boxes.length)
  boxes.forEach(([matrix,color],i)=>{
    batch.setMatrixAt(i,matrix)
    batch.setColorAt(i,new T.Color(color))
  })
  batch.castShadow=batch.receiveShadow=shadows
  parent.add(batch)
  boxes.length=0
}
let seed=13
function random() {
  seed=seed*16807%2147483647
  return seed/2147483647
}
for(let i=0;i<900;i++){
  const x=random()*46-17,z=random()*38-15
  box(x,-1.08,z,.08+random()*.45,.006,.032,random()>.28?'#b7f7ee':'#5ed4db',-.4)
  if(i%7===0) box(x+.15,-1.08,z+.12,.19,.006,.032,'#dbfffc',-.4)
}
flush(scene,false)

function tree(x,z,s) {
  box(x,-.28+s*.38,z,.23*s,.76*s,.23*s,'#925634')
  const greens=random()>.5?['#09634a','#108253','#37ac57','#8bd447']:['#085750','#097764','#139760','#48bd62']
  greens.forEach((color,i)=>{
    const side=(1.15-i*.27)*s
    box(x,-.28+s*(.72+i*.36),z,side,s*.48,side,color)
  })
}
function island(x,z,s) {
  box(x,-1.05,z,2.9*s,.01,2.45*s,'#43c4c5')
  box(x,-1.04,z,2.63*s,.01,2.24*s,'#c3fff3')
  box(x,-.88,z,2.4*s,.36,2*s,'#ffcf82')
  box(x,-.56,z,2.04*s,.34,1.7*s,'#a67843')
  box(x,-.35,z,2.1*s,.15,1.76*s,'#85cd3d')
  tree(x-.3*s,z,1.14*s)
  tree(x+.48*s,z-.4*s,.68*s)
  for(let j=0;j<6;j++) box(x+random()*s,-.21,z+random()*.75*s,.12,.17,.12,j%2?'#fffcd4':'#ff843a')
  box(x-s*1.2,-.81,z+.55*s,.45,.45,.48,'#91b1ab')
}
let editing=false,traps=[],flag
export function rebuild(map,c,edit) {
  editing=edit
  seed=27
  for(const m of board.children) if(m.isInstancedMesh){m.dispose();m.material.dispose()}
  board.clear()
  if(!edit) {
    for(const args of [[.5,1.1,1.04],[11.2,7.3,1.02],[-3,8,1.2],[15.8,.5,1.2],[5,-3,.69],[5,11,.88],[-2,-3,1],[15,10,1]]) {
      const [x,z,s]=args
      if(![...map].some((t,i)=>t!=='.'&&Math.abs(point(i).x-x)<1.5*s+.5&&Math.abs(point(i).z-z)<1.25*s+.6)) island(...args)
    }
  }
  for(let i=0;i<map.length;i++) {
    const {x,z}=point(i)
    if(map[i]==='.') {
      if(edit) box(x,-.06,z,.95,.04,.95,'#68c7bf')
      continue
    }
    box(x,-1.04,z,1.52,.01,1.52,'#3bc1ba')
    box(x,-1.03,z,1.32,.01,1.32,'#cbfff1')
    box(x,-.88,z,1,.31,1,'#ffbf69')
    box(x,-.49,z,.997,.52,.997,random()>.5?'#ad613f':'#bd7147')
    box(x,-.23,z,1,.23,1,'#318545')
    const side=edit ? .96 : 1
    box(x,-.07,z,side,.14,side,(x+z)%2?'#85cf41':'#75c33a')
  }
  for(const {x,z,dx,dz} of c.walls) {
    const w=dx ? .14 : 1.14,d=dz ? .14 : 1.14
    box(x,.058,z,w,.21,d,'#bc7641')
    box(x,.17,z,w,.07,d,'#ffdf9d')
    box(x+.49*dz,.155,z+.49*dx,.16,.14,.16,'#fff0c3')
    if(!edit && random()<.43) {
      const a=x+.29*dx,b=z+.29*dz
      box(a,-.71,b,.48,.62,.48,'#dda355')
      box(a,-.37,b,.49,.15,.49,'#58ae3f')
      for(let j=0;j<4;j++) box(a+random()*.34-.17,-.22,b+random()*.34-.17,.09,random()*.23+.08,.09,j===0?'#ffb629':'#99de38')
    }
  }
  for(const {x,z,dir:[dx,dz]} of c.pads) {
    box(x,.012,z,.91,.024,.91,'#ff7b19')
    for(const offset of [-.2,.08]) for(const side of [-1,1])
      box(x+offset*dx+side*.13*dz,.035,z+offset*dz-side*.13*dx,.34,.02,.094,'#fff8cd',Math.atan2(-dz,dx)-side*.72)
  }
  c.portals.forEach(({x,z},i)=>{
    mesh(disc,'#492379',x,.009,z,.44,board,true)
    mesh(ring,i?'#fa64ff':'#62ffff',x,.02,z,.42,board,true)
    mesh(ring,'#ab83ff',x,.025,z,.23,board,true)
  })
  traps=c.traps.map(p=>{
    const group=new T.Group()
    board.add(group)
    for(let i=0;i<3;i++) mesh(cube,i===1?'#fff2d6':'#ec3826',0,.09+i*.17,0,1,group).scale.set(.6,.17,.6)
    group.position.set(p.x,0,p.z)
    return {group,p}
  })
  flag=undefined
  if(map.includes('H')) {
    const {x,z}=c.cup
    mesh(disc,'#fdfbd2',x,.008,z,.37,board,true)
    mesh(disc,'#122b32',x,.013,z,.31,board,true)
    for(let i=0;i<6;i++) box(x,.16+i*.32,z,.065,.32,.065,i%2?'#fffde5':'#243d43')
    flag=new T.Group()
    flag.position.set(x,1.87,z)
    board.add(flag)
    for(let i=0;i<7;i++){
      const stripe=mesh(cube,'#ff4020',.073+i*.14,-.32,0,1,flag,true)
      stripe.scale.set(.144,.69-i*.097,.066)
    }
  }
  flush(board)
  hover.visible=false
  ball.visible=map.includes('S')
  resize()
}

export function resize(){
  const w=innerWidth,h=innerHeight,small=w<=760,short=h<=540
  renderer.setPixelRatio(Math.min(devicePixelRatio,2))
  renderer.setSize(w,h,false)
  const top=short?52:small?110:85
  const bottom=editing?(short?110:small?178:150):(short?46:small?156:62)
  const scale=Math.min(w/(editing?16.8:14.9),Math.max(120,h-top-bottom)/(editing?9.5:8.45))
  camera.left=-w/scale/2
  camera.right=-camera.left
  camera.top=(h+top-bottom)/scale/2
  camera.bottom=camera.top-h/scale
  camera.position.set(6-8.4,17.4,24)
  camera.lookAt(6,0,4)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}
const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0)
export function world(x,z) {
  ray.setFromCamera({x:x/innerWidth*2-1,y:1-z/innerHeight*2},camera)
  return ray.ray.intersectPlane(plane,new T.Vector3())
}
export function tile(x,y) {
  const p=world(x,y),a=Math.round(p.x),b=Math.round(p.z)
  return a>=0&&a<width&&b>=0&&b<height?b*width+a:-1
}
export function highlight(i) {
  hover.visible=editing&&i>=0
  hover.position.set(point(i).x,.021,point(i).z)
}
export function draw(b,time,path,sunk) {
  ball.position.set(b.x,radius,b.z)
  ball.scale.setScalar(sunk?0:radius)
  marker.visible=ball.visible&&!sunk&&!b.vx&&!b.vz
  marker.scale.setScalar(.36+.035*Math.sin(time*4))
  marker.position.set(b.x,.022,b.z)
  traps.forEach(({group,p})=>group.position.z=editing?p.z:trapZ(p,time))
  if(flag) flag.rotation.y=-.39+.13*Math.sin(time*3)
  dots.forEach((m,i)=>{
    m.visible=!!path[i]
    if(m.visible) m.position.set(path[i].x,.13,path[i].z)
  })
  renderer.render(scene,camera)
}
