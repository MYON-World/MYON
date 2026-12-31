import test from 'node:test'
import assert from 'node:assert/strict'
import {LOCAL_WORLD_PLACES,LOCAL_WORLD_MOVE_MS,localWorldLocation,localWorldDisplay,localWorldPosition} from '../worker/src/content/world/0/user-actions/rules.js'
test('local RION 0 facilities are fixed; new characters begin at home',()=>{
 assert.deepEqual(LOCAL_WORLD_PLACES.map(p=>p.id),['home','administration','bank','property'])
 const home=localWorldLocation(null,'1234567890',1000)
 assert.equal(home.placeId,'home')
 assert.equal(home.movement,null)
 assert.equal(home.version,0)
})
test('movement interpolates on server time and arrives without changing registered area',()=>{
 const regionCode='1234567890',start=1000,end=start+LOCAL_WORLD_MOVE_MS
 const row={regionCode,placeId:'home',targetId:'bank',startedAtMs:start,arrivesAtMs:end,version:1}
 const moving=localWorldLocation(row,regionCode,start)
 assert.equal(moving.movement.targetId,'bank')
 assert.equal(localWorldPosition(moving,start).x,50)
 assert.equal(localWorldPosition(moving,(start+end)/2).x,63)
 assert.equal(localWorldDisplay(moving,end).placeId,'bank')
 assert.equal(localWorldLocation(row,regionCode,end).placeId,'bank')
 assert.equal(localWorldLocation(row,regionCode,end).regionCode,regionCode)
 assert.equal(localWorldLocation(row,'0000000000',end).placeId,'home')
})
