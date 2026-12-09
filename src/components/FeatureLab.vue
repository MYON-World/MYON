<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { makeFeature, initialFeatureRun, activateFeature, tickFeature } from '../featureLab.js'

const STORAGE_KEY = 'myon-created-features-v1'
const name = ref('나만의 기능')
const kind = ref('counter')
const target = ref(3)
const duration = ref(5)
const selected = ref(null)
const trial = ref(null)
const applied = ref([])
const notice = ref('')
let timer = null

function stopTimer() {
  if (timer !== null) {
    clearInterval(timer)
    timer = null
  }
}

function create() {
  try {
    const feature = makeFeature({ name: name.value, kind: kind.value, target: target.value, duration: duration.value })
    stopTimer()
    selected.value = feature
    trial.value = initialFeatureRun(feature)
    notice.value = '만든 기능을 아래에서 실행해 보세요.'
  } catch (error) {
    notice.value = error.message
  }
}

function activate() {
  if (!selected.value || !trial.value) return
  trial.value = activateFeature(selected.value, trial.value)
  if (!trial.value.running) return
  stopTimer()
  timer = setInterval(() => {
    trial.value = tickFeature(selected.value, trial.value)
    if (!trial.value.running) stopTimer()
  }, 1000)
}

function revise() {
  if (!selected.value) return
  stopTimer()
  name.value = selected.value.name
  kind.value = selected.value.kind
  target.value = selected.value.target
  duration.value = selected.value.duration || 5
  selected.value = null
  trial.value = null
  notice.value = '설정을 바꾸고 다시 만들어 보세요.'
}

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(applied.value))
  } catch {
    notice.value = '적용했지만 이 브라우저에 저장하지 못했어요.'
  }
}

function apply() {
  if (!selected.value || !trial.value?.done) return
  const entry = { ...selected.value, id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}` }
  applied.value = [entry, ...applied.value].slice(0, 10)
  notice.value = '적용한 기능 목록에 추가했어요.'
  persist()
}

function replay(feature) {
  try {
    stopTimer()
    selected.value = makeFeature(feature)
    trial.value = initialFeatureRun(selected.value)
    notice.value = '적용한 기능을 다시 체험할 수 있어요.'
  } catch {
    notice.value = '이 기능을 불러올 수 없어요.'
  }
}

onMounted(() => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    if (!Array.isArray(saved)) return
    applied.value = saved.slice(0, 10).flatMap(item => {
      try { return [{ ...makeFeature(item), id: String(item.id).slice(0, 60) }] }
      catch { return [] }
    })
  } catch {
    applied.value = []
  }
})
onUnmounted(stopTimer)
</script>

<template>
  <section class="feature-lab" aria-labelledby="feature-lab-title">
    <div class="lab-heading">
      <span class="lab-eyebrow">기능 제작 체험</span>
      <h2 id="feature-lab-title">직접 기능 만들기</h2>
    </div>

    <form class="lab-form" @submit.prevent="create">
      <label class="lab-field">
        <span>기능 이름</span>
        <input v-model="name" type="text" maxlength="30" required placeholder="기능 이름" />
      </label>
      <label class="lab-field">
        <span>작동 방식</span>
        <select v-model="kind">
          <option value="counter">누를 때마다 횟수 누적</option>
          <option value="timer">버튼을 누르면 타이머 실행</option>
        </select>
      </label>
      <label v-if="kind === 'counter'" class="lab-field">
        <span>완료 목표 (회)</span>
        <input v-model.number="target" type="number" min="1" max="50" step="1" required />
      </label>
      <label v-else class="lab-field">
        <span>작동 시간 (초)</span>
        <input v-model.number="duration" type="number" min="1" max="60" step="1" required />
      </label>
      <button class="lab-button lab-button-main" type="submit">기능 만들기</button>
    </form>

    <p v-if="notice" class="lab-notice" role="status">{{ notice }}</p>

    <div v-if="selected && trial" class="lab-preview" aria-live="polite">
      <div class="lab-preview-head">
        <h3>{{ selected.name }}</h3>
        <span>{{ trial.done ? '완료' : trial.running ? '작동 중' : '체험 대기' }}</span>
      </div>
      <div class="lab-value">
        {{ selected.kind === 'counter' ? `${trial.count} / ${selected.target}회` : `${trial.remaining}초` }}
      </div>
      <div class="lab-buttons">
        <button type="button" class="lab-button lab-button-main" :disabled="trial.done || trial.running" @click="activate">
          {{ trial.done ? '체험 완료' : selected.kind === 'counter' ? '한 번 실행' : trial.running ? '실행 중' : '타이머 시작' }}
        </button>
        <button type="button" class="lab-button" @click="revise">개조하기</button>
        <button type="button" class="lab-button" :disabled="!trial.done" @click="apply">기능 적용</button>
      </div>
    </div>

    <div v-if="applied.length" class="lab-applied">
      <h3>적용한 기능</h3>
      <div v-for="feature in applied" :key="feature.id" class="lab-applied-item">
        <span>{{ feature.name }}</span>
        <button type="button" class="lab-button" @click="replay(feature)">다시 체험</button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.feature-lab {
  margin-top: 18px;
  padding: 26px;
  border: 1px solid var(--line);
  border-radius: 16px;
  background: var(--panel);
  color: #eaf2ff;
}
.lab-heading { margin-bottom: 20px; }
.lab-eyebrow { color: #84dcd3; font-size: 11px; font-weight: 700; }
.lab-heading h2 { margin-top: 7px; font-size: 23px; }
.lab-form { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); align-items: end; gap: 14px; }
.lab-field { display: flex; flex-direction: column; gap: 8px; min-width: 0; color: #b9cddd; font-size: 12px; }
.lab-field input, .lab-field select {
  width: 100%;
  min-width: 0;
  min-height: 44px;
  padding: 10px 12px;
  border: 1px solid #38566b;
  border-radius: 8px;
  color: #eaf2ff;
  background: #10283b;
  font: inherit;
  font-size: 13px;
}
.lab-field input:focus-visible, .lab-field select:focus-visible { outline: 2px solid #87ebe0; outline-offset: 2px; }
.lab-button {
  min-height: 42px;
  padding: 9px 13px;
  border: 1px solid #426176;
  border-radius: 8px;
  background: #15344a;
  color: #d7f0f3;
  font-size: 13px;
  font-weight: 650;
  cursor: pointer;
}
.lab-button-main { border-color: #6bd9d4; color: #072436; background: #81e4dc; }
.lab-button:disabled { cursor: default; opacity: .45; }
.lab-notice { margin: 14px 0 0; color: #9be1da; font-size: 12px; }
.lab-preview { margin-top: 22px; padding: 20px; border: 1px solid #36546b; border-radius: 12px; background: #0c1d2e; }
.lab-preview-head, .lab-applied-item { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
.lab-preview-head h3, .lab-applied h3 { margin: 0; font-size: 17px; }
.lab-preview-head span { color: #89c9c8; font-size: 12px; }
.lab-value { margin: 19px 0; font-size: 27px; font-weight: 760; font-variant-numeric: tabular-nums; }
.lab-buttons { display: flex; flex-wrap: wrap; gap: 9px; }
.lab-applied { margin-top: 22px; padding-top: 19px; border-top: 1px solid var(--line); }
.lab-applied h3 { margin-bottom: 10px; }
.lab-applied-item { padding: 10px 0; border-bottom: 1px solid var(--line); font-size: 13px; }
.lab-applied-item:last-child { border-bottom: 0; }
@media (max-width: 700px) {
  .feature-lab { padding: 20px; }
  .lab-form { grid-template-columns: 1fr; }
}
</style>
