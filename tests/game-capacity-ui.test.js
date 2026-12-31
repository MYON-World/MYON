import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const ui=await readFile(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
test('personal upgrade and shared missions have independent controls and server quota',()=>{
 assert.ok(ui.includes('aria-label="개인 업그레이드"'))
 assert.ok(ui.includes("props.api('/api/game-upgrades/start'"))
 assert.ok(ui.includes('progress(work.task).percent'))
 assert.ok(ui.includes('occupiedMissionSlots.value>=missionLimit.value'))
 assert.ok(ui.includes('{{occupiedMissionSlots}} / {{missionLimit}}건'))
 assert.ok(ui.includes("activeMissions.value.filter(m=>!['a','b','p'].some"))
 assert.ok(ui.includes('upgradeBusy||loginBusy||!clockReady'))
})

test('upgrade progress is shown only in character active work, not the mission board',()=>{
 const upgrade=ui.slice(ui.indexOf('aria-label="개인 업그레이드"'),ui.indexOf('aria-label="진행 중인 임무"'))
 const board=ui.slice(ui.indexOf('aria-label="서버 임무판"'),ui.indexOf('aria-label="게임 하단 메뉴"'))
 const character=ui.slice(ui.indexOf('aria-label="진행 중인 임무"'),ui.indexOf('aria-label="전체 운영 현황"'))
 assert.ok(upgrade.includes('진행 중')&&upgrade.includes('startUpgrade'))
 assert.ok(!board.includes('startUpgrade')&&!board.includes('개인 업그레이드'))
 assert.ok(!upgrade.includes('<progress')&&!board.includes('<progress'))
 assert.ok(character.includes('진행 중인 개인 업그레이드'))
 assert.ok(character.includes('progress(work.task).percent')&&character.includes('progress(work.task).remainingMs'))
 assert.ok(character.includes('!activeMissions.length&&!activeUpgrade'))
})

test('device capacity is a separate personal upgrade and does not restrict login or shared viewing',()=>{
 assert.ok(ui.includes("props.api('/api/game-device-upgrades/start'"))
 assert.ok(ui.includes('동시 업무 기기 한도'))
 assert.ok(ui.includes('nextDeviceUpgrade.durationMs/3600000'))
 assert.ok(ui.includes('deviceLimitReached.value'))
 assert.ok(ui.includes('orderActiveWork(activeMissions.value,activeUpgrade.value,activeDeviceUpgrade.value)'))
 assert.ok(ui.includes("work.kind==='device-upgrade'"))
 assert.ok(ui.includes("notice.kind==='device-upgrade'"))
})

test('ordinary server missions do not use working-device capacity',()=>{assert.ok(ui.includes("if((bankMission||adminMission||propertyMission)&&deviceLimitReached.value)"));assert.ok(ui.includes("m.pausedAtMs==null&&['a','b','p'].some"))})

test('facility duty acceptance bypasses general quota, but retains its device and workspace conditions',()=>{assert.ok(ui.includes('!bankMission&&!adminMission&&!propertyMission&&occupiedMissionSlots.value>=missionLimit.value'));for(const key of ['bankAcceptBlock','adminAcceptBlock','propertyAcceptBlock']){const line=ui.split('\n').find(x=>x.startsWith('const '+key+'='));assert.ok(line);assert.ok(!line.includes('occupiedMissionSlots.value'));assert.ok(line.includes('deviceLimitReached.value'))}})
