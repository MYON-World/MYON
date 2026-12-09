<script setup>
import { onMounted, ref } from 'vue'
import { makeFeature, initialFeatureValues, runFeature } from '../featureLab.js'

const STORAGE_KEY = 'myon-created-features-v2'
const name = ref('교통 수익 계산기')
const mode = ref('calculate')
const fields = ref([
  { id: 'v1', label: '운행 횟수', type: 'number', options: '' },
  { id: 'v2', label: '회당 수익', type: 'number', options: '' }
])
const expression = ref('v1 * v2')
const resultLabel = ref('총 수익')
const yesText = ref('조건을 충족했어요.')
const noText = ref('조건에 도달하지 못했어요.')
const message = ref('{v1}의 결과: {v2}')
const nextId = ref(3)
const selected = ref(null)
const trialValues = ref({})
const trialResult = ref(null)
const applied = ref([])
const notice = ref('')
const editingId = ref(null)

function addField() {
  if (fields.value.length >= 8) {
    notice.value = '입력 항목은 최대 8개까지 만들 수 있어요.'
    return
  }
  fields.value.push({ id: 'v' + nextId.value++, label: '새 입력', type: 'number', options: '' })
}
function removeField(id) {
  if (fields.value.length <= 1) return
  fields.value = fields.value.filter(field => field.id !== id)
}
function spec() {
  return {
    name: name.value, mode: mode.value, fields: fields.value, expression: expression.value,
    resultLabel: resultLabel.value, yesText: yesText.value, noText: noText.value, message: message.value
  }
}
function create() {
  try {
    const feature = makeFeature(spec())
    selected.value = feature
    trialValues.value = initialFeatureValues(feature)
    trialResult.value = null
    notice.value = '기능을 만들었어요. 아래 입력값을 바꿔 실행해 보세요.'
  } catch (error) {
    notice.value = error.message
  }
}
function execute() {
  if (!selected.value) return
  try {
    trialResult.value = runFeature(selected.value, trialValues.value)
    notice.value = '실행 결과를 확인하고 기능을 적용하거나 개조할 수 있어요.'
  } catch (error) {
    trialResult.value = null
    notice.value = error.message
  }
}
function loadDraft(feature) {
  name.value = feature.name
  mode.value = feature.mode
  fields.value = feature.fields.map(field => ({ ...field, options: field.options.join(', ') }))
  expression.value = feature.expression
  resultLabel.value = feature.resultLabel
  yesText.value = feature.yesText
  noText.value = feature.noText
  message.value = feature.message
  nextId.value = Math.max(0, ...feature.fields.map(f => Number(f.id.slice(1)))) + 1
}
function revise() {
  if (!selected.value) return
  loadDraft(selected.value)
  editingId.value = applied.value.find(entry => entry.id === editingId.value)?.id || null
  selected.value = null
  trialResult.value = null
  notice.value = '설정을 수정한 다음 기능 만들기를 누르세요.'
}
function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(applied.value))
    return true
  } catch {
    notice.value = '기능은 적용했지만 브라우저에 저장하지 못했어요.'
    return false
  }
}
function apply() {
  if (!selected.value || !trialResult.value) return
  const id = editingId.value || Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8)
  const entry = { ...selected.value, id }
  const rest = applied.value.filter(item => item.id !== id)
  applied.value = [entry, ...rest].slice(0, 20)
  editingId.value = id
  notice.value = '만든 기능을 마이온에 등록했어요. 아래에서 다시 실행할 수 있어요.'
  persist()
}
function replay(item) {
  try {
    const feature = makeFeature(item)
    selected.value = feature
    trialValues.value = initialFeatureValues(feature)
    trialResult.value = null
    editingId.value = item.id
    notice.value = '저장한 기능을 불러왔어요.'
  } catch (error) {
    notice.value = error.message
  }
}
function editSaved(item) {
  replay(item)
  if (selected.value) revise()
}
function removeSaved(item) {
  applied.value = applied.value.filter(entry => entry.id !== item.id)
  if (editingId.value === item.id) editingId.value = null
  persist()
  notice.value = '등록한 기능을 삭제했어요.'
}
function example(kind) {
  editingId.value = null
  selected.value = null
  trialResult.value = null
  if (kind === 'transport') {
    loadDraft({
      name: '교통 수익 계산기', mode: 'calculate',
      fields: [{ id: 'v1', label: '운행 횟수', type: 'number', options: [] }, { id: 'v2', label: '회당 수익', type: 'number', options: [] }],
      expression: 'v1 * v2', resultLabel: '총 수익', yesText: '조건을 충족했어요.', noText: '조건에 도달하지 못했어요.', message: ''
    })
  }
  if (kind === 'decision') {
    loadDraft({
      name: '제조 목표 달성 판정', mode: 'decision',
      fields: [{ id: 'v1', label: '현재 생산량', type: 'number', options: [] }, { id: 'v2', label: '목표 생산량', type: 'number', options: [] }],
      expression: 'v1 >= v2', resultLabel: '결과', yesText: '생산 목표 달성!', noText: '목표까지 생산이 더 필요해요.', message: ''
    })
  }
  if (kind === 'message') {
    loadDraft({
      name: '임무 결과 문장', mode: 'message',
      fields: [{ id: 'v1', label: '임무 이름', type: 'text', options: [] }, { id: 'v2', label: '지역', type: 'choice', options: ['도시', '항구', '우주'] }],
      expression: '', resultLabel: '결과', yesText: '성공', noText: '실패', message: '{v2}에서 {v1} 임무를 시작했어요.'
    })
  }
  notice.value = '예시 설정을 불러왔어요. 자유롭게 수정해 보세요.'
}

