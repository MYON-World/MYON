import test from 'node:test'
import assert from 'node:assert/strict'
import { createManagementPlayer, buyManagementVehicle, advanceManagement, acceptManagementMission,
  sellManagementVehicle, vehicleSellQuote, repairManagementVehicle, startManagementUpgrade,
  managementUpgradeQuote, fleetLimit } from '../src/management.js'

const zero=()=>0
test('fresh management: initial 10 slots, supported first car, individual automatic income and debt',()=>{
  let p=createManagementPlayer(1000,zero)
  assert.equal(fleetLimit(p.management),10)
  assert.equal(p.management.funds,0)
  assert.equal(p.contentId,'management')
  assert.deepEqual(Object.keys(p).sort(),['contentId','management'])
  p=buyManagementVehicle(p,'new',1000,zero)
  assert.equal(p.management.vehicles.length,1)
  assert.equal(p.management.vehicles[0].subsidyWon,25_000_000)
  assert.equal(p.management.vehicles[0].ownPaidWon,0)
  assert.equal(buyManagementVehicle(p,'new',1000,zero),p)
  p=advanceManagement(p,241000,zero)
  assert.equal(p.management.vehicles[0].tripsCompleted,1)
  assert.equal(p.management.funds,53)
  assert.equal(p.management.vehicles[0].repaidWon,5257)
  assert.equal('experience' in p,false)
  assert.equal('level' in p,false)
})
test('outsourcing pays 20% with no owned vehicle and new offer after 10 min',()=>{
  let p=createManagementPlayer(0,zero)
  assert.equal(p.management.vehicles.length,0)
  p=acceptManagementMission(p,0)
  assert.equal(p.management.missions.length,1)
  assert.equal(p.management.nextMissionAtMs,600000)
  p=advanceManagement(p,180000,zero)
  assert.equal(p.management.funds,100000)
  assert.equal(p.management.missions.length,0)
  p=advanceManagement(p,600000,zero)
  assert.equal(p.management.missionOffer.grossWon,500000)
})
test('vehicle sale: subsidy waits seven days; refund is half of owned plus repaid',()=>{
  let p=buyManagementVehicle(createManagementPlayer(0,zero),'new',0,zero)
  assert.equal(vehicleSellQuote(p.management.vehicles[0],p.management,0).waitMs,604800000)
  assert.equal(sellManagementVehicle(p,1,0),p)
  p=advanceManagement(p,241000,zero)
  assert.equal(vehicleSellQuote(p.management.vehicles[0],p.management,604800001).proceedsWon,2628)
  const sold=sellManagementVehicle(p,1,604800001)
  assert.equal(sold.management.vehicles.length,0)
  assert.equal(sold.management.funds,2681)
})
test('upgrade cost, timer and one-time completion are kept in company state',()=>{
  let p=createManagementPlayer(0,zero)
  p={...p,management:{...p.management,funds:200000}}
  assert.equal(managementUpgradeQuote(p.management,'outsourceRate').costWon,100000)
  p=startManagementUpgrade(p,'outsourceRate',1000)
  assert.equal(p.management.funds,100000)
  assert.equal(p.management.upgradeInProgress.doneAtMs,301000)
  p=advanceManagement(p,301000,zero)
  assert.equal(p.management.upgrades.outsourceRate,1)
  assert.equal(p.management.upgradeInProgress,null)
  assert.equal(managementUpgradeQuote(p.management,'outsourceRate').costWon,130000)
})
test('durability loss every 100 rides and zero stops future trips',()=>{
  let p=buyManagementVehicle(createManagementPlayer(0,zero),'new',0,zero)
  p={...p,management:{...p.management,vehicles:p.management.vehicles.map(v=>({
    ...v,tripsCompleted:99,durability:10,maxDurability:1000
  }))}}
  p=advanceManagement(p,240000,zero)
  assert.equal(p.management.vehicles[0].durability,0)
  assert.equal(p.management.vehicles[0].startedAtMs,null)
  assert.equal(advanceManagement(p,600000,zero),p)
})
test('repair reduces maximum by one; unsupported upgrade cannot activate',()=>{
  let p=buyManagementVehicle(createManagementPlayer(0,zero),'new',0,zero)
  p={...p,management:{...p.management,funds:1000000,vehicles:p.management.vehicles.map(v=>({...v,durability:0,startedAtMs:null})),
    upgrades:{repairUnlock:1,maintenanceUnlock:1}}}
  p=repairManagementVehicle(p,1)
  assert.equal(p.management.vehicles[0].maxDurability,999)
  assert.equal(p.management.vehicles[0].durability,999)
  assert.equal(p.management.funds,750000)
  assert.equal(startManagementUpgrade(p,'nonsense'),p)
})
