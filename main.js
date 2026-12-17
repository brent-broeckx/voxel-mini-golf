import {courses,tiles,validate,courseData,advance,distance,width,height} from './golf.js'
import {rebuild,resize,draw,world,tile,highlight} from './scene.js'

const $=s=>document.querySelector(s), canvas=$('canvas'), modal=$('dialog')
const icons={
  play:'M6 4L20 12 6 20Z',build:'M3 21l5-1L21 7l-4-4L4 16zM14 6l4 4',
  reset:'M4 10a8 8 0 1 1 2 8M4 4v6h6',sound:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q6 7 0 14',
  muted:'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',
  help:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M9 9a3 3 0 1 1 5 2l-2 2v.5M12 16.5v.1',
  left:'M15 6l-6 6 6 6',right:'M9 6l6 6-6 6',close:'M6 6l12 12M18 6 6 18',
  drag:'M12 2a7 7 0 0 1 7 7v6a7 7 0 0 1-14 0V9a7 7 0 0 1 7-7M12 6v4',
  share:'M9 15l6-6M10 6l2-2a5.65 5.65 0 0 1 8 8l-2 2M14 18l-2 2a5.65 5.65 0 0 1-8-8l2-2'
}
function icon(el,key) {
  el.querySelector('svg')?.remove()
  el.insertAdjacentHTML('afterbegin',`<svg viewBox="0 0 24 24" fill="${key==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[key]}"/></svg>`)
  if(el.title) el.setAttribute('aria-label',el.title)
}
document.querySelectorAll('[data-i]').forEach(el=>icon(el,el.dataset.i))
let audio, muted=false
function tone(freq,duration=.12) {
  if(muted||!window.AudioContext) return
  audio??=new AudioContext()
  const o=audio.createOscillator(),g=audio.createGain()
  o.frequency.value=freq
  g.gain.setValueAtTime(.085,audio.currentTime)
  g.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+duration)
  o.connect(g).connect(audio.destination)
  o.start()
  o.stop(audio.currentTime+duration)
}
$('#sound').onclick=()=>{
  muted=!muted
  $('#sound').title=muted?'Enable sound':'Mute sound'
  icon($('#sound'),muted?'muted':'sound')
  tone(620)
}
let toastTimer
function notify(message) {
  clearTimeout(toastTimer)
  $('#toast').textContent=message
  $('#toast').hidden=false
  toastTimer=setTimeout(()=>$('#toast').hidden=true,2600)
}
function dialog(title,body,label,action,link='') {
  $('h2').textContent=title
  $('p').textContent=body
  $('input').hidden=!link
  $('input').value=link
  $('input').onclick=e=>e.target.select()
  $('#confirm').textContent=label
  $('#confirm').onclick=()=>{modal.close();action?.()}
  modal.showModal()
}
$('#close').onclick=()=>modal.close()
$('#help').onclick=()=>dialog('How to play',
  'Drag anywhere toward the cup. Drag farther for more power, then release. Pull back to the start to cancel. Fast shots can skip the cup.\n\nOrange arrows boost the ball, portals come in pairs and striped blocks move.\n\nBuild edits a copy. Paint tiles, tap a boost again to rotate it, then Test or Share. Play returns to the regular course.','Got it')

