import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { isMobileDevice, enterMobileFullscreen, leaveGameFullscreen } from '../src/fullscreen.js'

const app = await readFile(new URL('../src/App.vue', import.meta.url), 'utf8')
const css = await readFile(new URL('../src/style.css', import.meta.url), 'utf8')
const symbol = await readFile(new URL('../src/components/RionSymbol.vue', import.meta.url), 'utf8')

test('예비 시작 화면은 리온 버튼 하나만 정중앙에 표시한다', () => {
  const home = app.split('<section v-if="!appOpened && !checking"')[1].split('</section>')[0]
  assert.equal(home.split('<button').length - 1, 1)
  assert.ok(home.includes('@click="openRion(true)"'))
  assert.ok(home.includes('<RionSymbol />'))
  assert.ok(home.includes('>리온<'))
  for (const name of ['phone-frame', 'status-bar', 'camera', 'home-indicator', 'StoryZero', '게임 시작하기']) {
    assert.ok(!app.includes(name))
    assert.ok(!css.includes(name))
  }
  assert.ok(css.includes('place-items: center'))
  assert.ok(symbol.includes('icons/rion.svg'))
  assert.ok(css.includes('.rion-home { background: #000; }'))
})
test('최초 실행은 터치 없이 확인 절차를 시작하며 전체 화면 요청은 수동 진입에서만 한다', () => {
  assert.ok(app.includes('onMounted(() => {'))
  assert.ok(app.includes('void openRion()'))
  assert.ok(app.includes('async function openRion(requestFullscreen = false)'))
  assert.ok(app.includes('if (checking.value || appOpened.value) return'))
  assert.ok(app.includes('if (requestFullscreen) void enterMobileFullscreen'))
  assert.ok(app.indexOf('await runEntryChecks(') < app.indexOf('appOpened.value = true'))
})
test('앱 진입 및 접근성을 유지하고 상단 홈 버튼을 표준시로 교체한다', () => {
  assert.ok(app.includes('appOpened.value = true'))
  assert.ok(!app.includes('@click="goHome"'))
  assert.ok(app.includes('class="standard-clock"'))
  assert.ok(app.includes('clockLabel.time'))
  assert.ok(app.includes('clockLabel.date'))
  assert.ok(app.includes('setInterval(refreshClock, 1000)'))
  assert.ok(app.includes('clearInterval(clockTimer)'))
  assert.ok(app.includes("document.addEventListener('visibilitychange', refreshClock)"))
  assert.ok(app.includes("document.removeEventListener('visibilitychange', refreshClock)"))
  assert.ok(css.includes('.standard-clock-time'))
  assert.ok(css.includes('tabular-nums'))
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
  const image = await readFile(new URL('../public/icons/rion.svg', import.meta.url), 'utf8')
  assert.ok(image.includes('viewBox="0 0 192 192"'))
  assert.ok(!image.includes('<rect'))
  assert.ok(!image.includes('<image'))
})


test('파비콘 및 홈 화면 아이콘이 동일한 리온 디자인으로 연결된다', async () => {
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

test('자동 업데이트는 기존 화면 진입보다 먼저 처리한다', () => {
  assert.ok(app.indexOf("if (decision === 'reload')") < app.indexOf('appOpened.value = true'))
  assert.ok(app.includes('window.location.replace(target)'))
  assert.ok(app.indexOf("if (decision === 'blocked')") < app.indexOf('appOpened.value = true'))
  assert.ok(app.includes('v-if="updateBlocked"'))
})
