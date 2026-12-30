import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {stageZeroReward,DEFAULT_STAGE_ZERO_HOURLY_REWARD} from '../worker/src/game-rewards.js'
import {availableMissions,BOARD_INTERVAL_MS} from '../worker/src/game-missions.js'
test('temporary stage-zero mission quotes use a separately configured integer hourly rate',()=>{
 assert.equal(DEFAULT_STAGE_ZERO_HOURLY_REWARD,1000)
 assert.equal(stageZeroReward('freight',30*60000),500)
 assert.equal(stageZeroReward('freight',86400000),24000)
 assert.equal(stageZeroReward('freight',7*86400000),168000)
 assert.equal(stageZeroReward('taxi',25*60000),417)
 for(const m of availableMissions(123*BOARD_INTERVAL_MS))assert.equal(m.rewardAmount,stageZeroReward(m.fieldId,m.durationMs))
})
test('mission board renders a server-provided quote and not a wallet or payment',async()=>{
 const ui=await readFile(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
 assert.ok(ui.includes('예상 보상 {{number.format(mission.rewardAmount)}}원'))
 assert.ok(ui.includes('Number.isSafeInteger(mission.rewardAmount)'))
})
