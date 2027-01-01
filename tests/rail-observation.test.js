import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {OPERATION_ROUTES,fixedFormation,operationAt} from '../src/rail-operations.js'
import {observationFrame,observerConsist,fitConsist,centredHead,passingHead} from '../src/rail-observation.js'

test('station dwell generates a through train; travel generates an opposing crossing',()=>{
 const route=OPERATION_ROUTES[0]
 const dwell=operationAt(route,route.phases[0].duration*.5)
 const atStation=observationFrame(dwell,'ktx-eum')
 assert.equal(atStation.station.name,dwell.station)
 assert.equal(atStation.traffic.kind,'통과')
 assert.equal(atStation.traffic.direction,-atStation.direction)
 assert.ok(atStation.traffic.cars.length>=6)
 const move=route.phases[1],travelling=operationAt(route,move.start+move.duration*.5)
 const crossing=observationFrame(travelling,'ktx-eum')
 assert.equal(crossing.station,null)
 assert.equal(crossing.traffic.kind,'교행')
 assert.equal(crossing.traffic.direction,-crossing.direction)
 assert.ok(Math.abs(crossing.offset)>0)
 const second=observationFrame(operationAt(route,route.phases[2].start+500),'ktx-eum')
 assert.equal(second.direction,-atStation.direction)
})
test('horizontal observer centres every carriage and contains even twenty cars',()=>{
 const cars=fixedFormation('e5',2),scale=fitConsist(cars)
 for(const direction of [1,-1]){
  const head=centredHead(cars,direction,scale)
  const pos=observerConsist(cars,direction,head,196,scale)
  assert.equal(pos.length,20)
  assert.ok(pos.every(p=>p.x>=0&&p.x+p.sprite.w*scale<=640))
  assert.ok(Math.abs(pos[1].x-pos[0].x+direction*30.5*scale)<1e-9)
  assert.ok(pos.every(p=>p.sprite.w===32&&p.sprite.h===14))
 }
 const traffic={cars,direction:1,fraction:0}
 assert.ok(passingHead(traffic,scale)<0)
 assert.ok(passingHead({...traffic,fraction:1},scale)>640)
})

test('observer labels retain the operation station name rather than the scene platform object',async()=>{
 const vue=await readFile(new URL('../src/components/RailTest.vue',import.meta.url),'utf8')
 assert.match(vue,/current\.value=\{\.\.\.state,direction:frame\.direction,traffic:/)
 assert.doesNotMatch(vue,/current\.value=\{\.\.\.state,\.\.\.frame/)
})
