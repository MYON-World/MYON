<script setup>
import { computed, onUnmounted, ref } from 'vue'

const STEP_MS = 2300
const TICK_MS = 100
const steps = Object.freeze([
  { name: '연결 상태 확인', detail: '마이온의 신호를 확인하고 있어요.' },
  { name: '정지 상태 탐색', detail: '멈춰 있는 영역을 살펴보고 있어요.' },
  { name: '동작 상태 탐색', detail: '반응이 있는 영역을 살펴보고 있어요.' },
  { name: '상태 비교', detail: '서로 다른 신호를 비교하고 있어요.' }
])
// 두 번째 분석 결과. 이후 기능 해금과는 연결하지 않는다.
const citySectors = Object.freeze([
  '도시계획', '주거', '상업', '산업',
  '교통', '물류', '에너지', '수도',
  '통신', '교육', '의료', '행정',
  '환경', '안전', '문화', '복지'
])
// 각 분야에서 발견한 문제의 임시 초안. 선택 시 해당 분야의 문제만 표시한다.
const cityProblems = Object.freeze({
  '도시계획': '구역별 개발 기준이 불명확해 도시 확장이 멈춰 있습니다.',
  '주거': '거주 가능한 주택이 부족하고 일부 지역은 비어 있습니다.',
  '상업': '상점과 시장의 거래가 정상적으로 이루어지지 않습니다.',
  '산업': '생산시설 일부가 정지되어 물자 공급이 불안정합니다.',
  '교통': '이동 경로가 끊어져 지역 간 접근이 어렵습니다.',
  '물류': '물자 배송이 지연되어 필요한 곳에 도착하지 못합니다.',
  '에너지': '전력 공급이 불안정해 시설 가동이 중단되고 있습니다.',
  '수도': '급수 시설 일부가 멈춰 물 공급이 원활하지 않습니다.',
  '통신': '지역 간 통신이 끊기거나 신호가 불규칙하게 전달됩니다.',
  '교육': '교육시설의 운영이 중단되고 학습 자료가 부족합니다.',
  '의료': '의료시설의 기능이 저하되어 진료가 지연되고 있습니다.',
  '행정': '도시 운영 기록이 누락되어 처리되지 않은 업무가 쌓여 있습니다.',
  '환경': '폐기물 처리와 오염 감시가 정상적으로 작동하지 않습니다.',
  '안전': '일부 지역의 위험 감지와 대응 체계가 멈춰 있습니다.',
  '문화': '문화시설이 폐쇄되어 주민 활동이 줄어들고 있습니다.',
  '복지': '지원이 필요한 주민을 확인하는 체계가 작동하지 않습니다.'
})
const selectedSector = ref(null)
const cityPage = ref('categories')

function openSector(sector) {
  if (scene.value !== 'city' || !citySectors.includes(sector)) return
  selectedSector.value = sector
  cityPage.value = 'issues'
}
function openIssue() {
  if (scene.value !== 'city' || !selectedSector.value || cityPage.value !== 'issues') return
  cityPage.value = 'detail'
}
function backToSectors() {
  cityPage.value = 'categories'
  selectedSector.value = null
}
function backToIssues() {
  if (selectedSector.value) cityPage.value = 'issues'
}
const scene = ref('intro')
const elapsed = ref(0)
const totalDuration = STEP_MS * steps.length
const progress = computed(() => Math.min(100, Math.floor(elapsed.value / totalDuration * 100)))
const activeIndex = computed(() => Math.min(steps.length - 1, Math.floor(elapsed.value / STEP_MS)))
const statusText = computed(() => steps[activeIndex.value].detail)
let timer = null

