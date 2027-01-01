import test from 'node:test'
import assert from 'node:assert/strict'
import {OPERATION_ROUTES,VEHICLE_CATALOG,MAX_TEST_CARS,fixedFormation,validFormation,operationAt,operationCarPositions} from '../src/rail-operations.js'

test('preset railway routes include station dwell and automatically advance by elapsed time',()=>{
 assert.equal(OPERATION_ROUTES.length,2)
 for(const route of OPERATION_ROUTES){
  assert.equal(route.stops.length,2)
  assert.ok(route.total>800&&route.cycleMs>5000)
  const initial=operationAt(route,0)
  assert.equal(initial.kind,'dwell')
  assert.equal(initial.station,route.stops[0].name)
  const moveTime=route.phases[0].duration+400
  const midway=operationAt(route,moveTime)
  assert.equal(midway.kind,'move')
  assert.ok(midway.head!==initial.head)
  const second=operationAt(route,route.phases[2].start+10)
  assert.equal(second.kind,'dwell')
  assert.equal(second.station,route.stops[1].name)
  const later=operationAt(route,route.cycleMs*3+moveTime)
  assert.equal(later.cycle,3);assert.ok(Math.abs(later.head-midway.head)<1e-6)
 }
})
test('fixed formations preserve DTS vehicle order, free formations accept a mixed consist',()=>{
 assert.equal(fixedFormation('ktx-eum').length,6)
 assert.equal(fixedFormation('e5',2).length,20)
 assert.equal(fixedFormation('ice3').length,8)
 assert.ok(VEHICLE_CATALOG.length>=16)
 const custom=['ktx-eum:0','ice3:60','e5:135','ktx-eum:243']
 assert.ok(validFormation(custom))
 assert.equal(validFormation([]),false);assert.equal(validFormation(['unknown']),false)
 assert.equal(validFormation(Array(MAX_TEST_CARS+1).fill(custom[0])),false)
 const positions=operationCarPositions(custom,250,OPERATION_ROUTES[0])
 assert.deepEqual(positions.map(p=>p.trainId),['ktx-eum','ice3','e5','ktx-eum'])
 assert.equal(new Set(positions.map(p=>p.index)).size,4)
})
