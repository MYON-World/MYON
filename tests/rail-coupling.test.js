import test from 'node:test'
import assert from 'node:assert/strict'
import {couplingFrame,ktxLampPoints,COUPLING_WIDTH} from '../src/rail-coupling.js'
test('12-car approach preserves physical slots and only inner cabs go dark',()=>{
 const f=couplingFrame(3000)
 assert.equal(f.direction,-1);assert.equal(f.joined,true)
 const [a,b]=f.trains
 assert.equal(a.cars.length,6);assert.equal(b.cars.length,6)
 assert.equal(a.cars.at(-1).x+64,b.cars[0].x)
 assert.deepEqual(f.trains.flatMap(g=>g.cars.filter(c=>c.cabDark).map(c=>[g.id,c.physicalIndex])),[['A',5],['B',0]])
 assert.ok(f.trains.flatMap(g=>g.cars).every(c=>c.w===64&&c.h===28))
 assert.equal(ktxLampPoints(a.cars.at(-1)).length,3)
})
test('split leaves two identities and switches to the selected route',()=>{
 const f=couplingFrame(8500)
 assert.equal(f.joined,false);assert.ok(f.trains[1].x-f.trains[0].x>384)
 assert.ok(f.trains.flatMap(g=>g.cars).every(c=>!c.cabDark))
 for(const id of ['A','B']){
  const v=couplingFrame(16000,id)
  assert.deepEqual(v.visible,[id]);assert.equal(v.trains[0].id,id);assert.equal(v.follow.id,id)
  assert.equal(v.trains[0].x,(COUPLING_WIDTH-384)/2)
 }
})
test('return changes direction but not physical vehicle order and reconnects',()=>{
 const approach=couplingFrame(25000),done=couplingFrame(27000)
 assert.equal(approach.direction,1);assert.equal(approach.joined,false)
 assert.equal(done.joined,true)
 const [a,b]=done.trains.map(g=>[...g.cars].sort((a,b)=>a.x-b.x))
 assert.equal(a.at(-1).x+64,b[0].x)
 assert.equal(a[0].physicalIndex,0);assert.equal(b.at(-1).physicalIndex,5)
 assert.equal(done.trains.flatMap(g=>g.cars).filter(c=>c.cabDark).length,2)
 assert.ok(couplingFrame(34000).trains.every(g=>g.x>=COUPLING_WIDTH))
})
