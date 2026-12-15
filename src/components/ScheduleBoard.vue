<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import MonthCalendar from './MonthCalendar.vue'
import HolidayCountdown from './HolidayCountdown.vue'
import { dateKey, maxScheduleDate, normalizeSchedule, REPEAT_LABELS, expiresAt, nextLifecycleAt } from '../holiday-countdown.mjs'
import { maintainSchedules } from '../schedule-storage.mjs'
const props = defineProps({ nowMs: { type: Number, required: true } })
const schedules = ref([])
const ready = ref(false)
const busy = ref(false)
const error = ref('')
const editing = ref('')
const formOpen = ref(false)
const name = ref('')
const date = ref('')
const time = ref('09:00')
const allDay = ref(false)
const repeat = ref('none')
const repeatUntil = ref('')
const endMode = ref('date')
const original = ref(null)
const retryAfter = ref(0)
const calendarSchedules = computed(() => schedules.value.filter(x => !x.archived && expiresAt(x) > props.nowMs))
const lifecycleAt = computed(() => nextLifecycleAt(schedules.value))
const maxDate = computed(() => maxScheduleDate(props.nowMs))

async function load() {
  busy.value = true
  error.value = ''
  try { schedules.value = await maintainSchedules(props.nowMs); ready.value = true }
  catch { error.value = '일정 저장소를 불러오지 못했습니다.' }
  finally { busy.value = false }
}
onMounted(load)
watch(() => props.nowMs, async now => {
  if (!ready.value || busy.value || now < retryAfter.value || now < lifecycleAt.value) return
  busy.value = true
  try { schedules.value = await maintainSchedules(now); retryAfter.value = 0 }
  catch { error.value = '일정 자동 정리를 완료하지 못했습니다.'; retryAfter.value = now + 30000 }
  finally { busy.value = false }
})

function startNew() {
  editing.value = ''
  name.value = ''
  date.value = dateKey(props.nowMs)
  time.value = '09:00'
  allDay.value = false
  repeat.value = 'none'
  repeatUntil.value = ''
  endMode.value = 'date'
  original.value = null
  error.value = ''
  formOpen.value = true
}
function edit(item) {
  editing.value = item.id
  name.value = item.name
  date.value = item.date
  time.value = item.time
  allDay.value = item.allDay
  repeat.value = item.repeat || 'none'
  repeatUntil.value = item.repeatUntil || ''
  endMode.value = repeatUntil.value ? 'date' : 'forever'
  original.value = { ...item }
  error.value = ''
  formOpen.value = true
}
function cancel() { formOpen.value = false; editing.value = ''; original.value = null; error.value = '' }
async function submit() {
  if (!ready.value || busy.value) return
  error.value = ''
  let item
  try {
    if (repeat.value !== 'none' && endMode.value === 'date' && !repeatUntil.value) throw Error('반복 종료일을 선택해 주세요.')
    item = normalizeSchedule({ id: editing.value || crypto.randomUUID(), name: name.value, date: date.value, time: time.value, allDay: allDay.value, repeat: repeat.value, repeatUntil: endMode.value === 'date' ? repeatUntil.value : '', anchorDate: original.value?.date === date.value && original.value?.repeat === repeat.value ? original.value.anchorDate : date.value })
    if (item.date > maxDate.value) throw Error('달력 조회 범위 안의 날짜를 선택해 주세요.')
  } catch (e) { error.value = e.message; return }
  busy.value = true
  try {
    schedules.value = await maintainSchedules(props.nowMs, { type: 'save', id: item.id, item, expected: original.value })
    cancel()
  } catch (e) { error.value = e.message || '일정을 저장하지 못했습니다. 다시 시도해 주세요.' }
  finally { busy.value = false }
}
async function remove(item) {
  if (!ready.value || busy.value || !window.confirm(!item.archived && item.repeat && item.repeat !== 'none' ? '이 반복 일정을 삭제하고 이후 반복도 중단할까요?' : '이 일정을 삭제할까요?')) return
  busy.value = true
  error.value = ''
  try {
    schedules.value = await maintainSchedules(props.nowMs, { type: 'delete', id: item.id, expected: item })
    if (editing.value === item.id) cancel()
  } catch { error.value = '일정을 삭제하지 못했습니다.' }
  finally { busy.value = false }
}
</script>

<template>
  <MonthCalendar :now-ms="nowMs" :schedules="calendarSchedules" />
  <section class="schedule-form" aria-label="개인 일정 추가">
    <button v-if="!ready" type="button" class="schedule-button" :disabled="busy" @click="load">{{ busy ? '일정 불러오는 중…' : '일정 다시 불러오기' }}</button>
    <button v-else-if="!formOpen" type="button" class="schedule-button" :disabled="busy" @click="startNew">+ 일정 추가</button>
    <form v-else @submit.prevent="submit">
      <h2>{{ editing ? '일정 수정' : '일정 추가' }}</h2>
      <label>일정 이름<input v-model="name" required maxlength="100" placeholder="일정 이름" :disabled="busy" /></label>
      <label>일정 날짜<input v-model="date" type="date" required :max="maxDate" :disabled="busy" /></label>
      <label class="all-day"><input v-model="allDay" type="checkbox" :disabled="busy" /> 종일 일정</label>
      <label v-if="!allDay">일정 시간<input v-model="time" type="time" required :disabled="busy" /></label>
      <label>반복 설정<select v-model="repeat" :disabled="busy"><option v-for="(label, value) in REPEAT_LABELS" :key="value" :value="value">{{ label }}</option></select></label>
      <template v-if="repeat !== 'none'">
        <label>반복 종료<select v-model="endMode" :disabled="busy"><option value="date">종료일 지정</option><option value="forever">무기한 반복</option></select></label>
        <label v-if="endMode === 'date'">반복 종료일<input v-model="repeatUntil" type="date" required :min="date" :disabled="busy" /></label>
      </template>
      <div class="form-actions">
        <button type="button" class="schedule-button" :disabled="busy" @click="cancel">취소</button>
        <button type="submit" class="schedule-button primary" :disabled="busy">{{ editing ? '수정' : '일정 추가' }}</button>
      </div>
    </form>
    <p v-if="error" role="alert">{{ error }}</p>
  </section>
  <HolidayCountdown :now-ms="nowMs" :schedules="schedules" :busy="busy || !ready" @edit="edit" @remove="remove" />
</template>

<style scoped>
.schedule-form { max-width: 600px; margin: 0 auto; padding: 0 12px 20px; }
form { display: grid; gap: 12px; border: 1px solid #ffffff20; border-radius: 8px; padding: 12px; }
h2 { font-size: 15px; margin: 0; }
label { display: grid; gap: 5px; font-size: 13px; color: #b7c9d6; min-width: 0; }
label input:not([type=checkbox]), label select { min-width: 0; width: 100%; min-height: 40px; padding: 8px; border: 1px solid #ffffff20; border-radius: 6px; background: #111e2b; color: #f3f6ff; font: inherit; }
.all-day { display: flex; align-items: center; }
.schedule-button { width: 100%; min-height: 44px; border: 1px solid #ffffff20; border-radius: 8px; background: #ffffff08; color: inherit; cursor: pointer; }
.schedule-button:disabled { opacity: .5; cursor: default; }
.primary { background: #245b60; }
.form-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
p { color: #ff9b9b; font-size: 13px; margin: 8px 0 0; }
</style>