onMounted(() => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    if (!Array.isArray(saved)) return
    applied.value = saved.slice(0, 20).flatMap(item => {
      try { return [{ ...makeFeature(item), id: String(item.id).slice(0, 64) }] }
      catch { return [] }
    })
  } catch {
    applied.value = []
  }
})
</script>

<template>
  <section class="feature-lab" aria-labelledby="feature-lab-title">
    <span class="lab-eyebrow">MYON / 기능 제작</span>
    <h2 id="feature-lab-title">직접 기능 만들기</h2>

    <div class="lab-examples">
      <button type="button" class="lab-button" @click="example('transport')">교통 계산 예시</button>
      <button type="button" class="lab-button" @click="example('decision')">목표 판정 예시</button>
      <button type="button" class="lab-button" @click="example('message')">임무 문장 예시</button>
    </div>

    <form class="lab-form" @submit.prevent="create">
      <div class="lab-grid">
        <label class="lab-field">
          <span>기능 이름</span>
          <input v-model="name" type="text" maxlength="40" required placeholder="만들 기능의 이름" />
        </label>
        <label class="lab-field">
          <span>기능 유형</span>
          <select v-model="mode">
            <option value="calculate">계산 기능</option>
            <option value="decision">조건 판정</option>
            <option value="message">문장 출력</option>
          </select>
        </label>
      </div>

      <div class="lab-subheading">
        <h3>입력 항목 구성</h3>
        <button type="button" class="lab-button" :disabled="fields.length >= 8" @click="addField">+ 입력 항목 추가</button>
      </div>
      <div v-for="field in fields" :key="field.id" class="lab-field-row">
        <span class="lab-key">{{ field.id }}</span>
        <label class="lab-field lab-field-grow">
          <span>입력 이름</span>
          <input v-model="field.label" type="text" maxlength="30" required placeholder="예: 운행 거리" />
        </label>
        <label class="lab-field">
          <span>입력 종류</span>
          <select v-model="field.type">
            <option value="number">숫자</option>
            <option value="text">글자</option>
            <option value="choice">선택지</option>
          </select>
        </label>
        <label v-if="field.type === 'choice'" class="lab-field lab-field-grow">
          <span>선택 항목 (쉼표 구분)</span>
          <input v-model="field.options" type="text" placeholder="도시, 항구, 우주" />
        </label>
        <button type="button" class="lab-button lab-remove" :disabled="fields.length === 1" :aria-label="field.label + ' 삭제'" @click="removeField(field.id)">삭제</button>
      </div>

      <div class="lab-rule">
        <label v-if="mode === 'calculate'" class="lab-field">
          <span>계산식 (위의 v1, v2를 사용)</span>
          <input v-model="expression" type="text" maxlength="160" placeholder="v1 * v2 + 100" />
        </label>
        <template v-if="mode === 'calculate'">
          <label class="lab-field">
            <span>결과 이름</span>
            <input v-model="resultLabel" type="text" maxlength="30" placeholder="총 수익" />
          </label>
        </template>
        <template v-if="mode === 'decision'">
          <label class="lab-field">
            <span>판정 조건 (예: v1 >= v2)</span>
            <input v-model="expression" type="text" maxlength="160" placeholder="v1 >= 10" />
          </label>
          <label class="lab-field">
            <span>조건이 참일 때</span>
            <input v-model="yesText" type="text" maxlength="120" />
          </label>
          <label class="lab-field">
            <span>조건이 거짓일 때</span>
            <input v-model="noText" type="text" maxlength="120" />
          </label>
        </template>
        <label v-if="mode === 'message'" class="lab-field">
          <span>출력 문장 (예: {v1} 임무를 시작합니다)</span>
          <textarea v-model="message" rows="3" maxlength="300" placeholder="{v1} 임무를 시작합니다."></textarea>
        </label>
      </div>

      <button type="submit" class="lab-button lab-primary lab-build">기능 만들기</button>
    </form>

    <p v-if="notice" class="lab-notice" role="status">{{ notice }}</p>

    <section v-if="selected" class="lab-preview" aria-label="실행 미리보기">
      <div class="lab-subheading">
        <h3>{{ selected.name }}</h3>
        <span class="lab-muted">실제 작동 체험</span>
      </div>
      <div class="lab-runtime">
        <label v-for="field in selected.fields" :key="field.id" class="lab-field">
          <span>{{ field.label }}</span>
          <input v-if="field.type === 'number'" v-model.number="trialValues[field.id]" type="number" step="any" @input="trialResult = null" />
          <input v-else-if="field.type === 'text'" v-model="trialValues[field.id]" type="text" maxlength="200" @input="trialResult = null" />
          <select v-else v-model="trialValues[field.id]" @change="trialResult = null">
            <option v-for="option in field.options" :key="option" :value="option">{{ option }}</option>
          </select>
        </label>
      </div>
      <div v-if="trialResult" class="lab-result" role="status">{{ trialResult.text }}</div>
      <div class="lab-actions">
        <button type="button" class="lab-button lab-primary" @click="execute">실행하기</button>
        <button type="button" class="lab-button" @click="revise">개조하기</button>
        <button type="button" class="lab-button" :disabled="!trialResult" @click="apply">기능 적용</button>
      </div>
    </section>

    <section v-if="applied.length" class="lab-applied">
      <h3>마이온에 등록한 기능</h3>
      <div v-for="item in applied" :key="item.id" class="lab-applied-row">
        <strong>{{ item.name }}</strong>
        <div class="lab-actions">
          <button type="button" class="lab-button" @click="replay(item)">실행</button>
          <button type="button" class="lab-button" @click="editSaved(item)">수정</button>
          <button type="button" class="lab-button" @click="removeSaved(item)">삭제</button>
        </div>
      </div>
    </section>
  </section>
