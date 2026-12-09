import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { isMobileDevice, enterMobileFullscreen, leaveGameFullscreen } from '../src/fullscreen.js'

const app = await readFile(new URL('../src/App.vue', import.meta.url), 'utf8')
const css = await readFile(new URL('../src/style.css', import.meta.url), 'utf8')
const symbol = await readFile(new URL('../src/components/RionSymbol.vue', import.meta.url), 'utf8')

test('시작 화면은 리온 버튼 하나만 정중앙에 표시한다', () => {
  const home = app.split('<section v-if="!appOpened"')[1].split('</section>')[0]
  assert.equal(home.split('<button').length - 1, 1)
  assert.ok(home.includes('@click="openRion"'))
  assert.ok(home.includes('<RionSymbol />'))
  assert.ok(home.includes('>리온<'))
  for (const name of ['phone-frame', 'status-bar', 'camera', 'home-indicator', 'StoryZero', '게임 시작하기']) {
    assert.ok(!app.includes(name))
    assert.ok(!css.includes(name))
  }
  assert.ok(css.includes('place-items: center'))
  assert.ok(symbol.includes('../assets/rion-icon.webp'))
  assert.ok(css.includes('.rion-home { background: #000; }'))
})
test('앱 진입과 홈 복귀 및 접근성을 유지한다', () => {
  assert.ok(app.includes('appOpened.value = true'))
  assert.ok(app.includes('appOpened.value = false'))
  assert.ok(app.includes('@click="goHome"'))
  assert.ok(app.includes('v-else class="rion-screen"'))
  assert.ok(css.includes('button:focus-visible'))
  assert.ok(css.includes('prefers-reduced-motion'))
  assert.ok(css.includes('100dvh'))
})
test('모바일만 전체 화면을 요청하며 PC에는 적용하지 않는다', async () => {
  assert.equal(isMobileDevice({ userAgent: 'Android' }), true)
  assert.equal(isMobileDevice({ userAgent: 'iPhone' }), true)
  assert.equal(isMobileDevice({ platform: 'MacIntel', maxTouchPoints: 5 }), true)
  assert.equal(isMobileDevice({ platform: 'MacIntel', maxTouchPoints: 0 }), false)
  let calls = 0
  const doc = { fullscreenEnabled: true, documentElement: { requestFullscreen: async () => { calls++ } } }
  assert.equal(await enterMobileFullscreen(doc, false), false)
  assert.equal(calls, 0)
  assert.equal(await enterMobileFullscreen(doc, true), true)
  assert.equal(calls, 1)
})
test('전체 화면 미지원 또는 거절 시에도 진입을 막지 않는다', async () => {
  assert.equal(await enterMobileFullscreen({}, true), false)
  assert.equal(await enterMobileFullscreen({ fullscreenEnabled: true, documentElement: { requestFullscreen: async () => { throw Error('denied') } } }, true), false)
})
test('홈 복귀는 게임이 요청한 전체 화면만 종료한다', async () => {
  let exits = 0
  const doc = { fullscreenElement: {}, exitFullscreen: async () => { exits++ } }
  assert.equal(await enterMobileFullscreen(doc, true), false)
  await leaveGameFullscreen(doc, Promise.resolve(false))
  assert.equal(exits, 0)
  await leaveGameFullscreen(doc, Promise.resolve(true))
  assert.equal(exits, 1)
})

test('앱 실행 후 상단에는 동일한 리온 심볼이 나타난다', async () => {
  const header = app.split('<header class="rion-header">')[1].split('</header>')[0]
  assert.ok(header.includes('<RionSymbol />'))
  assert.ok(header.includes('>리온<'))
  const image = await readFile(new URL('../src/assets/rion-icon.webp', import.meta.url))
  assert.equal(image.toString('ascii', 0, 4), 'RIFF')
  assert.equal(image.toString('ascii', 8, 12), 'WEBP')
})
