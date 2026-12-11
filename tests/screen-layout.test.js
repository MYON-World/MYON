import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const app = await readFile(new URL('../src/App.vue', import.meta.url), 'utf8')
const css = await readFile(new URL('../src/style.css', import.meta.url), 'utf8')

test('월드가 기본 메뉴이며 세 메뉴만 제공한다', () => {
  assert.ok(app.includes("const activeMenu = ref('world')"))
  const menus = app.split('const menus = [')[1].split(']')[0]
  assert.deepEqual([...menus.matchAll(/label: '([^']+)'/g)].map(match => match[1]), ['월드', '임무', '리온'])
  assert.ok(app.includes('@click="activeMenu = menu.id"'))
  assert.ok(app.includes(':aria-current="activeMenu === menu.id'))
})

test('메뉴별 콘텐츠는 하나의 중앙 영역에서 전환한다', () => {
  const content = app.split('<div class="rion-content">')[1].split('<nav class="rion-navigation"')[0]
  assert.ok(content.includes("v-if=\"activeMenu === 'world'\""))
  assert.ok(content.includes("v-else-if=\"activeMenu === 'rion'\""))
  assert.ok(content.includes("v-else-if=\"activeMenu === 'missions'\""))
  assert.ok(!content.includes('wiki-layout'))
  for (const region of ['정보 전달 영역','현재 진행 영역','선택 및 갈림길 영역','유저 리온 상태','수락한 임무','발견한 리온']) {
    assert.ok(content.includes(region), `누락된 영역: ${region}`)
  }
  const current = content.split('v-else-if="activeMenu === \'missions\'"')[0]
  const missions = content.split('v-else-if="activeMenu === \'missions\'"')[1].split('v-else-if="activeMenu === \'rion\'"')[0]
  const rion = content.split('v-else-if="activeMenu === \'rion\'"')[1]
  assert.match(missions, /v-for="mission in availableMissions"/)
  assert.match(missions, /v-for="quest in acceptedMissions"/)
  assert.doesNotMatch(current, /v-for="mission in availableMissions"/)
  assert.doesNotMatch(rion, /v-for="quest in acceptedMissions"/)
  assert.match(current, /class="[^"]*repeat-board[^"]*"/)
  assert.match(current, /v-if="activeMission"/)
  assert.match(current, /activeMission\.steps\.slice\(0, activeQuest\.step \+ 1\)/)
  assert.match(current, /@click="finishMissionStep"/)
  assert.match(current, /<FieldActivities :player="player" :state="fieldState"/)
  assert.doesNotMatch(current, /:value="missionProgress"/)
})

test('상단과 하단은 중앙 스크롤 영역 바깥에 배치한다', () => {
  assert.ok(app.indexOf('</header>') < app.indexOf('<div class="rion-content">'))
  assert.ok(app.indexOf('<div class="rion-content">') < app.indexOf('<nav class="rion-navigation"'))
  assert.ok(css.includes('grid-template-rows: auto minmax(0, 1fr) auto'))
  assert.match(css, /\.rion-content\s*\{[^}]*overflow: auto/)
  assert.ok(css.includes('grid-template-columns: repeat(3, minmax(0, 1fr))'))
})

test('sample region headings are not visible', () => { assert.doesNotMatch(app, /<h2>[^<]*영역<\/h2>/) })

test('중앙 스크롤은 허용하고 스크롤바만 숨긴다', () => {
  assert.match(css, /\.rion-content\s*\{[^}]*overflow: auto[^}]*scrollbar-width: none/)
  assert.match(css, /\.rion-content::-webkit-scrollbar\s*\{[^}]*display: none/)
})


test('위키는 데이터 리온 도입 전 하단 메뉴에서 숨긴다', () => {
  assert.doesNotMatch(app, /wiki-layout|label: '위키'/)
  assert.doesNotMatch(app, /label: '경영'/)
  assert.match(app, /wasActive && !next.active && activeMenu.value === 'world'/)
  assert.match(app, /activeMenu.value = 'missions'/)
  assert.match(app, /activeMenu.value = 'world'/)
  assert.match(app, /@click="startMission\(quest.id\)"/)
})
