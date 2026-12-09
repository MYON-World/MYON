<script setup>
import { computed, nextTick, onUnmounted, ref, watch } from 'vue'

const STEP_MS = 2300
const TICK_MS = 100
const steps = Object.freeze([
  { name: '연결 상태 확인', detail: '마이온의 신호를 확인하고 있어요.' },
  { name: '정지 상태 탐색', detail: '멈춰 있는 영역을 살펴보고 있어요.' },
  { name: '동작 상태 탐색', detail: '반응이 있는 영역을 살펴보고 있어요.' },
  { name: '상태 비교', detail: '서로 다른 신호를 비교하고 있어요.' }
])
// 재분석에서 감지되는 도시 분야. 탐색 결과만 표시하며 해금/선택은 아직 구현하지 않는다.
const citySectors = Object.freeze([
  '도시계획', '주거', '상업', '산업',
  '교통', '물류', '에너지', '수도',
  '통신', '교육', '의료', '행정',
  '환경', '안전', '문화', '복지'
])
const totalDuration = steps.length * STEP_MS
const started = ref(false)
const elapsed = ref(0)
const finished = computed(() => started.value && elapsed.value >= totalDuration)
const retrying = ref(false)
const firstResultReady = ref(false)
const responseStep = ref(0)
const analysisPanelEl = ref(null)
const firstChoiceEl = ref(null)
const secondChoiceEl = ref(null)
const cityResultEl = ref(null)
const progress = computed(() => Math.min(100, Math.floor((elapsed.value / totalDuration) * 100)))
const activeIndex = computed(() => Math.min(steps.length - 1, Math.floor(elapsed.value / STEP_MS)))
const statusText = computed(() => finished.value
  ? (retrying.value ? '재분석을 마쳤어요.' : '1차 분석을 마쳤어요.')
  : steps[activeIndex.value].detail)
let timer = null

function runScan() {
  stopTimer()
  elapsed.value = 0
  timer = setInterval(() => {
    elapsed.value = Math.min(totalDuration, elapsed.value + TICK_MS)
    if (elapsed.value >= totalDuration) {
      stopTimer()
      if (!retrying.value) firstResultReady.value = true
    }
  }, TICK_MS)
}
function startAnalysis() {
  if (started.value) return
  started.value = true
  runScan()
}
function respondToUnknown() {
  if (!firstResultReady.value || responseStep.value !== 0) return
  responseStep.value = 1
}
function retryAnalysis() {
  if (!firstResultReady.value || responseStep.value !== 1) return
  responseStep.value = 2
  retrying.value = true
  runScan()
}
function stopTimer() {
  if (timer !== null) {
    clearInterval(timer)
    timer = null
  }
}
// 버튼을 누르거나 분석이 끝나면 새로 등장한 내용까지 자연스럽게 스크롤한다.
watch([started, firstResultReady, responseStep, retrying, finished], async () => {
  await nextTick()
  const target = retrying.value && finished.value
    ? cityResultEl.value
    : retrying.value
      ? analysisPanelEl.value
      : responseStep.value === 1
        ? secondChoiceEl.value
        : firstResultReady.value
          ? firstChoiceEl.value
          : started.value
            ? analysisPanelEl.value
            : null
  if (!target) return
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  target.scrollIntoView({
    behavior: reducedMotion ? 'instant' : 'smooth',
    block: retrying.value && finished.value ? 'start' : 'end'
  })
}, { flush: 'post' })
onUnmounted(stopTimer)
</script>

