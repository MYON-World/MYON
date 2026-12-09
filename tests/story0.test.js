import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const app = await readFile(new URL('../src/App.vue', import.meta.url), 'utf8')
const story = await readFile(new URL('../src/components/StoryZero.vue', import.meta.url), 'utf8')
const styles = await readFile(new URL('../src/style.css', import.meta.url), 'utf8')

test('시작 화면 프롤로그와 기존 탑메뉴는 보존한다', () => {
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

test('게임 진입 후에는 리온의 첫 대사만 시작하고 기존 지역과 폼은 제거된다', () => {
  assert.match(app, /<StoryZero\s*\/>/)
  assert.doesNotMatch(app, /FeatureLab|교통 0|개발 구역|region-grid|navigation/)
  assert.match(story, /뭔가 이상해요/)
  assert.match(story, /멈춘 것 같기도 하고/)
  assert.match(story, /체크해 봅시다/)
  assert.match(story, /뭐가 문제인지 분석해봐/)
  assert.match(story, /v-if="!started"/)
})

test('유저 버튼 클릭으로 분석이 시작되고 4단계 연출 후 종료한다', () => {
  assert.match(story, /@click="startAnalysis"/)
  assert.match(story, /const steps = Object\.freeze\(\[/)
  assert.equal((story.match(/\{ name: '[^']+', detail:/g) ?? []).length, 4)
  assert.match(story, /setInterval\(/)
  assert.match(story, /clearInterval\(/)
  assert.match(story, /onUnmounted\(stopTimer\)/)
  assert.match(story, /elapsed\.value >= totalDuration/)
  assert.match(story, /role="progressbar"/)
  assert.match(story, /analysis-scene/)
  assert.match(story, /prefers-reduced-motion/)
  assert.doesNotMatch(story, /localStorage/)
})

test('첫 분석 결과를 알 수 없음으로 표시하고 유저 선택에 따라 대화가 진행된다', () => {
  assert.match(story, /firstResultReady = ref\(false\)/)
  assert.match(story, /if \(!retrying\.value\) firstResultReady\.value = true/)
  assert.match(story, /분석 결과/)
  assert.match(story, /알 수 없음/)
  assert.match(story, /\?\?\?\? 너가 모르면 어쩌라고\?\?\?\?/)
  assert.match(story, /\.\.\.\.\.\.\.\.죄송합니다/)
  assert.match(story, /해볼수 있는게 없어\?/)
  assert.match(story, /다시 찾아볼께요/)
  assert.match(story, /@click="respondToUnknown"/)
  assert.match(story, /@click="retryAnalysis"/)
  assert.match(story, /v-if="responseStep === 0"/)
  assert.match(story, /v-if="responseStep === 1"/)
})

test('재분석은 최초 스캔을 재실행하고 도시 분야 결과를 표시한다', () => {
  assert.match(story, /function retryAnalysis\(\)/)
  assert.match(story, /retrying\.value = true/)
  assert.match(story, /runScan\(\)/)
  assert.match(story, /elapsed\.value = 0/)
  assert.match(story, /:key="retrying \? 'retry' : 'first'"/)
  assert.match(story, /story-zero\.is-retrying \.analysis-panel/)
  assert.doesNotMatch(story, /분석 결과는 아직 공개되지 않았습니다/)
})

test('대화 및 분석 진행에 맞춰 현재 시점으로 스크롤한다', () => {
  assert.match(story, /watch\(\[started, firstResultReady, responseStep, retrying, finished\]/)
  assert.match(story, /nextTick\(\)/)
  assert.match(story, /scrollIntoView\(/)
  assert.match(story, /ref="firstChoiceEl"/)
  assert.match(story, /ref="secondChoiceEl"/)
  assert.match(story, /ref="analysisPanelEl"/)
  assert.match(story, /ref="cityResultEl"/)
  assert.match(story, /prefers-reduced-motion: reduce/)
})

test('두 번째 분석 완료 시 도시 분야가 나열되고 첫 분석의 알 수 없음은 유지된다', () => {
  const sectorList = story.match(/const citySectors = Object\.freeze\(\[([\s\S]*?)\]\)/)?.[1]
  assert.ok(sectorList)
  for (const name of ['주거', '상업', '산업', '교통', '에너지', '환경', '교육', '의료', '행정']) {
    assert.match(sectorList, new RegExp(name))
  }
  assert.match(story, /v-if="retrying && finished"/)
  assert.match(story, /v-for="\(sector, index\) in citySectors"/)
  assert.match(story, /알 수 없음/)
  assert.match(story, /city-sector-grid/)
})