let index=0,draft,mode='play',data,b,rolling,sunk,strokes,drag,path=[],time=0
const drafts=new Map(),scores=[]
let historyMaps=[]
const step=1/120
const hint='Drag to aim · Release to putt'
function reset() {
  const edit=mode==='build', standard=mode==='play',course=standard?courses[index]:draft
  data=courseData(course.map)
  b={...data.tee,vx:0,vz:0,age:0}
  drag=null
  rolling=sunk=false
  path=[]
  strokes=0
  $('footer').hidden=edit
  $('#editor').hidden=!edit
  $('#restart').hidden=edit
  $('#play').setAttribute('aria-pressed',standard)
  $('#build').setAttribute('aria-pressed',edit)
  $('#number').textContent=standard?`Hole 0${index+1} / 0${courses.length}`:'Custom hole'
  $('#name').textContent=course.name
  $('#dots').innerHTML=courses.map((_,i)=>`<i class="${i===index?'active':''}"></i>`).join('')
  $('#course div').hidden=!standard
  $('#par').textContent=course.par
  $('#strokes').textContent=0
  $('#instruction').textContent=hint
  $('#undo').disabled=!historyMaps.length
  $('#customPar').value=course.par
  $('#toast').hidden=true
  rebuild(course.map,data,edit)
}
function play(i) {
  index=(i+courses.length)%courses.length
  mode='play'
  window.history.replaceState(null,'',location.pathname+location.search)
  reset()
}
$('#prev').onclick=()=>play(index-1)
$('#next').onclick=()=>play(index+1)
$('#play').onclick=()=>{if(mode!=='play')play(index)}
$('#restart').onclick=reset
function build() {
  if(mode==='build')return
  if(mode==='play'){
    if(!drafts.has(index))drafts.set(index,{...courses[index],name:'My hole',undo:[]})
    draft=drafts.get(index)
  }
  historyMaps=draft.undo
  mode='build'
  reset()
}
$('#build').onclick=build
function finish() {
  sunk=true
  path=[]
  b.x=data.cup.x
  b.z=data.cup.z
  ;[523,659,784].forEach((n,i)=>setTimeout(()=>tone(n,.35),i*95))
  const standard=mode==='play',par=standard?courses[index].par:draft.par
  if(standard) scores[index]=strokes
  const total=scores.filter(Boolean).length===courses.length
  const title=strokes===1?'Hole in one!':strokes===par?'Par!':strokes<par?'Under par!':'Holed out!'
  const text=`${strokes} stroke${strokes===1?'':'s'} · Par ${par}`+(standard&&total?`\nCourse total: ${scores.reduce((a,v)=>a+v,0)} strokes`:'')
  $('#instruction').textContent='Tap the course for results'
  dialog(title,text,standard?'Next hole':'Back to builder',standard?()=>play(index+1):build)
}