</template>

<style scoped>
.feature-lab { margin-top: 18px; padding: 24px; border: 1px solid var(--line); border-radius: 16px; background: var(--panel); color: #eaf2ff; }
.feature-lab h2 { margin: 6px 0 22px; font-size: 24px; }
.feature-lab h3 { margin: 0; font-size: 16px; }
.lab-eyebrow { color: #85d9d3; font-size: 11px; font-weight: 700; }
.lab-examples, .lab-actions { display: flex; flex-wrap: wrap; gap: 8px; }
.lab-examples { margin: 0 0 22px; }
.lab-form { display: grid; gap: 18px; }
.lab-grid, .lab-rule, .lab-runtime { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.lab-rule { padding: 18px; border: 1px solid #2d4c62; border-radius: 10px; background: #0e2235; }
.lab-field { min-width: 0; display: flex; flex-direction: column; gap: 7px; font-size: 12px; color: #c1d4e5; }
.lab-field input, .lab-field select, .lab-field textarea { width: 100%; min-width: 0; min-height: 42px; padding: 10px 11px; border: 1px solid #37556c; border-radius: 8px; background: #10283b; color: #eaf2ff; font: inherit; font-size: 13px; }
.lab-field textarea { resize: vertical; }
.lab-field input:focus-visible, .lab-field select:focus-visible, .lab-field textarea:focus-visible { outline: 2px solid #83e6df; outline-offset: 2px; }
.lab-subheading { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; }
.lab-field-row { display: flex; align-items: flex-end; gap: 10px; flex-wrap: wrap; padding: 13px; border: 1px solid #304b60; border-radius: 10px; }
.lab-field-row .lab-field { flex: 1 1 160px; }
.lab-key { align-self: center; font-size: 12px; color: #79d5d3; font-weight: 700; }
.lab-button { min-height: 40px; padding: 9px 13px; border: 1px solid #44677d; border-radius: 8px; background: #19384d; color: #e0f5f7; font-size: 12px; font-weight: 650; cursor: pointer; }
.lab-button:disabled { opacity: .42; cursor: default; }
.lab-primary { border-color: #70d7d2; background: #8ae9df; color: #082635; }
.lab-build { min-width: 170px; justify-self: start; }
.lab-remove { flex: 0 0 auto; }
.lab-muted { color: #8baabb; font-size: 12px; }
.lab-notice { margin: 12px 0; color: #8ee5d8; font-size: 12px; line-height: 1.6; }
.lab-preview { margin-top: 20px; padding: 20px; border: 1px solid #3f6174; border-radius: 12px; background: #0c2032; }
.lab-runtime { margin: 18px 0; }
.lab-result { padding: 18px; margin-bottom: 16px; border-radius: 9px; background: #153d48; color: #d7fff8; font-weight: 700; font-size: 17px; overflow-wrap: anywhere; }
.lab-applied { margin-top: 22px; padding-top: 18px; border-top: 1px solid #345268; }
.lab-applied h3 { margin: 0 0 12px; }
.lab-applied-row { display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; padding: 12px 0; border-bottom: 1px solid #2c455a; font-size: 13px; }
.lab-applied-row:last-child { border-bottom: 0; }
@media (max-width: 680px) {
  .feature-lab { padding: 18px; }
  .lab-grid, .lab-rule, .lab-runtime { grid-template-columns: 1fr; }
  .lab-field-row .lab-field { flex-basis: 110px; }
}
</style>
