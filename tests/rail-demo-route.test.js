import test from 'node:test'
import assert from 'node:assert/strict'
import {TRAINS} from '../src/rail-demo-data.js'
import {TEST_ROUTE,ROUTE_POINTS,sampleRailRoute,routeCarPositions,railSpriteForHeading,wrapDistance} from '../src/rail-demo-route.js'

test('closed railway path exposes all eight headings and wraps continuously',()=>{
 assert.equal(TEST_ROUTE.segments.length,8)
 assert.deepEqual([...new Set(TEST_ROUTE.segments.map(s=>s.heading))].sort(),[0,1,2,3,4,5,6,7])
 for(const seg of TEST_ROUTE.segments){
  const p=sampleRailRoute(seg.start+seg.length/2)
  assert.ok(Math.abs(p.x-(seg.a[0]+seg.b[0])/2)<1e-9)
  assert.ok(Math.abs(p.y-(seg.a[1]+seg.b[1])/2)<1e-9)
  assert.equal(sampleRailRoute(seg.start+seg.length/2,-1).heading,(p.heading+4)%8)
 }
 assert.deepEqual(sampleRailRoute(0),sampleRailRoute(TEST_ROUTE.total))
 assert.deepEqual(sampleRailRoute(-10),sampleRailRoute(TEST_ROUTE.total-10))
 assert.equal(wrapDistance(-1),TEST_ROUTE.total-1)
})
test('every carriage independently samples its own position and heading through bends',()=>{
 const longest={...TRAINS[1],rows:[...TRAINS[1].rows,...TRAINS[1].rows]}
 for(const dir of [1,-1]){
  const head=425,spacing=40
  const cars=routeCarPositions(longest,head,dir,spacing)
  assert.equal(cars.length,20)
  assert.ok(new Set(cars.map(c=>c.heading)).size>=3)
  for(const car of cars){
   const expected=sampleRailRoute(head-dir*car.index*spacing,dir)
   assert.equal(car.x,expected.x);assert.equal(car.y,expected.y)
   assert.equal(car.heading,expected.heading)
   assert.deepEqual(car.sprite,railSpriteForHeading(longest,car.index,car.heading))
  }
 }
})
test('all eight source sprite crops fit the original DTS sheets',()=>{
 for(const train of TRAINS){
  const png=Buffer.from(train.sheet.split(',')[1],'base64')
  const w=png.readUInt32BE(16),h=png.readUInt32BE(20)
  for(let index=0;index<train.rows.length;index++)for(let dir=0;dir<8;dir++){
   const s=railSpriteForHeading(train,index,dir)
   assert.ok(s.x>=0&&s.y>=0&&s.x+s.w<=w&&s.y+s.h<=h)
  }
 }
})
