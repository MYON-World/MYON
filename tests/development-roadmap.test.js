import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { developmentRoadmap } from '../src/development-roadmap.js'

test('테스트 서버 시작 버튼 아래 열 가지 개발 로드맵을 표시한다', async () => {
  assert.equal(developmentRoadmap.length, 10)
  assert.equal(new Set(developmentRoadmap.map(item => item.id)).size, 10)
  assert.ok(developmentRoadmap.every(item => item.title && item.detail && ['다음 개발', '개발 중', '테스트 중', '개발 예정'].includes(item.status)))
  assert.ok(developmentRoadmap[0].status !== '개발 예정')
  assert.equal(developmentRoadmap.filter(item => item.status === '다음 개발').length, 1)
  const app = await readFile(new URL('../src/App.vue', import.meta.url), 'utf8')
  const start = app.indexOf('v-else-if="page === \'test-game\'"')
  const end = app.indexOf('v-else-if="page === \'game\'')
  const testPage = app.slice(start,end)
  assert.ok(testPage.indexOf('>게임 시작</button>') >= 0)
  assert.ok(testPage.indexOf('>게임 시작</button>') < testPage.indexOf('class="test-roadmap"'))
  assert.doesNotMatch(testPage, /캐릭터 생성|<form/)
  assert.ok(testPage.includes('v-for="item in developmentRoadmap"'))
  assert.ok(!app.slice(end).includes('aria-labelledby="test-roadmap-title"'))
})