<template>
  <section class="story-zero" :class="{ 'is-retrying': retrying }" aria-label="스토리 0">
    <div class="story-message">
      <div class="speaker-mark" aria-hidden="true">R</div>
      <div class="story-copy">
        <div class="speaker-line">
          <span class="story-index">STORY 0</span>
          <strong>리온</strong>
        </div>
        <p>뭔가 이상해요. 멈춘 것 같기도 하고, 동작하는 것 같기도 하고… 체크해 봅시다.</p>
        <button v-if="!started" type="button" class="analysis-button" @click="startAnalysis">
          <span aria-hidden="true">◇</span>
          뭐가 문제인지 분석해봐
        </button>
      </div>
    </div>

    <div v-if="started" ref="analysisPanelEl" :key="retrying ? 'retry' : 'first'" class="analysis-panel" :class="{ 'is-finished': finished }" aria-label="리온의 분석 진행 상황">
      <div class="analysis-top">
        <span class="analysis-caption">{{ finished ? 'ANALYSIS COMPLETE' : 'ANALYZING · RION' }}</span>
        <span class="analysis-percent">{{ progress }}%</span>
      </div>
      <div class="analysis-scene" :class="{ 'scan-finished': finished }" aria-hidden="true">
        <div class="scan-ring scan-ring-outer"></div>
        <div class="scan-ring scan-ring-inner"></div>
        <div class="scan-axis scan-axis-x"></div>
        <div class="scan-axis scan-axis-y"></div>
        <div class="scan-core">
          <span>{{ finished ? '✓' : 'R' }}</span>
        </div>
        <div class="scan-sweep"></div>
      </div>
      <div class="analysis-status" role="status" aria-live="polite">{{ statusText }}</div>
      <div class="analysis-track" role="progressbar" :aria-valuenow="progress" aria-valuemin="0" aria-valuemax="100" aria-label="분석 진행률">
        <div class="analysis-fill" :style="{ width: progress + '%' }"></div>
      </div>
      <ol class="analysis-steps">
        <li v-for="(step, index) in steps" :key="step.name"
            :class="{ 'step-done': finished || index < activeIndex, 'step-active': !finished && index === activeIndex }">
          <span class="step-indicator">{{ finished || index < activeIndex ? '✓' : index === activeIndex ? '◌' : '·' }}</span>
          {{ step.name }}
        </li>
      </ol>
    </div>

    <div v-if="firstResultReady" class="story-followup" aria-label="스토리 0 대화">
      <div class="analysis-result" role="status">
        <span>분석 결과</span>
        <strong>알 수 없음</strong>
      </div>

      <button v-if="responseStep === 0" ref="firstChoiceEl" class="user-response" type="button" @click="respondToUnknown">
        ???? 너가 모르면 어쩌라고????
      </button>
      <template v-else>
        <div class="chat-turn user-turn">
          <span class="chat-speaker">유저</span>
          <p>???? 너가 모르면 어쩌라고????</p>
        </div>
        <div class="chat-turn rion-turn">
          <span class="chat-speaker">리온</span>
          <p>........죄송합니다</p>
        </div>
        <button v-if="responseStep === 1" ref="secondChoiceEl" class="user-response" type="button" @click="retryAnalysis">
          해볼수 있는게 없어?
        </button>
        <template v-else>
          <div class="chat-turn user-turn">
            <span class="chat-speaker">유저</span>
            <p>해볼수 있는게 없어?</p>
          </div>
          <div class="chat-turn rion-turn">
            <span class="chat-speaker">리온</span>
            <p>다시 찾아볼께요</p>
          </div>
        </template>
      </template>
    </div>

    <section v-if="retrying && finished" ref="cityResultEl" class="city-result" aria-labelledby="city-result-title">
      <div class="city-result-heading">
        <span class="city-result-tag">SECOND SCAN / DISCOVERY</span>
        <h2 id="city-result-title">분석 결과 · 도시 분야</h2>
        <p>도시와 관련된 분야가 감지되었습니다.</p>
      </div>
      <ul class="city-sector-grid" aria-label="감지된 도시 분야">
        <li v-for="(sector, index) in citySectors" :key="sector" :style="{ '--reveal-index': index }">
          <span class="sector-index">{{ String(index + 1).padStart(2, '0') }}</span>
          <span class="sector-name">{{ sector }}</span>
        </li>
      </ul>
    </section>
  </section>
</template>

