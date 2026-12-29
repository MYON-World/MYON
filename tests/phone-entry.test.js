import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const app = await readFile(new URL('../src/App.vue', import.meta.url), 'utf8')
const css = await readFile(new URL('../src/style.css', import.meta.url), 'utf8')

test('리온 헤더 아래 일정 화면을 표시하고 기존 게임과 구글 테스트는 없다', () => {
  assert.match(app, /v-if="page === 'home'" class="rion-screen myon-home-screen"/)
  assert.doesNotMatch(app, /<section[^>]*class="rion-check"/)
  assert.match(app, /v-if="liveUpdating \|\| !appOpened" class="myon-launch-update"/)
  assert.match(app, /v-else-if="page === 'schedule'" class="rion-screen"/)
  assert.match(app, /<header class="rion-header">/)
  assert.match(app, /<section class="rion-content" aria-label="콘텐츠 영역">/)
  assert.ok(app.includes('<ScheduleBoard :now-ms="clock.nowMs" :sync-api="api" :account="user?.email || \'\'" :login="startGoogleLogin" :logout="logout" :login-ready="googleReady" :login-busy="loginBusy" :login-error="authError" />'))
  assert.doesNotMatch(app, /google-calendar|connectGoogle|loadGoogleEvents|calendar-test/)
  for (const removed of ['Management', 'createManagementPlayer', 'advanceManagement',
    'buyLotteryTicket', 'loadPlayerSave', 'persistPlayerSave', 'snapshotPlayerForSave',
    'rion-notice', 'myon-world-player', 'indexedDB', '게임 방향을 전면 재설계']) {
    assert.equal(app.includes(removed), false, removed)
  }
  assert.match(css, /grid-template-rows: auto minmax\(0, 1fr\)/)
  assert.doesNotMatch(css, /\.management-page\s*\{/)
  assert.doesNotMatch(css, /\.rion-notice\s*\{/)
  assert.match(css, /overflow-y: auto/)
  assert.match(css, /scrollbar-width: none/)
  assert.match(css, /\.rion-content::-webkit-scrollbar \{ display: none; \}/)
  assert.match(css, /height: 100dvh/)
  assert.match(css, /background: #111e2b/)
  assert.doesNotMatch(css, /\.calendar-test/)
})

test('기존 로딩 및 업데이트 확인 절차를 유지한다', () => {
  for (const required of ['runEntryChecks(', 'entryDecision(', 'revisionRequestUrl(',
    'window.location.replace(target)', 'void openRion()', 'v-if="updateBlocked"',
    'setInterval(refreshClock, 1000)', 'clearInterval(clockTimer)']) {
    assert.ok(app.includes(required), required)
  }
  assert.match(css, /\.rion-check/)
  assert.match(css, /rion-check-pulse/)
  assert.match(css, /prefers-reduced-motion/)
})

test('리온 심볼, 표준시, 아이콘 연결을 유지한다', async () => {
  assert.match(app, /<RionSymbol \/>/)
  assert.match(app, /clockLabel.time/)
  assert.match(app, /clockLabel.date/)
  assert.match(css, /\.standard-clock-time/)
  assert.match(css, /tabular-nums/)
  const symbol = await readFile(new URL('../src/components/RionSymbol.vue', import.meta.url), 'utf8')
  const svg = await readFile(new URL('../public/icons/rion.svg', import.meta.url), 'utf8')
  assert.match(symbol, /icons\/rion.svg/)
  assert.match(svg, /viewBox="0 0 192 192"/)
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8')
  const manifest = JSON.parse(await readFile(new URL('../public/manifest.webmanifest', import.meta.url), 'utf8'))
  for (const name of ['icons/rion.svg','icons/rion-32.png','icons/rion-180.png','manifest.webmanifest']) assert.ok(html.includes(name))
  assert.match(html, /<title>MYON<\/title>/)
  assert.match(app, /<RionSymbol \/><span>MYON<\/span>/)
  assert.equal(manifest.name, 'MYON')
  assert.equal(manifest.short_name, 'MYON')
  assert.equal(manifest.id, './')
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

test('넓은 화면은 달력·일정·반복 설정 3열, 좁은 화면은 기존 순서', async () => {
  const board = await readFile(new URL('../src/components/ScheduleBoard.vue', import.meta.url), 'utf8')
  const positions = ['class="next-schedule"', 'class="schedule-columns"', 'class="calendar-column"', 'class="schedule-column"', 'ref="formSection"', '<HolidayCountdown ', 'class="repeat-column"', 'class="schedule-form repeat-rules"'].map(text => board.indexOf(text))
  assert.ok(positions.every((value,index) => value >= 0 && (index === 0 || value > positions[index-1])))
  assert.match(board, /\.repeat-empty \{ display:none; \}/)
  assert.match(board, /@media \(min-width: 1100px\) \{[\s\S]*?\.schedule-columns \{ display:grid; grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/)
  assert.match(board, /\.repeat-empty \{ display:block; \}/)
})

test('업데이트 중 현재 화면을 유지한다', () => {
  assert.ok(app.includes("sessionStorage.setItem('myon-update-page', page.value)"))
  assert.ok(app.includes("sessionStorage.getItem('myon-active-page')"))
  assert.equal((app.match(/class="myon-revision-notice"/g)||[]).length, 3)
})


test('개발 로드맵은 게임 진입 없이 독립적으로 표시한다', () => {
  const roadmap = app.slice(app.indexOf(`v-else-if="page === 'roadmap'`), app.indexOf(`v-else-if="page === 'game'`))
  assert.ok(app.includes(`@click="page = 'roadmap'"`))
  assert.ok(app.includes('<strong>개발 로드맵</strong>'))
  assert.ok(roadmap.includes('class="test-roadmap"'))
  assert.ok(roadmap.includes('v-for="item in developmentRoadmap"'))
  assert.doesNotMatch(roadmap, /게임 시작|캐릭터 생성|<form|TestFreightGame/)
  assert.doesNotMatch(app, /testGameStarted|테스트 서버 접속|TestFreightGame/)
})

test('정식 게임은 로그인 없이 진입하며 기존 게임 시작 제한을 유지한다', () => {
  assert.ok(app.includes(`:disabled="!appOpened || liveUpdating" @click="page = 'game'"`))
  assert.ok(!app.includes("if (page.value === 'game' && !user.value) page.value = 'home'"))
  const game = app.slice(app.indexOf(`v-else-if="page === 'game'`), app.indexOf(`v-else-if="page === 'schedule'`))
  assert.ok(game.includes(`v-else-if="page === 'game'"`))
  assert.doesNotMatch(game, /authReady|로그인 확인 중/)
  assert.ok(game.includes('v-model="gameName"'))
  assert.ok(game.includes('gameGender === gender'))
  assert.ok(game.includes('type="button" disabled>게임 시작</button>'))
  assert.ok(game.includes('@submit.prevent'))
  assert.doesNotMatch(game, /createTestCharacter|testCharacters|api\(|생년월일/)
})

test('일정 동기화에서만 로그인하고 송신·수신을 구분한다', async () => {
  const home = app.slice(app.indexOf(`v-if="page === 'home'"`), app.indexOf(`v-else-if="page === 'roadmap'"`))
  assert.doesNotMatch(home, /Google 로그인|googleButton|startGoogleLogin/)
  assert.ok(app.includes(':login="startGoogleLogin"'))
  const board = await readFile(new URL('../src/components/ScheduleBoard.vue', import.meta.url), 'utf8')
  assert.ok(board.includes("if(!props.account){props.login();return}"))
  assert.ok(board.includes("watch(() => props.account"))
  assert.ok(board.includes('동기화 보내기'))
  assert.ok(board.includes('동기화 자료 받기'))
  assert.equal((board.match(/@click="syncClick"/g)||[]).length, 2)
  assert.ok(board.includes("window.confirm('이 기기의 기존 일정을 모두 덮어쓸까요?')"))
})

test('시작 화면 상단에 클라우드 표준시간만 표시한다', () => {
  const home = app.slice(app.indexOf(`v-if="page === 'home'"`), app.indexOf(`v-else-if="page === 'roadmap'"`))
  assert.ok(home.includes('<time v-if="serverClockReady" class="standard-clock"'))
  assert.ok(home.includes('aria-label="서버 표준시간"'))
  assert.ok(home.includes('{{ clockLabel.time }}'))
  assert.ok(home.includes('{{ clockLabel.date }}'))
  assert.ok(home.includes('--:--'))
  assert.ok(app.includes("API + '/api/time'"))
  assert.doesNotMatch(home, /Google 로그인/)
})

test('로그인 준비 전에도 일정 동기화 버튼을 누를 수 있다', async () => {
  const board = await readFile(new URL('../src/components/ScheduleBoard.vue', import.meta.url), 'utf8')
  const disabled = board.split('\n').find(line => line.startsWith('const syncDisabled ='))
  assert.ok(disabled)
  assert.doesNotMatch(disabled, /loginReady|loginError|!props\.account/)
  assert.ok(board.includes("if(!props.account){props.login();return}"))
  assert.ok(app.includes('Google 로그인 준비 중입니다.'))
})

test('빈 계정 문자열은 disabled 속성으로 렌더링되지 않는다', async () => {
  const board = await readFile(new URL('../src/components/ScheduleBoard.vue', import.meta.url), 'utf8')
  const disabledLine = board.split('\n').find(line => line.startsWith('const syncDisabled ='))
  const expression = disabledLine.slice(disabledLine.indexOf('computed(() => ') + 'computed(() => '.length, -1)
  const evaluate = new Function('ready','busy','formOpen','props','syncChecking','syncState','return '+expression)
  const check = (account, state) => evaluate({value:true},{value:false},{value:false},{account,loginBusy:false},{value:false},{value:state})
  assert.strictEqual(check('', 'unknown'), false)
  assert.strictEqual(check('user@example.com', 'idle'), false)
  assert.strictEqual(check('user@example.com', 'sent'), true)
})

test('게임 및 개발 로드맵도 같은 클라우드 표준시간을 표시한다', () => {
  const roadmap = app.slice(app.indexOf(`v-else-if="page === 'roadmap'"`), app.indexOf(`v-else-if="page === 'game'"`))
  const game = app.slice(app.indexOf(`v-else-if="page === 'game'"`), app.indexOf(`v-else-if="page === 'schedule'"`))
  for (const page of [roadmap,game]) {
    assert.ok(page.includes('<time v-if="serverClockReady" class="standard-clock"'))
    assert.ok(page.includes('{{ clockLabel.time }}'))
    assert.ok(page.includes('{{ clockLabel.date }}'))
  }
})
