import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const app = await readFile(new URL('../src/App.vue', import.meta.url), 'utf8')
const css = await readFile(new URL('../src/style.css', import.meta.url), 'utf8')

test('휴대폰 홈에는 리온 앱 버튼 하나만 표시한다', () => {
  const home = app.match(/<section v-if="!appOpened"[\s\S]*?<\/section>/)?.[0]
  assert.ok(home)
  assert.equal((home.match(/<button\b/g) ?? []).length, 1)
  assert.match(home, /@click="openRion"/)
  assert.match(home, />리온<\//)
  assert.match(app, /class="phone-frame"/)
  assert.match(app, /class="phone-screen"/)
  assert.doesNotMatch(app, /StoryZero|게임 시작하기|PROLOGUE|여기 주인은 나야/)
})
test('앱 실행과 홈 복귀가 연결되어 있다', () => {
  assert.match(app, /const appOpened = ref\(false\)/)
  assert.match(app, /function openRion\(\) \{ appOpened.value = true \}/)
  assert.match(app, /function goHome\(\) \{ appOpened.value = false \}/)
  assert.match(app, /<section v-else class="rion-screen"/)
  assert.match(app, /@click="goHome"/)
})
test('표준시계와 화면 비율 및 접근성을 유지한다', () => {
  assert.match(app, /timeZone: 'Asia\/Seoul'/)
  assert.match(app, /onUnmounted\(\(\) => clearInterval\(timer\)\)/)
  assert.match(css, /aspect-ratio: 9 \/ 19\.5/)
  assert.match(css, /prefers-reduced-motion/)
  assert.match(css, /button:focus-visible/)
})
