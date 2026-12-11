import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const app = await readFile(new URL('../src/App.vue', import.meta.url), 'utf8')
const css = await readFile(new URL('../src/style.css', import.meta.url), 'utf8')

test('로딩 후 기존 디자인과 빈 원페이지만 표시한다', () => {
  assert.match(app, /v-if="!appOpened" class="rion-check"/)
  assert.match(app, /v-else class="rion-screen"/)
  assert.match(app, /<header class="rion-header">/)
  assert.match(app, /<section class="rion-content" aria-label="콘텐츠 영역"><\/section>/)
  for (const phrase of ['플레이 선택', '운송 / 교통', '개인택시', '영업 시작', '운행 현황', '<nav', 'rion-navigation', 'enterTaxi', 'toggleTaxi']) {
    assert.equal(app.includes(phrase), false, phrase)
  }
  assert.match(css, /grid-template-rows: auto minmax\(0, 1fr\)/)
  assert.match(css, /height: 100dvh/)
  assert.match(css, /background: #111e2b/)
  assert.equal(css.includes('.rion-navigation'), false)
})

test('리온 로딩 및 업데이트 확인 절차를 유지한다', () => {
  assert.match(app, /runEntryChecks\(/)
  assert.match(app, /entryDecision\(/)
  assert.match(app, /revisionRequestUrl\(/)
  assert.match(app, /window.location.replace\(target\)/)
  assert.match(app, /onMounted\(\(\) => \{/)
  assert.match(app, /void openRion\(\)/)
  assert.match(app, /v-if="updateBlocked"/)
  assert.match(css, /\.rion-check/)
  assert.match(css, /rion-check-pulse/)
  assert.match(css, /prefers-reduced-motion/)
})

test('리온 심볼, 표준시 및 아이콘 연결을 유지한다', async () => {
  assert.match(app, /<RionSymbol \/>/)
  assert.match(app, /clockLabel.time/)
  assert.match(app, /clockLabel.date/)
  assert.match(app, /setInterval\(refreshClock, 1000\)/)
  assert.match(app, /clearInterval\(clockTimer\)/)
  assert.match(css, /\.standard-clock-time/)
  assert.match(css, /tabular-nums/)
  const symbol = await readFile(new URL('../src/components/RionSymbol.vue', import.meta.url), 'utf8')
  const svg = await readFile(new URL('../public/icons/rion.svg', import.meta.url), 'utf8')
  assert.match(symbol, /icons\/rion.svg/)
  assert.match(svg, /viewBox="0 0 192 192"/)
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
