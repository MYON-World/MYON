import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {TRAINS,DTS_SOURCE,railSpriteRow,carPositions} from '../src/rail-demo-data.js'

test('DTS sample rolling stock uses original images and valid horizontal sprite crops',()=>{
 assert.deepEqual(TRAINS.map(t=>t.rows.length),[6,10,8])
 assert.match(DTS_SOURCE,/DTS-NewGRF\/DTS_World\/tree\/[a-f0-9]{40}$/)
 for(const train of TRAINS){
  const png=Buffer.from(train.sheet.split(',')[1],'base64')
  assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a')
  const w=png.readUInt32BE(16),h=png.readUInt32BE(20)
  for(const direction of [1,-1]){
   const positions=carPositions(train,direction,320,48)
   assert.equal(positions.length,train.rows.length)
   assert.equal(positions[0].position,320)
   assert.equal(positions[1].position,320-direction*48)
   for(let i=0;i<positions.length;i++){
    const crop=railSpriteRow(train,i,direction)
    assert.ok(crop.x>=0&&crop.y>=0&&crop.x+crop.w<=w&&crop.y+crop.h<=h)
   }
  }
 }
})
test('rail test is separate from character, story, and schedule and lazily loaded',async()=>{
 const app=await readFile(new URL('../src/App.vue',import.meta.url),'utf8')
 assert.ok(app.includes("defineAsyncComponent(()=>import('./components/RailTest.vue'))"))
 assert.ok(app.includes("@click=\"page = 'rail-test'\""))
 assert.ok(app.includes("v-else-if=\"page === 'rail-test'\""))
 const demo=await readFile(new URL('../src/components/RailTest.vue',import.meta.url),'utf8')
 assert.match(demo,/cancelAnimationFrame\(animation\)/)
 assert.doesNotMatch(demo,/deviceGameApi|transactGame|localStorage|indexedDB/)
})
