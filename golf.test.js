import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,courseData,courses,validate} from './golf.js'

function simulate(index,vx,vz,start=0){
  const course=courseData(courses[index].map)
  const ball={...course.tee,vx,vz,age:0}
  const events=[]
  for(let i=0;i<1500;i++){
    const result=advance(ball,course,start+i/120,1/120)
    if(result)events.push(result)
    if(result==='cup'||result==='stop')break
  }
  return events
}

test('the paired islands can be completed by putting through a portal',()=>{
  assert.deepEqual(simulate(2,6.6,0),['portal','cup'])
})
test('the booster carries an otherwise short shot to the bend',()=>{
  const course=courseData(courses[1].map)
  const ball={...course.tee,vx:5,vz:0,age:0}
  for(let i=0;i<500;i++)if(advance(ball,course,i/120,1/120)==='stop')break
  assert.ok(ball.x>10 && ball.x<11)
  assert.equal(ball.vx,0)
})
test('a backwards shot banks off the tee rail',()=>{
  assert.deepEqual(simulate(0,-4,0),['bounce','stop'])
})
test('a moving trap intercepts the ball depending on shot timing',()=>{
  assert.equal(simulate(3,5,0,.2)[0],'bounce')
  assert.equal(simulate(3,5,0,.72)[0],'stop')
})
test('incomplete shared holes are rejected',()=>{
  const map=courses[2].map
  assert.ok(validate(map.replace('O','=')))
  assert.ok(validate(map.replace('S','=')))
  assert.ok(validate(map.replace('H','=')))
})
