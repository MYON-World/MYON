import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const ui=await readFile(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
test('personal upgrade and shared missions have independent controls and server quota',()=>{
 assert.ok(ui.includes('aria-label="개인 업그레이드"'))
 assert.ok(ui.includes("props.api('/api/game-upgrades/start'"))
 assert.ok(ui.includes('progress(work.task).percent'))
 assert.ok(ui.includes('activeMissions.value.length>=missionLimit.value'))
 assert.ok(ui.includes('activeMissions.length /')||ui.includes('{{activeMissions.length}} / {{missionLimit}}건'))
 assert.ok(ui.includes('upgradeBusy||loginBusy||!clockReady'))
})

test('upgrade progress is shown only in character active work, not the mission board',()=>{
 const board=ui.slice(ui.indexOf('aria-label="개인 업그레이드"'),ui.indexOf('aria-label="서버 임무판"'))
 const character=ui.slice(ui.indexOf('aria-label="진행 중인 임무"'),ui.indexOf('aria-label="전체 운영 현황"'))
 assert.ok(board.includes('진행 중')&&board.includes('startUpgrade'))
 assert.ok(!board.includes('<progress'))
 assert.ok(character.includes('진행 중인 개인 업그레이드'))
 assert.ok(character.includes('progress(work.task).percent')&&character.includes('progress(work.task).remainingMs'))
 assert.ok(character.includes('!activeMissions.length&&!activeUpgrade'))
})