let brush='=',last=-1,painting=null
for(const [t,symbol,label] of [['=','▰','Grass'],['S','●','Tee'],['H','⚑','Cup'],['>','»','Boost'],['O','◎','Portal'],['T','↕','Trap'],['.','×','Erase']]) {
  const button=document.createElement('button')
  button.innerHTML=`<b aria-hidden="true">${symbol}</b>${label}`
  button.setAttribute('aria-pressed',t===brush)
  button.onclick=()=>{
    brush=t
    for(const el of $('#tools').children) el.setAttribute('aria-pressed',el===button)
    if(t==='>') notify('Tap a booster again to rotate')
    if(t==='O') notify('Place a pair of portals')
  }
  $('#tools').append(button)
}
function saveUndo(){
  historyMaps.push(draft.map)
  if(historyMaps.length>80) historyMaps.shift()
}
function paint(i) {
  if(i<0||i===last) return
  last=i
  const map=[...draft.map],before=map[i],arrows='>v<^'
  if(brush==='O'&&before!=='O'&&map.filter(t=>t==='O').length>=2) return notify('Erase a portal before placing another')
  if(brush==='S'||brush==='H'){
    const old=map.indexOf(brush)
    if(old!==-1)map[old]='='
  }
  map[i]=brush==='>'&&arrows.includes(before)?arrows[(arrows.indexOf(before)+1)%4]:brush
  if(map[i]===before)return
  draft.map=map.join('')
  reset()
}
$('#clear').onclick=()=>{saveUndo();draft.map='.'.repeat(width*height);reset()}
$('#undo').onclick=()=>{draft.map=historyMaps.pop();reset()}
$('#customPar').onchange=e=>draft.par=Number(e.target.value)
$('#test').onclick=()=>{
  const error=validate(draft.map)
  if(error)return notify(error)
  mode='test'
  reset()
}
$('#share').onclick=async()=>{
  const error=validate(draft.map)
  if(error)return notify(error)
  const url=new URL(location.href)
  url.hash='putt1-'+draft.par+[...draft.map].map(t=>tiles.indexOf(t)).join('')
  dialog('Share your hole','Anyone who can reach this site can play from this link. The layout is stored in the link.','Done',null,url.href)
  $('input').select()
  try {
    await navigator.clipboard.writeText(url.href)
    if(modal.open&&!$('input').hidden) $('p').textContent='Link copied. Anyone who can reach this site can play your hole.'
  } catch {
    $('p').textContent='Copy the selected link manually to share this hole.'
  }
}
function load(){
  const match=location.hash.match(/^#putt1-([1-5])(\d{117})$/)
  if(match) {
    const map=[...match[2]].map(n=>tiles[n]).join('')
    if(!validate(map)) {
      draft={name:'Shared hole',par:Number(match[1]),map,undo:[]}
      mode='test'
      return reset()
    }
  }
  mode='play'
  reset()
  if(location.hash)notify('Invalid hole link. Showing the regular course.')
}
window.onhashchange=load
window.onresize=resize
load()

function aim(e) {
  const x=e.clientX-drag.x,y=e.clientY-drag.y
  const delta=world(e.clientX,e.clientY).sub(drag.start)
  const power=Math.min(1,Math.hypot(x,y)/Math.min(190,innerWidth*.36,innerHeight*.29))
  delta.normalize().multiplyScalar(power*10.5)
  drag.shot={vx:delta.x,vz:delta.z,age:0}
  path=[]
  if(power<.05) {
    drag.shot=null
    $('#instruction').textContent=hint
    return
  }
  $('#instruction').textContent=`Power ${Math.round(power*100)}% · Release to putt`
  const sim={...b,...drag.shot}
  let prev=b
  for(let i=1;i<410&&path.length<36;i++){
    const result=advance(sim,data,time+i*step,step)
    if(distance(sim,prev)>.24) {
      prev={x:sim.x,z:sim.z}
      path.push(prev)
    }
    if(result==='stop'||result==='cup') break
  }
}
canvas.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary||rolling)return
  if(sunk)return modal.showModal()
  canvas.setPointerCapture(e.pointerId)
  if(mode==='build'){
    last=-1
    painting=e.pointerId
    saveUndo()
    paint(tile(e.clientX,e.clientY))
  } else {
    drag={x:e.clientX,y:e.clientY,start:world(e.clientX,e.clientY)}
  }
}
canvas.onpointermove=e=>{
  if(!e.isPrimary)return
  if(mode==='build'){
    const i=tile(e.clientX,e.clientY)
    highlight(i)
    if(painting===e.pointerId&&'.='.includes(brush))paint(i)
  } else if(drag)aim(e)
}
canvas.onpointerup=e=>{
  if(!e.isPrimary)return
  painting=null
  if(!drag)return
  aim(e)
  if(drag.shot){
    Object.assign(b,drag.shot)
    rolling=true
    $('#strokes').textContent=++strokes
    $('#instruction').textContent='Ball in motion'
    tone(330)
  }
  drag=null
  path=[]
}
canvas.onpointercancel=()=>{
  drag=painting=null
  path=[]
  $('#instruction').textContent=hint
}
window.onkeydown=e=>{if(e.key==='Escape'&&drag)canvas.onpointercancel()}
let previous=performance.now(),acc=0
function frame(now){
  acc+=Math.min(.1,(now-previous)/1000)
  previous=now
  while(acc>=step){
    acc-=step
    time+=step
    if(!rolling)continue
    const event=advance(b,data,time,step)
    if(event==='cup'||event==='stop'){
      rolling=false
      $('#instruction').textContent=hint
      if(event==='cup')finish()
    }else if(event)tone({boost:740,portal:910,bounce:190}[event])
  }
  draw(b,time,path,sunk)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