function stopTimer() {
  if (timer !== null) {
    clearInterval(timer)
    timer = null
  }
}
function runScan(nextScene) {
  stopTimer()
  elapsed.value = 0
  timer = setInterval(() => {
    elapsed.value = Math.min(totalDuration, elapsed.value + TICK_MS)
    if (elapsed.value >= totalDuration) {
      stopTimer()
      scene.value = nextScene
    }
  }, TICK_MS)
}
function startAnalysis() {
  if (scene.value !== 'intro') return
  scene.value = 'scan-first'
  runScan('unknown')
}
function respondToUnknown() {
  if (scene.value !== 'unknown') return
  scene.value = 'apology'
}
function retryAnalysis() {
  if (scene.value !== 'apology') return
  scene.value = 'scan-retry'
  runScan('city')
}
onUnmounted(stopTimer)
</script>

<template>
  <section class="story-zero" :class="{ 'is-city': scene === 'city' }" aria-label="스토리 0">
    <div class="story-panel" :class="{ 'is-city': scene === 'city' }">
      <div class="scene-viewport">
        <Transition name="scene" mode="out-in">
          <div :key="scene" class="scene-content">
            <template v-if="scene === 'intro'">
              <div class="intro-dialogue">
                <span class="rion-symbol" aria-hidden="true">R</span>
                <div class="dialogue-text">
                  <span class="speaker-label">리온</span>
                  <p>뭔가 이상해요. 멈춘 것 같기도 하고, 동작하는 것 같기도 하고… 체크해 봅시다.</p>
                </div>
              </div>
              <div class="action-row">
                <button type="button" class="story-button" @click="startAnalysis">뭐가 문제인지 분석해봐</button>
              </div>
            </template>

            <template v-else-if="scene === 'scan-first' || scene === 'scan-retry'">
              <div v-if="scene === 'scan-retry'" class="retry-dialogue">
                <div class="chat-bubble chat-rion"><span>리온</span><p>다시 찾아볼께요</p></div>
              </div>
              <div class="scan-info">
                <span class="scan-percent">{{ progress }}%</span>
              </div>
              <div class="analysis-scene" aria-hidden="true">
                <div class="scan-ring scan-ring-outer"></div>
                <div class="scan-ring scan-ring-inner"></div>
                <div class="scan-axis scan-axis-x"></div>
                <div class="scan-axis scan-axis-y"></div>
                <div class="scan-core">R</div>
                <div class="scan-sweep"></div>
              </div>
              <p class="analysis-status" role="status" aria-live="polite">{{ statusText }}</p>
              <div class="analysis-track" role="progressbar" :aria-valuenow="progress" aria-valuemin="0" aria-valuemax="100" aria-label="분석 진행률">
                <div class="analysis-fill" :style="{ width: progress + '%' }"></div>
              </div>
              <ol class="analysis-steps">
                <li v-for="(step, index) in steps" :key="step.name" :class="{ 'step-active': index === activeIndex, 'step-done': index < activeIndex }">
                  <span>{{ index < activeIndex ? '✓' : index === activeIndex ? '◌' : '·' }}</span>
                  {{ step.name }}
                </li>
              </ol>
            </template>

            <template v-else-if="scene === 'unknown'">
              <div class="result-card">
                <span class="result-caption">분석 결과</span>
                <strong>알 수 없음</strong>
              </div>
              <div class="action-row">
                <button type="button" class="story-button user-button" @click="respondToUnknown">???? 너가 모르면 어쩌라고????</button>
              </div>
            </template>

            <template v-else-if="scene === 'apology'">
              <div class="dialogue-stack">
                <div class="chat-bubble chat-rion"><span>리온</span><p>........죄송합니다</p></div>
              </div>
              <div class="action-row">
                <button type="button" class="story-button user-button" @click="retryAnalysis">해볼수 있는게 없어?</button>
              </div>
            </template>

            <template v-else-if="scene === 'city'">
              <nav class="city-menu" aria-label="도시 분야 메뉴">
                <template v-if="cityPage === 'categories'">
                  <h2 class="city-heading">도시 분야</h2>
                  <div class="city-sector-grid">
                    <button v-for="(sector, index) in citySectors" :key="sector" type="button"
                            class="city-menu-button" :style="{ '--reveal-index': index }"
                            @click="openSector(sector)">
                      <span>{{ sector }}</span>
                      <span class="menu-arrow" aria-hidden="true">›</span>
                    </button>
                  </div>
                </template>
                <template v-else-if="cityPage === 'issues'">
                  <button type="button" class="city-back-button" @click="backToSectors">‹ 도시 분야</button>
                  <h2 class="city-heading">{{ selectedSector }}</h2>
                  <button type="button" class="city-menu-button city-submenu-button" @click="openIssue">
                    <span>발견된 문제</span>
                    <span class="menu-arrow" aria-hidden="true">›</span>
                  </button>
                </template>
                <template v-else-if="cityPage === 'detail'">
                  <button type="button" class="city-back-button" @click="backToIssues">‹ {{ selectedSector }}</button>
                  <h2 class="city-heading">발견된 문제</h2>
                  <p class="city-problem">{{ cityProblems[selectedSector] }}</p>
                </template>
              </nav>
            </template>
          </div>
        </Transition>
      </div>
    </div>
  </section>
