import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { roadmap, changes } from '../src/content.js'
import { initialNavigation, navigate } from '../src/navigation.js'

test('공개 개발 로드맵은 미완료 10개를 유지한다', () => {
  assert.equal(roadmap.length, 10)
  assert.equal(new Set(roadmap.map(item => item.key)).size, 10)
  assert.ok(roadmap.every(item => item.title && item.status !== '완료'))
  assert.equal(roadmap[0].status, '게임 시작 페이지 구성 중')
})

test('변경 기록은 유지한다', () => {
  assert.ok(changes.length >= 3)
  assert.ok(changes.every(entry => /^\d{4}-\d{2}-\d{2}$/.test(entry.date) && entry.text))
})

test('시작 → 게임 → 개발 구역 → 시작 지역 → 시작 화면 전환', () => {
  assert.deepEqual(initialNavigation, { page: 'entry', region: 'start' })
  const started = navigate(initialNavigation, 'start-game')
  assert.deepEqual(started, { page: 'game', region: 'start' })
  const development = navigate(started, 'visit-development')
  assert.deepEqual(development, { page: 'game', region: 'development' })
  assert.deepEqual(navigate(development, 'visit-development'), development)
  const returned = navigate(development, 'return-start')
  assert.deepEqual(returned, { page: 'game', region: 'start' })
  assert.deepEqual(navigate(returned, 'exit-game'), initialNavigation)
})

test('첫 화면은 시작 버튼만 표시하며 개발 기록은 지역 이동 후 노출', async () => {
  const app = await readFile(new URL('../src/App.vue', import.meta.url), 'utf8')
  assert.match(app, /v-if="navigation\.page === 'entry'"/)
  assert.match(app, /@click="move\('start-game'\)"/)
  assert.match(app, /@click="move\('visit-development'\)"/)
  assert.match(app, /v-else class="development-area"/)
  assert.match(app, /변경 기록/)
  assert.doesNotMatch(app, /github\.com/i)
})

test('스타일 개선 후에도 처음 화면은 시작 버튼 하나이고 개발 기록은 지역 안에 둔다', async () => {
  const app = await readFile(new URL('../src/App.vue', import.meta.url), 'utf8')
  const style = await readFile(new URL('../src/style.css', import.meta.url), 'utf8')
  const firstScreen = app.match(/<main v-if="navigation.page === 'entry'"[\s\S]*?<\/main>/)?.[0]
  assert.ok(firstScreen)
  assert.equal((firstScreen.match(/<button\b/g) ?? []).length, 1)
  assert.doesNotMatch(firstScreen, /개발 로드맵|변경 기록/)
  assert.doesNotMatch(style, /\.entry-screen::before/)
  assert.doesNotMatch(style, /\.entry-screen::after/)
  assert.doesNotMatch(style, /\.myon-brand--large::before/)
  assert.match(style, /\.region-card/)
  assert.match(style, /prefers-reduced-motion/)
  assert.equal(roadmap.length, 10)
})

test('시작 화면과 게임 헤더에 공통 MYON 로고를 사용한다', async () => {
  const app = await readFile(new URL('../src/App.vue', import.meta.url), 'utf8')
  const logo = await readFile(new URL('../src/components/MyonLogo.vue', import.meta.url), 'utf8')
  const style = await readFile(new URL('../src/style.css', import.meta.url), 'utf8')
  assert.match(app, /<MyonLogo size="large"/)
  assert.match(app, /<MyonLogo size="small"/)
  assert.match(logo, /viewBox="0 0 120 120"/)
  assert.match(style, /\.entry-brand \.start-button/)
})

test('새로운 관문 심볼만 표시하고 MYON 워드마크를 렌더링하지 않는다', async () => {
  const app = await readFile(new URL('../src/App.vue', import.meta.url), 'utf8')
  const logo = await readFile(new URL('../src/components/MyonLogo.vue', import.meta.url), 'utf8')
  const style = await readFile(new URL('../src/style.css', import.meta.url), 'utf8')
  assert.match(logo, /useId\(\)/)
  assert.match(logo, /myon-gate-outer/)
  assert.match(logo, /viewBox="0 0 120 120"/)
  assert.doesNotMatch(logo, /myon-wordmark|<span|>MYON</)
  assert.doesNotMatch(style, /myon-wordmark/)
  assert.match(app, /<MyonLogo size="large"/)
  assert.match(app, /<MyonLogo size="small"/)
  assert.match(style, /prefers-reduced-motion/)
})

