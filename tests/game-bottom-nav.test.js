import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const ui=await readFile(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
test('dashboard shows status and active missions; upgrades precede shared mission browsing',()=>{
 const dashboardSections=['전체 운영 현황','진행 중인 임무']
 for(const name of dashboardSections)assert.ok(ui.includes('aria-label="'+name+'" v-show="gameTab===\'dashboard\'"'))
 assert.ok(ui.includes('aria-label="서버 임무판" v-show="gameTab===\'missions\'"'))
 assert.ok(ui.includes('aria-label="개인 업그레이드" v-show="gameTab===\'missions\'"'))
 assert.ok(!ui.includes('aria-label="개인 업그레이드" v-show="gameTab===\'dashboard\'"'))
 assert.ok(ui.indexOf('aria-label="개인 업그레이드"')<ui.indexOf('aria-label="서버 임무판"'))
 const positions=dashboardSections.map(name=>ui.indexOf('aria-label="'+name+'"'))
 assert.ok(positions[0]<positions[1])
 assert.ok(ui.includes('aria-label="게임 하단 메뉴"'))
 assert.ok(ui.includes('disabled aria-label="설정 (잠김)"'))
 assert.ok(ui.includes('disabled aria-label="운영 (잠김)"'))
 assert.ok(ui.indexOf('>임무판</span>')<ui.indexOf('>운영</span>')&&ui.indexOf('>운영</span>')<ui.indexOf('>설정</span>'))
 assert.ok(ui.includes('grid-template-columns:repeat(4,minmax(0,1fr))'))
 assert.ok(ui.includes("let initialTab='dashboard'"))
 assert.ok(ui.includes("selectGameTab('missions')"))
 assert.ok(ui.includes('.game-bottom-nav { flex-shrink:0;'))
 assert.ok(ui.includes('.game-scroll { flex:1;'))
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
