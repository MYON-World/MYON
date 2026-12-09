import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const app = await readFile(new URL('../src/App.vue', import.meta.url), 'utf8')
const story = await readFile(new URL('../src/components/StoryZero.vue', import.meta.url), 'utf8')
const styles = await readFile(new URL('../src/style.css', import.meta.url), 'utf8')

test('시작 화면과 탑메뉴는 변경하지 않는다', () => {
  const entry = app.match(/<main v-if="!gameStarted"[\s\S]*?<\/main>/)?.[0]
  const header = app.match(/<header class="game-header">[\s\S]*?<\/header>/)?.[0]
  assert.ok(entry)
  assert.match(entry, /여기 주인은 나야/)
  assert.equal((entry.match(/<button\b/g) ?? []).length, 1)
  assert.match(entry, /gameStarted = true/)
  assert.match(header, /<MyonLogo size="small"\s*\/>/)
  assert.match(header, /마이온/)
  assert.match(header, /<StandardClock\s*\/>/)
  assert.match(styles, /\.entry-prologue/)
  assert.match(styles, /\.game-standard-clock/)
})

test('게임 화면은 고정된 탑메뉴 아래에서 한 장면씩 전환한다', () => {
  assert.match(app, /<StoryZero\s*\/>/)
  assert.doesNotMatch(app, /FeatureLab|교통 0|개발 구역|region-grid|navigation/)
  assert.match(styles, /height: 100dvh/)
  assert.match(styles, /overflow: hidden/)
  assert.match(story, /<Transition name="scene" mode="out-in">/)
  assert.match(story, /:key="scene"/)
  assert.match(story, /scene-viewport/)
  assert.match(story, /overflow-y: auto/)
  assert.match(story, /scrollbar-width: none/)
  assert.doesNotMatch(story, /scrollIntoView|window\.scrollTo/)
})

test('첫 대사와 유저 버튼이 유지된다', () => {
  assert.match(story, /const scene = ref\('intro'\)/)
  assert.match(story, /뭔가 이상해요/)
  assert.match(story, /멈춘 것 같기도 하고/)
  assert.match(story, /체크해 봅시다/)
  assert.match(story, /뭐가 문제인지 분석해봐/)
  assert.match(story, /@click="startAnalysis"/)
  assert.match(story, /scene\.value = 'scan-first'/)
})

test('첫 번째 분석 후 알 수 없음과 유저, 리온 대화가 순서대로 전환된다', () => {
  assert.match(story, /runScan\('unknown'\)/)
  assert.match(story, /scene\.value = 'apology'/)
  assert.match(story, /알 수 없음/)
  assert.match(story, /\?\?\?\? 너가 모르면 어쩌라고\?\?\?\?/)
  assert.match(story, /\.\.\.\.\.\.\.\.죄송합니다/)
  assert.match(story, /해볼수 있는게 없어\?/)
  assert.match(story, /다시 찾아볼께요/)
  assert.match(story, /@click="respondToUnknown"/)
  assert.match(story, /@click="retryAnalysis"/)
})

