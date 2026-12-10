import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const app = await readFile(new URL('../src/App.vue', import.meta.url), 'utf8')
const css = await readFile(new URL('../src/style.css', import.meta.url), 'utf8')

test('현재가 기본 메뉴이며 세 메뉴만 제공한다', () => {
  assert.ok(app.includes("const activeMenu = ref('current')"))
  const menus = app.split('const menus = [')[1].split(']')[0]
  assert.deepEqual([...menus.matchAll(/label: '([^']+)'/g)].map(match => match[1]), ['현재', '리온', '위키'])
  assert.ok(app.includes('@click="activeMenu = menu.id"'))
  assert.ok(app.includes(':aria-current="activeMenu === menu.id'))
})

test('메뉴별 콘텐츠는 하나의 중앙 영역에서 전환한다', () => {
  const content = app.split('<div class="rion-content">')[1].split('<nav class="rion-navigation"')[0]
  assert.ok(content.includes("v-if=\"activeMenu === 'current'\""))
  assert.ok(content.includes("v-else-if=\"activeMenu === 'rion'\""))
  assert.ok(content.includes('v-else class="menu-layout wiki-layout"'))
  for (const region of ['정보 전달 영역','선택 및 갈림길 영역','유저 리온 상태','검색 영역','분류 및 탐색 영역','정보 열람 영역']) {
    assert.ok(content.includes(region), `누락된 영역: ${region}`)
  }
  const current = content.split('v-else-if="activeMenu === \'rion\'"')[0]
  assert.match(current, /class="[^"]*repeat-board[^"]*"/)
  assert.match(current, /v-for="mission in availableMissions"/)
  assert.match(current, /v-if="requests\.active\?\.id === mission\.id" class="repeat-progress"/)
  assert.match(current, /<progress class="mission-progress" :value="missionProgress" max="100"/)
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


test('위키 상세는 선택한 항목의 버튼 바로 아래에 표시한다', () => {
  assert.match(app, /\<template v-for="entry in visibleWiki" :key="entry\.id">\s*<button[^>]*:aria-expanded="selectedWiki\?\.id === entry\.id"[^>]*>[\s\S]*?<\/button>\s*<article v-if="selectedWiki\?\.id === entry\.id"[^>]*>[\s\S]*?<\/article>\s*<\/template>/)
  assert.doesNotMatch(app, /<article v-if="selectedWiki"/)
  assert.ok(app.includes("wikiSelected = wikiSelected === entry.id ? '' : entry.id"))
})