</template>

<style scoped>
.story-zero {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: clamp(10px, 2.2svh, 24px) 0;
  overflow: hidden;
}
.story-panel {
  display: flex;
  flex-direction: column;
  width: min(100%, 820px);
  max-height: 100%;
  min-height: 0;
  overflow: hidden;
  border: 1px solid rgba(112, 210, 213, .33);
  border-radius: 17px;
  background: linear-gradient(125deg, rgba(18, 53, 69, .96), rgba(8, 25, 43, .96));
  box-shadow: 0 18px 50px rgba(0, 6, 19, .27), inset 3px 0 rgba(122, 235, 216, .85);
}
.story-panel.is-city {
  width: 100%;
  border: 0;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
}
.scene-viewport {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: none;
  -ms-overflow-style: none;
}
.scene-viewport::-webkit-scrollbar { display: none; width: 0; }
.scene-content { padding: clamp(18px, 4svh, 33px) 27px 29px; }
.story-panel.is-city .scene-content { padding: 12px 0 24px; }
.scene-enter-active, .scene-leave-active { transition: opacity .25s ease, transform .25s ease; }
.scene-enter-from { opacity: 0; transform: translateX(13px); }
.scene-leave-to { opacity: 0; transform: translateX(-13px); }
.intro-dialogue { display: flex; align-items: flex-start; gap: 18px; }
.rion-symbol {
  flex: 0 0 49px;
  display: grid;
  place-items: center;
  width: 49px;
  height: 49px;
  border: 1px solid rgba(126, 233, 223, .46);
  border-radius: 12px;
  background: rgba(51, 161, 166, .12);
  color: #a2f7ee;
  font-size: 22px;
  font-weight: 800;
}
.dialogue-text { flex: 1; min-width: 0; }
.speaker-label { color: #a0f3e8; font-size: 13px; font-weight: 750; }
.dialogue-text p { margin: 10px 0 0; color: #e9f6fc; font-size: 15px; line-height: 1.85; word-break: keep-all; }
.action-row { display: flex; justify-content: flex-end; margin-top: 24px; }
.story-button {
  min-height: 46px;
  max-width: 100%;
  padding: 11px 20px;
  border: 1px solid rgba(147, 249, 233, .75);
  border-radius: 10px;
  background: linear-gradient(125deg, #87ece3, #5fcbd3);
  color: #092936;
  font-size: 13px;
  font-weight: 750;
  line-height: 1.5;
  text-align: left;
  word-break: keep-all;
  cursor: pointer;
  box-shadow: 0 8px 25px rgba(25, 163, 175, .15);
  transition: transform .18s ease, filter .18s ease;
}
.story-button:hover { transform: translateY(-2px); filter: brightness(1.08); }
.story-button:active { transform: translateY(0); }
.scan-info { display: flex; align-items: center; justify-content: space-between; gap: 15px; }
.scan-percent { color: #b6fff1; font-size: 20px; font-weight: 780; font-variant-numeric: tabular-nums; }
.analysis-scene {
  position: relative;
  display: grid;
  place-items: center;
  height: clamp(118px, 24svh, 200px);
  isolation: isolate;
}
.scan-ring { position: absolute; border: 1px solid rgba(115, 218, 226, .3); border-radius: 50%; }
.scan-ring-outer { width: clamp(105px, 21svh, 162px); aspect-ratio: 1; border-style: dashed; animation: orbit 16s linear infinite; }
.scan-ring-inner { width: clamp(75px, 15svh, 116px); aspect-ratio: 1; border-color: rgba(105, 245, 222, .42); border-left-color: transparent; border-bottom-color: transparent; animation: orbit 4s linear infinite reverse; }
.scan-axis { position: absolute; background: linear-gradient(90deg, transparent, rgba(116, 222, 230, .16), transparent); }
.scan-axis-x { height: 1px; width: min(240px, 85%); }
.scan-axis-y { width: 1px; height: 90%; background: linear-gradient(transparent, rgba(116, 222, 230, .16), transparent); }
.scan-core {
  position: relative;
  z-index: 2;
  display: grid;
  place-items: center;
  width: 66px;
  height: 66px;
  border: 1px solid rgba(128, 246, 224, .66);
  border-radius: 50%;
  background: radial-gradient(circle at 38% 35%, rgba(87, 226, 213, .25), rgba(9, 53, 71, .86));
  box-shadow: 0 0 35px rgba(82, 219, 209, .18);
  animation: breathe 1.7s ease-in-out infinite;
  color: #b6fff2;
  font-size: 24px;
  font-weight: 800;
}
.scan-sweep {
  position: absolute;
  z-index: 1;
  top: 8px;
  left: calc(50% - 100px);
  width: 200px;
  height: 2px;
  background: linear-gradient(90deg, transparent, #8af9e8, transparent);
  filter: drop-shadow(0 0 9px rgba(116, 255, 232, .8));
  animation: sweep 2.6s ease-in-out infinite alternate;
}
.analysis-status { margin: 1px 0 14px; min-height: 22px; color: #d8f5f1; text-align: center; font-size: 13px; font-weight: 620; }
.analysis-track { height: 7px; overflow: hidden; border-radius: 20px; background: rgba(104, 165, 187, .22); }
.analysis-fill { height: 100%; border-radius: inherit; background: linear-gradient(90deg, #48b4bf, #9af7e6); transition: width .1s linear; }
.analysis-steps { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 9px; padding: 0; margin: 18px 0 0; list-style: none; }
.analysis-steps li { display: flex; align-items: flex-start; gap: 6px; min-width: 0; color: #6f8fa0; font-size: 11px; line-height: 1.5; }
.analysis-steps .step-active { color: #dcfefa; }
.analysis-steps .step-done { color: #85dacf; }
.analysis-steps li span { flex: 0 0 15px; font-weight: 800; }
.retry-dialogue { display: grid; gap: 8px; margin-bottom: 16px; }
.chat-bubble { width: fit-content; max-width: min(95%, 550px); padding: 12px 16px; border-radius: 12px; }
.chat-bubble span { display: block; margin-bottom: 5px; font-size: 11px; font-weight: 800; }
.chat-bubble p { margin: 0; color: #e6f5fa; font-size: 13px; line-height: 1.75; overflow-wrap: anywhere; word-break: keep-all; }
.chat-user { justify-self: end; border: 1px solid rgba(124, 226, 212, .31); border-bottom-right-radius: 3px; background: rgba(26, 96, 104, .55); }
.chat-user span { color: #b2f9ed; }
.chat-rion { justify-self: start; border: 1px solid rgba(107, 157, 186, .32); border-bottom-left-radius: 3px; background: rgba(13, 38, 57, .94); }
.chat-rion span { color: #8bbfd1; }
.result-card {
  display: grid;
  place-items: center;
  gap: 13px;
  min-height: clamp(135px, 23svh, 205px);
  padding: 22px;
  border: 1px solid rgba(135, 196, 208, .27);
  border-radius: 12px;
  background: rgba(9, 27, 43, .76);
}
.result-caption { color: #abc9d3; font-size: 13px; font-weight: 680; }
.result-card strong { color: #f3d5b1; font-size: clamp(22px, 4svh, 32px); font-weight: 780; }
.dialogue-stack { display: grid; gap: 12px; }
.city-menu { width: 100%; min-height: 0; }
.city-heading {
  margin: 0 0 18px;
  color: #e1f8f5;
  font-size: clamp(17px, 2.4vw, 21px);
  font-weight: 750;
}
.city-sector-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 11px;
  width: 100%;
}
.city-menu-button {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  min-width: 0;
  min-height: 58px;
  padding: 16px;
  border: 1px solid rgba(103, 206, 196, .28);
  border-radius: 10px;
  background: linear-gradient(125deg, rgba(25, 65, 78, .78), rgba(12, 37, 55, .78));
  color: #e0f7f4;
  font: inherit;
  font-size: 14px;
  font-weight: 730;
  text-align: left;
  word-break: keep-all;
  cursor: pointer;
  transition: background .18s ease, border-color .18s ease, transform .18s ease;
  animation: sector-reveal .3s both;
  animation-delay: calc(var(--reveal-index, 0) * 30ms);
}
.city-menu-button:hover,
.city-menu-button:focus-visible {
  background: rgba(49, 110, 118, .65);
  border-color: rgba(137, 238, 223, .7);
}
.city-menu-button:active { transform: scale(.99); }
.menu-arrow { flex: none; color: #92e2d8; font-size: 23px; font-weight: 400; line-height: 1; }
.city-back-button {
  padding: 8px 0;
  margin: 0 0 17px;
  border: 0;
  background: transparent;
  color: #9fe8e1;
  font: inherit;
  font-size: 13px;
  font-weight: 650;
  cursor: pointer;
}
.city-back-button:hover { color: #e3fffa; }
.city-submenu-button { max-width: 100%; }
.city-problem {
  margin: 0;
  padding: 18px 21px;
  border-left: 2px solid rgba(128, 232, 218, .65);
  background: rgba(21, 54, 69, .4);
  color: #d5e9ee;
  font-size: 14px;
  line-height: 1.9;
  word-break: keep-all;
}
@keyframes sector-reveal { from { opacity: 0; transform: translateY(7px); } to { opacity: 1; transform: translateY(0); } }
@keyframes orbit { to { transform: rotate(360deg); } }
@keyframes breathe { 0%, 100% { box-shadow: 0 0 18px rgba(82, 219, 209, .1); } 50% { box-shadow: 0 0 40px rgba(82, 219, 209, .3); } }
@keyframes sweep { from { transform: translateY(0); } to { transform: translateY(clamp(100px, 20svh, 178px)); } }
@media (max-width: 680px) {
  .city-sector-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; }
  .analysis-steps { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 580px) {
  .story-zero { padding: 10px 0; }
  .scene-content { padding: 20px 16px 23px; }
  .intro-dialogue { gap: 12px; }
  .rion-symbol { flex-basis: 38px; width: 38px; height: 38px; font-size: 17px; }
  .dialogue-text p { font-size: 13px; }
  .story-button { width: 100%; }
  .analysis-scene { height: clamp(105px, 22svh, 158px); }
  .city-menu-button { min-height: 52px; padding: 13px 12px; font-size: 13px; }
  .story-panel.is-city .scene-content { padding: 10px 0 20px; }
}
@media (max-height: 500px) {
  .story-zero { padding: 6px 0; }
  .scene-content { padding-top: 12px; padding-bottom: 13px; }
  .analysis-scene { height: 110px; }
}
@media (prefers-reduced-motion: reduce) {
  .scene-enter-active, .scene-leave-active { transition: none; }
  .scan-ring, .scan-core, .scan-sweep, .city-menu-button { animation: none; }
  .analysis-fill, .story-button { transition: none; }
}
</style>