test('시작 화면에 주인공 프롤로그와 첫 대사를 표시하면서 버튼은 하나만 유지한다', async () => {
  const app = await readFile(new URL('../src/App.vue', import.meta.url), 'utf8')
  const style = await readFile(new URL('../src/style.css', import.meta.url), 'utf8')
  const firstScreen = app.match(/<main v-if="navigation.page === 'entry'"[\s\S]*?<\/main>/)?.[0]
  assert.ok(firstScreen)
  assert.match(firstScreen, /PROLOGUE/)
  assert.match(firstScreen, /현실 세계에서 큰 시련을 겪은 한 사람/)
  assert.match(firstScreen, /여기 주인은 나야/)
  assert.equal((firstScreen.match(/<button\b/g) ?? []).length, 1)
  assert.match(firstScreen, /@click="move\('start-game'\)"/)
  assert.match(style, /\.entry-prologue/)
  assert.match(style, /\.entry-declaration/)
})


test('교통 0은 운행 시작, 15초 진행, 도착 및 반복 운행이 가능하다', async () => {
  const { TRAFFIC0_DURATION, initialTraffic0, departTraffic0, tickTraffic0 } = await import('../src/traffic0.js')
  assert.equal(TRAFFIC0_DURATION, 15)
  assert.deepEqual(tickTraffic0(initialTraffic0), initialTraffic0)
  let state = departTraffic0(initialTraffic0)
  assert.equal(state.phase, 'running')
  assert.equal(departTraffic0(state), state)
  for (let index = 0; index < TRAFFIC0_DURATION; index++) state = tickTraffic0(state)
  assert.deepEqual(state, { phase: 'complete', remaining: 0, completed: 1 })
  assert.deepEqual(tickTraffic0(state), state)
  state = departTraffic0(state)
  assert.equal(state.remaining, TRAFFIC0_DURATION)
  for (let index = 0; index < TRAFFIC0_DURATION; index++) state = tickTraffic0(state)
  assert.equal(state.completed, 2)
})

test('시작 지역에서 교통 0을 체험하고 되돌아올 수 있다', async () => {
  const app = await readFile(new URL('../src/App.vue', import.meta.url), 'utf8')
  const started = navigate(initialNavigation, 'start-game')
  const traffic = navigate(started, 'visit-traffic')
  assert.deepEqual(traffic, { page: 'game', region: 'traffic' })
  assert.deepEqual(navigate(traffic, 'return-start'), started)
  assert.deepEqual(navigate(traffic, 'visit-development'), traffic)
  assert.match(app, /STORY 0/)
  assert.match(app, /뭔가 이상해요/)
  assert.match(app, /체크해 봅시다/)
  assert.ok(app.indexOf('</header>') < app.indexOf('class="story-zero"'))
  assert.ok(app.indexOf('class="story-zero"') < app.indexOf('class="world-area"'))
  assert.match(app, /@click="move\('visit-traffic'\)"/)
  assert.match(app, /@click="depart"/)
  assert.match(app, /setInterval/)
  assert.match(app, /clearInterval/)
})

test('탑메뉴는 기존 심볼, 마이온, 한국 표준시간만 표시한다', async () => {
  const app = await readFile(new URL('../src/App.vue', import.meta.url), 'utf8')
  const logo = await readFile(new URL('../src/components/MyonLogo.vue', import.meta.url), 'utf8')
  const clock = await readFile(new URL('../src/components/StandardClock.vue', import.meta.url), 'utf8')
  const header = app.match(/<header class="game-header">[\s\S]*?<\/header>/)?.[0]
  assert.ok(header)
  assert.match(header, /<MyonLogo size="small"\s*\/>/)
  assert.match(header, /마이온/)
  assert.match(header, /<StandardClock\s*\/>/)
  assert.doesNotMatch(header, /현재 지역|시작 화면/)
  assert.match(logo, /myon-gate-outer/)
  assert.match(clock, /Asia\/Seoul/)
  assert.match(clock, /formatToParts/)
  assert.match(clock, /clearInterval/)
})
