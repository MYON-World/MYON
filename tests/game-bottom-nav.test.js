import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const ui=await readFile(new URL('../src/components/BasicGame.vue',import.meta.url),'utf8')
test('new game opens story before character registration or missions without a world map',()=>{
 for(const name of ['캐릭터 정보','개인 업그레이드','진행 중인 임무','알림판','전체 운영 현황'])assert.ok(ui.includes('aria-label="'+name+'" v-show="panelTab===\'character\'"'))
 assert.ok(ui.includes('aria-label="임무판" v-show="panelTab===\'missions\'"'))
 assert.ok(ui.includes("let initialTab='story'"))
 assert.ok(ui.includes("const isRegionPage=computed(()=>props.account===DEVICE_ACCOUNT||characterComplete.value)"))
 assert.ok(ui.includes('@submit.prevent="registerCharacter"'))
 assert.ok(ui.includes("if(openIfMissing&&!characterComplete.value)selectGameTab('story')"))
 assert.ok(ui.includes("isActivityLocked('character')||locationBusy"))
 assert.ok(ui.includes("isActivityLocked('missions')||locationBusy"))
 assert.ok(ui.includes("toggleRegionPersonal('character')"))
 assert.ok(ui.includes("toggleRegionPersonal('missions')"))
 assert.ok(!ui.includes('id="world-location-menu"'))
 assert.ok(!ui.includes('aria-label="월드"'))
 assert.ok(!ui.includes('← 월드</button>'))
 assert.ok(!ui.includes('지역 이동으로 임무판이 개선될 예정입니다.'))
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

test('story opens as its own first activity menu without unlocking the later facilities',()=>{
 assert.ok(ui.includes('class="region-menu-group story-menu-group"'))
 assert.ok(ui.includes('class="region-menu-group character-menu-group"'))
 assert.ok(ui.includes('class="region-menu-group mission-menu-group"'))
 assert.doesNotMatch(ui,/<div class="region-mobile-controls">/)
 assert.doesNotMatch(ui,/>개인 메뉴 <span/)
 assert.ok(ui.includes(".sort((a,b)=>Number(isActivityLocked(a.place))-Number(isActivityLocked(b.place))||regionFacilityName(a.place).localeCompare(regionFacilityName(b.place),'ko'))"))
 assert.match(ui,/data-panel="story"[^>]*@click="toggleStory">스토리/)
 assert.match(ui,/id="region-inline-story"/)
 assert.match(ui,/aria-label="스토리" v-show="panelTab==='story'"/)
 assert.match(ui,/const LOCKED_ACTIVITY_PLACES=new Set/)
})
