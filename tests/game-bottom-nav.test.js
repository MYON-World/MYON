import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const ui=await readFile(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
test('world marker exposes only character and mission panels; existing character information remains available',()=>{
 for(const name of ['캐릭터 정보','개인 업그레이드','진행 중인 임무','알림판','전체 운영 현황'])assert.ok(ui.includes('aria-label="'+name+'" v-show="panelTab===\'character\'"'))
 assert.ok(ui.includes('aria-label="서버 임무판" v-show="panelTab===\'missions\'"'))
 assert.ok(ui.indexOf('aria-label="캐릭터 정보"')<ui.indexOf('aria-label="개인 업그레이드"'))
 assert.ok(ui.indexOf('aria-label="개인 업그레이드"')<ui.indexOf('aria-label="진행 중인 임무"'))
 assert.ok(ui.includes("selectGameTab('character')"))
 assert.ok(ui.includes('@submit.prevent="registerCharacter"'))
 assert.ok(ui.includes('성별은 최초 등록 후 변경할 수 없습니다.'))
 assert.ok(ui.includes("props.api('/api/game-character')"))
 assert.ok(ui.includes("['world','character','missions'].includes(savedTab)"))
 assert.ok(!ui.includes('<nav class="game-bottom-nav"'))
 assert.ok(ui.includes("['character','missions'].includes(tab)"))
 assert.ok(ui.includes("let initialTab='world'"))
 assert.ok(ui.includes('aria-label="월드"'))
 assert.ok(ui.includes('<Transition :name="inlineRegionPanel?\'region-inline\':\'game-panel\'">'))
 assert.ok(ui.includes('v-show="gameTab!==\'world\'"'))
 const menu=ui.slice(ui.indexOf('id="world-location-menu"'),ui.indexOf('</Transition>',ui.indexOf('id="world-location-menu"')))
 assert.deepEqual([...menu.matchAll(/<button[^>]*>([^<]+)<\/button>/g)].map(x=>x[1]),['캐릭터','임무판','×'])
 assert.ok(menu.includes("openWorldPanel('character')"))
 assert.ok(menu.includes("openWorldPanel('missions')"))
})

test('dashboard displays at most five fields using leaf field progress and a fixed 100-mission goal',()=>{
 assert.ok(ui.includes('fieldGrowthRanking(state.value).slice(0,5)'))
 assert.ok(ui.includes('v-for="(item,index) in ranking"'))
})

test('completed zero-stage fields show a development lock instead of accepting more missions',()=>{
 assert.ok(ui.includes('{{number.format(item.count)}} / {{LEVEL_ZERO_FIELD_GOAL}}건'))
 assert.ok(ui.includes('goalStatus(mission.fieldId)'))
 assert.ok(ui.includes('다음 단계 미개발'))
 assert.ok(!ui.includes('item.percent'))
})