<style scoped>
.story-zero {
  display: flex;
  flex-direction: column;
  margin-top: 18px;
  border: 1px solid rgba(112, 210, 213, .3);
  border-radius: 16px;
  background: linear-gradient(116deg, rgba(18, 53, 69, .94), rgba(8, 25, 43, .92));
  box-shadow: 0 15px 45px rgba(0, 6, 19, .22), inset 3px 0 rgba(122, 235, 216, .85);
  overflow: hidden;
}
.story-message { display: flex; gap: 18px; align-items: flex-start; padding: 27px 28px; }
.speaker-mark {
  display: grid;
  flex: 0 0 48px;
  place-items: center;
  height: 48px;
  border: 1px solid rgba(126, 233, 223, .46);
  border-radius: 12px;
  background: rgba(51, 161, 166, .12);
  color: #a2f7ee;
  font-size: 21px;
  font-weight: 800;
}
.story-copy { flex: 1; min-width: 0; }
.speaker-line { display: flex; align-items: center; gap: 13px; margin: 2px 0 9px; }
.story-index { color: #85b9c8; font-size: 10px; font-weight: 750; letter-spacing: .17em; }
.speaker-line strong { color: #a0f3e8; font-size: 14px; }
.story-copy p { max-width: 750px; margin: 0; color: #e9f6fc; font-size: 15px; line-height: 1.9; word-break: keep-all; }
.analysis-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  margin-top: 24px;
  min-height: 45px;
  padding: 11px 19px;
  border: 1px solid rgba(147, 249, 233, .75);
  border-radius: 9px;
  background: linear-gradient(125deg, #87ece3, #5fcbd3);
  color: #092936;
  font-weight: 750;
  font-size: 13px;
  cursor: pointer;
  box-shadow: 0 8px 25px rgba(25, 163, 175, .15);
  transition: transform .2s ease, filter .2s ease;
}
.analysis-button:hover { transform: translateY(-2px); filter: brightness(1.08); }
.analysis-button:active { transform: translateY(0); }
.analysis-panel {
  position: relative;
  margin: 0 21px 21px;
  padding: 21px 24px 23px;
  overflow: hidden;
  border: 1px solid rgba(101, 197, 203, .21);
  border-radius: 12px;
  background: radial-gradient(ellipse at 50% 30%, rgba(31, 117, 129, .13), transparent 52%), rgba(5, 18, 32, .86);
  animation: panel-in .4s ease both;
}
.analysis-top { display: flex; justify-content: space-between; gap: 18px; align-items: center; }
.analysis-caption { font-size: 11px; font-weight: 750; letter-spacing: .15em; color: #85cfd1; }
.analysis-percent { font-variant-numeric: tabular-nums; font-size: 19px; font-weight: 780; color: #b6fff1; }
.analysis-scene { height: 192px; position: relative; display: grid; place-items: center; isolation: isolate; }
.scan-ring { position: absolute; border: 1px solid rgba(115, 218, 226, .3); border-radius: 50%; }
.scan-ring-outer { width: 160px; height: 160px; border-style: dashed; animation: orbit 16s linear infinite; }
.scan-ring-inner { width: 116px; height: 116px; border-color: rgba(105, 245, 222, .42); border-left-color: transparent; border-bottom-color: transparent; animation: orbit 4s linear infinite reverse; }
.scan-axis { position: absolute; background: linear-gradient(90deg, transparent, rgba(116, 222, 230, .16), transparent); }
.scan-axis-x { height: 1px; width: 240px; }
.scan-axis-y { width: 1px; height: 178px; background: linear-gradient(transparent, rgba(116, 222, 230, .16), transparent); }
.scan-core {
  z-index: 2;
  display: grid;
  place-items: center;
  width: 70px;
  height: 70px;
  border-radius: 50%;
  border: 1px solid rgba(128, 246, 224, .66);
  background: radial-gradient(circle at 38% 35%, rgba(87, 226, 213, .25), rgba(9, 53, 71, .86));
  box-shadow: 0 0 35px rgba(82, 219, 209, .18), inset 0 0 21px rgba(82, 219, 209, .1);
  animation: breathe 1.7s ease-in-out infinite;
}
.scan-core span { color: #b6fff2; font-size: 25px; font-weight: 800; }
.scan-sweep {
  position: absolute;
  z-index: 1;
  left: calc(50% - 105px);
  top: 17px;
  width: 210px;
  height: 2px;
  background: linear-gradient(90deg, transparent, #8af9e8, transparent);
  filter: drop-shadow(0 0 9px rgba(116, 255, 232, .8));
  animation: sweep 2.6s ease-in-out infinite alternate;
}
.scan-finished .scan-ring, .scan-finished .scan-core, .scan-finished .scan-sweep { animation: none; }
.scan-finished .scan-sweep { opacity: 0; }
.analysis-status { min-height: 24px; margin: 0 0 14px; text-align: center; color: #d8f5f1; font-size: 13px; font-weight: 620; }
.analysis-track { height: 7px; overflow: hidden; border-radius: 20px; background: rgba(104, 165, 187, .22); }
.analysis-fill { height: 100%; border-radius: inherit; background: linear-gradient(90deg, #48b4bf, #9af7e6); box-shadow: 0 0 10px rgba(126, 255, 232, .25); transition: width .1s linear; }
.analysis-steps { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 9px; padding: 0; margin: 19px 0 0; list-style: none; }
.analysis-steps li {
  min-width: 0;
  display: flex;
  align-items: flex-start;
  gap: 6px;
  color: #6f8fa0;
  font-size: 11px;
  line-height: 1.5;
  transition: color .3s ease;
}
.analysis-steps .step-active { color: #dcfefa; }
.analysis-steps .step-done { color: #85dacf; }
.step-indicator { width: 15px; flex: 0 0 15px; font-weight: 800; }
.story-message { order: 0; }
.analysis-panel { order: 1; }
.story-followup { order: 2; margin: 0 21px 21px; display: grid; gap: 12px; animation: panel-in .3s ease both; }
.story-zero.is-retrying .analysis-panel { order: 3; }
.city-result { order: 4; }
.analysis-result {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 15px;
  padding: 15px 18px;
  border: 1px solid rgba(135, 196, 208, .28);
  border-radius: 10px;
  background: rgba(9, 27, 43, .75);
  color: #9db9ca;
  font-size: 12px;
}
.analysis-result strong { color: #f3d5b1; font-size: 15px; font-weight: 800; }
.user-response {
  justify-self: end;
  max-width: 100%;
  min-height: 44px;
  padding: 12px 17px;
  border: 1px solid #9be5de;
  border-radius: 12px 12px 3px 12px;
  background: linear-gradient(125deg, #87ece3, #5fcbd3);
  color: #092936;
  font-size: 13px;
  font-weight: 750;
  line-height: 1.5;
  text-align: left;
  word-break: keep-all;
  cursor: pointer;
  transition: filter .2s ease, transform .2s ease;
}
.user-response:hover { filter: brightness(1.1); transform: translateY(-1px); }
.chat-turn { width: fit-content; max-width: min(92%, 600px); padding: 13px 17px; border-radius: 12px; animation: panel-in .25s ease both; }
.chat-speaker { display: block; margin-bottom: 5px; font-size: 11px; font-weight: 800; }
.chat-turn p { margin: 0; font-size: 13px; line-height: 1.75; color: #e6f5fa; word-break: keep-all; overflow-wrap: anywhere; }
.user-turn { justify-self: end; border: 1px solid rgba(124, 226, 212, .31); border-bottom-right-radius: 3px; background: rgba(26, 96, 104, .55); }
.user-turn .chat-speaker { color: #b2f9ed; }
.rion-turn { justify-self: start; border: 1px solid rgba(107, 157, 186, .32); border-bottom-left-radius: 3px; background: rgba(13, 38, 57, .94); }
.rion-turn .chat-speaker { color: #8bbfd1; }

.city-result {
  margin: 0 21px 24px;
  padding: 24px;
  border: 1px solid rgba(108, 222, 200, .42);
  border-radius: 12px;
  background: linear-gradient(145deg, rgba(10, 48, 55, .94), rgba(6, 22, 38, .96));
  box-shadow: inset 0 1px rgba(255, 255, 255, .04), 0 10px 30px rgba(0, 10, 22, .18);
  scroll-margin-top: 20px;
  animation: panel-in .35s ease both;
}
.city-result-tag {
  color: #8ee0d6;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: .13em;
}
.city-result-heading h2 {
  margin: 8px 0 6px;
  font-size: clamp(19px, 3vw, 24px);
  color: #ecfffb;
}
.city-result-heading p {
  margin: 0 0 20px;
  color: #abc8d1;
  font-size: 13px;
  line-height: 1.7;
}
.city-sector-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  padding: 0;
  margin: 0;
  list-style: none;
}
.city-sector-grid li {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  min-height: 53px;
  padding: 12px;
  border: 1px solid rgba(103, 206, 196, .18);
  border-radius: 9px;
  background: rgba(45, 112, 117, .13);
  animation: sector-reveal .36s both;
  animation-delay: calc(var(--reveal-index) * 45ms);
}
.sector-index { color: #67b6b4; font-size: 10px; font-weight: 800; }
.sector-name { color: #e0f7f4; font-size: 13px; font-weight: 700; word-break: keep-all; }
@keyframes sector-reveal {
  from { opacity: 0; transform: translateY(7px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes panel-in { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
@keyframes orbit { to { transform: rotate(360deg); } }
@keyframes breathe { 0%, 100% { box-shadow: 0 0 18px rgba(82, 219, 209, .1); } 50% { box-shadow: 0 0 40px rgba(82, 219, 209, .3); } }
@keyframes sweep { from { transform: translateY(0); } to { transform: translateY(156px); } }
@media (max-width: 580px) {
  .story-zero { margin-top: 12px; }
  .story-message { gap: 12px; padding: 18px 16px; }
  .speaker-mark { flex-basis: 38px; height: 38px; font-size: 17px; border-radius: 10px; }
  .story-copy p { font-size: 13px; }
  .analysis-button { width: 100%; min-height: 45px; margin-top: 18px; }
  .analysis-panel { margin: 0 10px 10px; padding: 16px 13px 20px; }
  .story-followup { margin: 0 10px 10px; }
  .city-result { margin: 0 10px 12px; padding: 18px 13px; }
  .city-sector-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .city-sector-grid li { min-height: 46px; padding: 10px; }
  .user-response { width: 100%; }
  .analysis-scene { height: 175px; }
  .analysis-steps { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px 14px; }
}
@media (prefers-reduced-motion: reduce) {
  .scan-ring, .scan-core, .scan-sweep, .analysis-panel, .city-result, .city-sector-grid li { animation: none; }
  .analysis-fill { transition: none; }
}
</style>
