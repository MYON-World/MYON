import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const ui=await readFile(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
test('dashboard shows status, character shows upgrades and active missions; mission board stays separate',()=>{
 const dashboardSections=['전체 운영 현황']
 for(const name of dashboardSections)assert.ok(ui.includes('aria-label="'+name+'" v-show="gameTab===\'dashboard\'"'))
 assert.ok(ui.includes('aria-label="서버 임무판" v-show="gameTab===\'missions\'"'))
 assert.ok(ui.includes('aria-label="개인 업그레이드" v-show="gameTab===\'character\'"'))
 assert.ok(!ui.includes('aria-label="개인 업그레이드" v-show="gameTab===\'dashboard\'"'))
 assert.ok(ui.indexOf('aria-label="캐릭터 정보"')<ui.indexOf('aria-label="개인 업그레이드"'))
 assert.ok(ui.indexOf('aria-label="개인 업그레이드"')<ui.indexOf('aria-label="진행 중인 임무"'))
 assert.ok(ui.includes('aria-label="진행 중인 임무" v-show="gameTab===\'character\'"'))
 assert.ok(ui.indexOf('aria-label="캐릭터 정보"')<ui.indexOf('aria-label="진행 중인 임무"'))
 assert.ok(ui.indexOf('aria-label="진행 중인 임무"')<ui.indexOf('aria-label="전체 운영 현황"'))
 assert.ok(ui.includes('aria-label="게임 하단 메뉴"'))
 assert.ok(ui.includes("selectGameTab('character')"))
 assert.ok(ui.includes('aria-label="캐릭터 정보" v-show="gameTab===\'character\'"'))
 assert.ok(ui.includes('@submit.prevent="registerCharacter"'))
 assert.ok(ui.includes('성별은 최초 등록 후 변경할 수 없습니다.'))
 assert.ok(ui.includes("props.api('/api/game-character')"))
 assert.ok(ui.includes("['dashboard','character','missions'].includes(savedTab)"))
 assert.ok(ui.includes('disabled aria-label="운영 (잠김)"'))
 const nav=ui.slice(ui.indexOf('<nav class="game-bottom-nav"'),ui.indexOf('</nav>'))
 assert.deepEqual([...nav.matchAll(/<span>([^<]+)<\/span>/g)].map(match=>match[1]),['대시보드','캐릭터','운영','임무판'])
 assert.equal((nav.match(/<button type="button" disabled/g)||[]).length,1)
 assert.ok(!nav.includes('설정'))
 assert.ok(ui.includes("['dashboard','character','missions'].includes(tab)"))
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
