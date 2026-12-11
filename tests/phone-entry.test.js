import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { isMobileDevice, enterMobileFullscreen, leaveGameFullscreen } from '../src/fullscreen.js'

const app = await readFile(new URL('../src/App.vue', import.meta.url), 'utf8')
const css = await readFile(new URL('../src/style.css', import.meta.url), 'utf8')
const symbol = await readFile(new URL('../src/components/RionSymbol.vue', import.meta.url), 'utf8')

test('원페이지는 시작 선택이나 콘텐츠 없이 헤더와 빈 본문만 표시한다', () => {
  assert.match(app, /<section v-else class="rion-screen"/)
  assert.match(app, /<header class="rion-header">/)
  assert.match(app, /<section class="rion-content" aria-label="콘텐츠 영역"><\/section>/)
  for (const text of ['플레이 선택', '운송 / 교통', '개인택시', '영업 시작', '운행 현황', '<nav', 'rion-navigation', 'enterTaxi', 'toggleTaxi']) {
    assert.ok(!app.includes(text), text)
  }
  assert.match(app, /v-if="!appOpened" class="rion-check"/)
  assert.match(app, /v-else class="rion-screen"/)
  assert.ok(css.includes('grid-template-rows: auto minmax(0, 1fr)'))
  assert.ok(!css.includes('.rion-navigation'))
})

test('기존 리온 심볼, 표준시, 배경과 모바일 화면을 유지한다', () => {
  assert.match(app, /<RionSymbol \/>/)
  assert.match(app, /class="standard-clock"/)
  assert.match(app, /clockLabel.time/)
  assert.match(app, /clockLabel.date/)
  assert.match(app, /setInterval\(refreshClock, 1000\)/)
  assert.match(app, /clearInterval\(clockTimer\)/)
  assert.match(css, /background: #111e2b/)
  assert.match(css, /height: 100dvh/)
  assert.match(css, /\.rion-header/)
  assert.match(css, /\.standard-clock-time/)
  assert.match(css, /\.rion-content/)
  assert.ok(symbol.includes('icons/rion.svg'))
})

test('모바일 전체 화면 유틸리티는 PC에 적용하지 않는다', async () => {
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

test('전체 화면 미지원 또는 거절은 안전하게 처리한다', async () => {
  assert.equal(await enterMobileFullscreen({}, true), false)
  assert.equal(await enterMobileFullscreen({ fullscreenEnabled: true, documentElement: { requestFullscreen: async () => { throw Error('denied') } } }, true), false)
})

test('홈 복귀는 요청한 전체 화면만 종료한다', async () => {
  let exits = 0
  const doc = { fullscreenElement: {}, exitFullscreen: async () => { exits++ } }
  assert.equal(await enterMobileFullscreen(doc, true), false)
  await leaveGameFullscreen(doc, Promise.resolve(false))
  assert.equal(exits, 0)
  await leaveGameFullscreen(doc, Promise.resolve(true))
  assert.equal(exits, 1)
})

test('기존 리온 심볼을 상단에 그대로 사용한다', async () => {
  const header = app.split('<header class="rion-header">')[1].split('</header>')[0]
  assert.ok(header.includes('<RionSymbol />'))
  assert.ok(header.includes('>리온<'))
  const image = await readFile(new URL('../public/icons/rion.svg', import.meta.url), 'utf8')
  assert.ok(image.includes('viewBox="0 0 192 192"'))
  assert.ok(!image.includes('<rect'))
  assert.ok(!image.includes('<image'))
})

test('파비콘과 홈 화면 아이콘의 리온 디자인을 유지한다', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8')
  const manifest = JSON.parse(await readFile(new URL('../public/manifest.webmanifest', import.meta.url), 'utf8'))
  for (const name of ['icons/rion.svg','icons/rion-32.png','icons/rion-180.png','manifest.webmanifest']) assert.ok(html.includes(name))
  assert.equal(manifest.start_url, './')
  assert.equal(manifest.scope, './')
  for (const [size, file] of [[32,'rion-32.png'],[180,'rion-180.png'],[192,'rion-192.png'],[512,'rion-512.png']]) {
    const png = await readFile(new URL('../public/icons/' + file, import.meta.url))
    assert.equal(png.subarray(0,8).toString('hex'), '89504e470d0a1a0a')
    assert.equal(png.readUInt32BE(16), size)
    assert.equal(png.readUInt32BE(20), size)
    if(size >= 192) assert.ok(manifest.icons.some(icon => icon.src === 'icons/' + file && icon.sizes === size+'x'+size))
  }
})