test('분석 장면에는 기존 4단계 스캔 연출이 작동한다', () => {
  assert.match(story, /const steps = Object\.freeze\(\[/)
  assert.equal((story.match(/\{ name: '[^']+', detail:/g) ?? []).length, 4)
  assert.match(story, /setInterval\(/)
  assert.match(story, /clearInterval\(/)
  assert.match(story, /elapsed\.value >= totalDuration/)
  assert.match(story, /role="progressbar"/)
  assert.match(story, /analysis-scene/)
  assert.match(story, /onUnmounted\(stopTimer\)/)
  assert.match(story, /prefers-reduced-motion/)
})

test('재분석 종료 후 도시 분야 16개를 한 장면에 표시한다', () => {
  const cityList = story.match(/const citySectors = Object\.freeze\(\[([\s\S]*?)\]\)/)?.[1]
  assert.ok(cityList)
  assert.equal((cityList.match(/'[^']+'/g) ?? []).length, 16)
  for (const title of ['주거', '상업', '산업', '교통', '에너지', '환경', '교육', '의료', '행정']) {
    assert.match(cityList, new RegExp(title))
  }
  assert.match(story, /scene\.value = 'scan-retry'/)
  assert.match(story, /runScan\('city'\)/)
  assert.match(story, /scene === 'city'/)
  assert.match(story, /v-for="\(sector, index\) in citySectors"/)
  assert.match(story, /city-sector-grid/)
  assert.doesNotMatch(story, /localStorage/)
})

test('장면 순서 표시와 부가설명 없이 필요한 대화와 결과만 보인다', () => {
  assert.doesNotMatch(story, /scene-count|currentStep|sceneOrder|sceneTitles/)
  assert.doesNotMatch(story, /story-panel-header|ANALYSIS COMPLETE|SECOND SCAN \/ DISCOVERY|ANALYZING · RION/)
  assert.doesNotMatch(story, /도시와 관련된 분야가 감지되었습니다/)
  assert.doesNotMatch(story, /sector-index|String\(index \+ 1\)/)
  assert.match(story, /분석 결과 · 도시 분야/)
  assert.match(story, /알 수 없음/)
})

test('장면이 바뀌면 이전 유저 대사는 반복 표시하지 않는다', () => {
  const apologyScene = story.split('<template v-else-if="scene === \'apology\'">')[1].split('<template v-else-if="scene === \'city\'">')[0]
  const scanningScene = story.split('<template v-else-if="scene === \'scan-first\' || scene === \'scan-retry\'">')[1].split('<template v-else-if="scene === \'unknown\'">')[0]
  assert.match(apologyScene, /죄송합니다/)
  assert.doesNotMatch(apologyScene, /chat-user|너가 모르면 어쩌라고/)
  assert.match(scanningScene, /다시 찾아볼께요/)
  assert.doesNotMatch(scanningScene, /chat-user|해볼수 있는게 없어/)
  assert.match(story, /<Transition name="scene" mode="out-in">/)
})

test('도시 분야는 가로 전체 너비의 단일 목록으로 표시된다', () => {
  assert.match(story, /:class="\{ 'is-city': scene === 'city' \}"/)
  assert.match(story, /\.story-panel\.is-city \{ width: 100%; \}/)
  assert.match(story, /\.city-sector-grid \{[^\n]*grid-template-columns: minmax\(0, 1fr\)/)
  assert.match(story, /width: 100%;/)
})

test('도시 분야 16개는 각각 버튼으로 열고 닫으며 서로 다른 문제를 보여준다', () => {
  const problems = story.match(/const cityProblems = Object\.freeze\(\{([\s\S]*?)\}\)/)?.[1]
  assert.ok(problems)
  const sectors = ['도시계획','주거','상업','산업','교통','물류','에너지','수도','통신','교육','의료','행정','환경','안전','문화','복지']
  for (const sector of sectors) assert.ok(problems.includes("'" + sector + "':"))
  assert.equal((problems.match(/': '/g) ?? []).length, 16)
  assert.match(story, /const selectedSector = ref\(null\)/)
  assert.match(story, /selectedSector\.value === sector \? null : sector/)
  assert.match(story, /@click="toggleSector\(sector\)"/)
  assert.match(story, /:aria-expanded="selectedSector === sector"/)
  assert.match(story, /v-if="selectedSector === sector"/)
  assert.match(story, /cityProblems\[sector\]/)
})

test('도시 분야 외부 영역만 제거하고 한 줄 100% 버튼과 바로 아래 펼침을 유지한다', () => {
  const panelStyle = story.split('.story-panel.is-city {')[1].split('}')[0]
  const gridStyle = story.split('.city-sector-grid {')[1].split('}')[0]
  const itemStyle = story.split('.city-sector-grid li {')[1].split('}')[0]
  assert.ok(panelStyle.includes('width: 100%'))
  assert.ok(panelStyle.includes('border: 0'))
  assert.ok(panelStyle.includes('background: transparent'))
  assert.ok(panelStyle.includes('box-shadow: none'))
  assert.ok(gridStyle.includes('grid-template-columns: minmax(0, 1fr)'))
  assert.ok(itemStyle.includes('width: 100%'))
  assert.ok(story.includes('@click="toggleSector(sector)"'))
  assert.ok(story.includes('v-if="selectedSector === sector"'))
  assert.ok(story.includes('cityProblems[sector]'))
  assert.ok(!story.includes('cityPage'))
  assert.ok(!story.includes('backToSectors'))
})
