import test from 'node:test'
import assert from 'node:assert/strict'
import {availableMissions} from '../worker/src/game-missions.js'
import {BANK_STAGE_ZERO,BANK_FIELD_ID} from '../worker/src/content/economy/0/user-actions/rules.js'
test('bank has two independent regional slots using the original banking catalog',()=>{
 const region='1234567890',now=1234567890000
 const general=availableMissions(now,[],region)
 const bank=availableMissions(now,[],region,'bank')
 assert.equal(BANK_STAGE_ZERO.openingBalance,0)
 assert.equal(bank.length,2)
 assert.ok(bank.every(m=>m.fieldId===BANK_FIELD_ID&&m.regionCode===region&&m.id.startsWith('b'+region+':')))
 assert.deepEqual(bank.map(m=>m.title),['일반 계좌 업무 자료 검토','거래 자료 대사'])
 assert.ok(general.every(m=>m.id.startsWith('r'+region+':')))
 assert.equal(general.length,5)
 const next=availableMissions(now,[bank[0].id],region,'bank')
 assert.notEqual(next[0].id,bank[0].id)
 assert.equal(next[1].id,bank[1].id)
 assert.deepEqual(availableMissions(now,[bank[0].id],region),general)
})
