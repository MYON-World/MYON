<script setup>
import ScheduleCard from './ScheduleCard.vue'
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { solarToLunar, lunarToSolar, lunarLabel, LUNAR_MIN_YEAR, LUNAR_MAX_YEAR } from '../lunar-calendar.mjs'
import MonthCalendar from './MonthCalendar.vue'
import HolidayCountdown from './HolidayCountdown.vue'
import { dateKey, maxScheduleDate, normalizeSchedule, REPEAT_LABELS, expiresAt, nextLifecycleAt, nextUpcoming, scheduleChanges } from '../holiday-countdown.mjs'
import { maintainSchedules } from '../schedule-storage.mjs'
import { makeScheduleBackup, parseScheduleBackup } from '../schedule-backup.mjs'
const props = defineProps({ nowMs: { type: Number, required: true }, syncApi: {type: Function, required: true}, account: {type: String, required: true}, login: {type: Function, required: true}, logout: {type: Function, required: true}, loginReady: Boolean, loginBusy: Boolean, loginError: String })
const mobileQuery = window.matchMedia('(max-width: 767px)')
const mobile = ref(mobileQuery.matches)
const calendarSheet = ref(null)
const calendarOpen = ref(false)
function syncLayout() {
  mobile.value = mobileQuery.matches
  if (!mobile.value) {
    calendarSheet.value?.close()
    calendarOpen.value = false
  }
}
onMounted(() => mobileQuery.addEventListener('change', syncLayout))
onUnmounted(() => mobileQuery.removeEventListener('change', syncLayout))
const schedules = ref([])
const rules = ref([])
function applyResult(result) { schedules.value = result.schedules; rules.value = result.rules }
const ready = ref(false)
const next = computed(()=>nextUpcoming(props.nowMs,schedules.value))
const replay = ref([])
let replayTimer
const lastSeenKey='myon-schedule-last-seen'
let lastRemembered=0
function remember(now){lastRemembered=now;try{localStorage.setItem(lastSeenKey,String(now))}catch{}}
function playChanges(previous, current, before, now){
  const changes=scheduleChanges(previous,current,before,now)
  if(!changes.length)return
  clearTimeout(replayTimer)
  replay.value=changes.slice(0,5)
  if(changes.length>5)replay.value.push({key:'more',name:'그 외',label:(changes.length-5)+'건 갱신',kind:'changed'})
  replayTimer=setTimeout(()=>{replay.value=[]},Math.min(7000,1800+replay.value.length*450))
}
onUnmounted(()=>clearTimeout(replayTimer))
const busy = ref(false)
const error = ref('')
const editing = ref('')
const formOpen = ref(false)
const formSection = ref(null)
const addDialog = ref(null)
const addingInSheet = computed(() => mobile.value && formOpen.value && !editing.value)
const syncState = ref('unknown')
let device
try { device=localStorage.getItem('myon-sync-device'); if(!device){device=crypto.randomUUID();localStorage.setItem('myon-sync-device',device)} } catch {device=crypto.randomUUID()}
const syncPath='/api/schedule-sync?device='+encodeURIComponent(device)
let syncTimer
const syncChecking = ref(false)
const transferAction = ref('')
const syncLabel = computed(() => transferAction.value || (props.loginBusy ? '로그인 중…' : !props.account ? '동기화' : ({unknown:'동기화 확인', idle:'동기화 보내기', sent:'수신 대기 중', receive:'동기화 자료 받기'}[syncState.value])))
const syncDisabled = computed(() => !ready.value || busy.value || formOpen.value || props.loginBusy || syncChecking.value || (!props.account && !props.loginReady && !props.loginError) || (props.account && syncState.value==='sent'))
async function refreshSync(){
  if(!props.account || syncChecking.value || busy.value || document.hidden)return
  const account = props.account
  syncChecking.value=true
  try{
    const data=await props.syncApi(syncPath)
    if(props.account===account) syncState.value=data.state
  }catch{if(props.account===account)syncState.value='unknown'}
  finally{syncChecking.value=false}
}
watch(() => props.account, () => { syncState.value='unknown'; void refreshSync() })
onMounted(()=>{void refreshSync();syncTimer=setInterval(refreshSync,15000);document.addEventListener('visibilitychange',refreshSync)})
onUnmounted(()=>{clearInterval(syncTimer);document.removeEventListener('visibilitychange',refreshSync)})
function syncClick(){
  if(syncDisabled.value)return
  if(!props.account){props.login();return}
  if(syncState.value==='unknown'){void refreshSync();return}
  void syncSchedules()
}
const backupMessage = ref('')
const editingRule = computed(() => original.value?.kind === 'repeat-rule')
const repeatChoices = computed(() => Object.fromEntries(Object.entries(REPEAT_LABELS).filter(([value]) => (!editingRule.value || value !== 'none') && (calendarMode.value !== 'lunar' || value === 'none' || value === 'yearly'))))
const name = ref('')
const date = ref('')
const calendarMode = ref('solar')
const lunarYear = ref(2026), lunarMonth = ref(1), lunarDay = ref(1), lunarLeap = ref(false)
const lunarInput = computed(()=>({year:Number(lunarYear.value),month:Number(lunarMonth.value),day:Number(lunarDay.value),leap:lunarLeap.value}))
const convertedDate = computed(()=>calendarMode.value==='lunar'?lunarToSolar(lunarInput.value):date.value)
function setLunar(value){
  if(!value)return
  lunarYear.value=value.year; lunarMonth.value=value.month; lunarDay.value=value.day; lunarLeap.value=value.leap
}
function changeCalendar(){
  if(calendarMode.value==='lunar'){
    setLunar(solarToLunar(date.value)||solarToLunar(dateKey(props.nowMs)))
    if(!['none','yearly'].includes(repeat.value))repeat.value=editingRule.value?'yearly':'none'
  }else{
    date.value=lunarToSolar(lunarInput.value)||date.value
  }
}
const time = ref('09:00')
const endTime = ref('')
const endDate = ref('')
const allDay = ref(false)
const repeat = ref('none')
const weekdays = ref([])
const skipHolidays = ref(false)
const dayChoices = [{value:1,label:'월'},{value:2,label:'화'},{value:3,label:'수'},{value:4,label:'목'},{value:5,label:'금'},{value:6,label:'토'},{value:0,label:'일'}]
const repeatUntil = ref('')
const endMode = ref('date')
const original = ref(null)
const retryAfter = ref(0)
const calendarSchedules = computed(() => schedules.value.filter(x => !x.archived && (expiresAt(x) > props.nowMs || !!x.endDate)))
const lifecycleAt = computed(() => nextLifecycleAt(schedules.value, rules.value))
const maxDate = computed(() => maxScheduleDate(props.nowMs))

async function load() {
  busy.value = true
  error.value = ''
  try {
    let before=0
    try{before=Number(localStorage.getItem(lastSeenKey))}catch{}
    const now=props.nowMs
    const result=await maintainSchedules(now)
    applyResult(result); ready.value=true
    playChanges(result.previousSchedules,result.schedules,before,now)
    remember(now)
  }
  catch { error.value = '일정 저장소를 불러오지 못했습니다.' }
  finally { busy.value = false }
}
onMounted(load)
watch(() => props.nowMs, async now => {
  if (!ready.value || busy.value) return
  if(now<retryAfter.value || now<lifecycleAt.value){ if(Math.floor(now/60000)!==Math.floor(lastRemembered/60000))remember(now); return }
  busy.value = true
  try { applyResult(await maintainSchedules(now)); retryAfter.value = 0; remember(now) }
  catch { error.value = '일정 자동 정리를 완료하지 못했습니다.'; retryAfter.value = now + 30000 }
  finally { busy.value = false }
})

async function syncSchedules(){
  if(!props.account || !ready.value || busy.value || formOpen.value || syncChecking.value || !['idle','receive'].includes(syncState.value))return
  if(syncState.value==='receive'&&!window.confirm('이 기기의 기존 일정을 모두 덮어쓸까요?'))return
  busy.value=true;error.value='';backupMessage.value=''
  transferAction.value=syncState.value==='receive'?'자료 받는 중…':'동기화 보내는 중…'
  const post=body=>props.syncApi(syncPath,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
  try{
    if(syncState.value==='receive'){
      const data=await post({action:'receive'})
      const records=parseScheduleBackup(data.payload)
      applyResult(await maintainSchedules(props.nowMs,{type:'replace-sync',records}))
      await post({action:'ack',id:data.id})
      backupMessage.value='동기화 완료'
    }else{
      const result=await maintainSchedules(props.nowMs)
      applyResult(result)
      await post({action:'send',payload:makeScheduleBackup([...result.schedules,...result.rules],props.nowMs)})
      backupMessage.value='다른 기기에서 1시간 이내에 동기화 받기를 눌러 주세요.'
    }
  }catch{error.value='동기화를 완료하지 못했습니다. 다시 시도해 주세요.'}
  finally{transferAction.value='';busy.value=false;await refreshSync()}
}
watch(addingInSheet, open => {
  if (open) addDialog.value.showModal()
  else addDialog.value.close()
}, { flush: 'post' })
watch([formOpen, editing, backupMessage, error], () => {
  if (addingInSheet.value) {
    if (error.value) addDialog.value.querySelector('[role="alert"]')?.scrollIntoView({ block: 'nearest' })
    return
  }
  if (mobile.value && (formOpen.value || backupMessage.value || error.value)) {
    formSection.value?.scrollIntoView({ block: 'start' })
  }
}, { flush: 'post' })
function startNew() {
  backupMessage.value = ''
  editing.value = ''
  name.value = ''
  date.value = dateKey(props.nowMs)
  calendarMode.value = 'solar'
  setLunar(solarToLunar(date.value))
  time.value = '09:00'
  endTime.value = ''
  endDate.value = ''
  allDay.value = false
  repeat.value = 'none'
  weekdays.value = []
  skipHolidays.value = false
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
  calendarMode.value = item.lunar ? 'lunar' : 'solar'
  setLunar(item.lunar || solarToLunar(item.date))
  time.value = item.time
  endTime.value = item.endTime || ''
  endDate.value = item.endDate || ''
  allDay.value = item.allDay
  repeat.value = 'none'
  weekdays.value = []
  skipHolidays.value = false
  repeatUntil.value = ''
  endMode.value = repeatUntil.value ? 'date' : 'forever'
  original.value = { ...item }
  error.value = ''
  formOpen.value = true
}
async function editRepeat(rule) {
  editing.value = rule.id
  original.value = { ...rule, weekdays: rule.weekdays ? [...rule.weekdays] : undefined }
  name.value = rule.name
  date.value = rule.date
  calendarMode.value = rule.lunar ? 'lunar' : 'solar'
  setLunar(rule.lunar || solarToLunar(rule.date))
  time.value = rule.time
  endTime.value = rule.endTime || ''
  endDate.value = rule.endDate || ''
  allDay.value = rule.allDay
  repeat.value = rule.repeat
  weekdays.value = [...(rule.weekdays || [])]
  skipHolidays.value = rule.skipHolidays === true
  repeatUntil.value = rule.repeatUntil || ''
  endMode.value = repeatUntil.value ? 'date' : 'forever'
  error.value = ''
  formOpen.value = true
  await nextTick()
  formSection.value?.scrollIntoView({ block: 'start' })
}
function cancel() { formOpen.value = false; editing.value = ''; original.value = null; error.value = '' }
async function submit() {
  if (!ready.value || busy.value) return
  error.value = ''
  let item
  try {
    if (repeat.value !== 'none' && endMode.value === 'date' && !repeatUntil.value) throw Error('반복 종료일을 선택해 주세요.')
    item = normalizeSchedule({ id: editing.value || crypto.randomUUID(), name: name.value, date: convertedDate.value || date.value, lunar: calendarMode.value === 'lunar' ? lunarInput.value : null, time: time.value, endTime: allDay.value ? '' : endTime.value, endDate: endDate.value || undefined, allDay: allDay.value, repeat: repeat.value, weekdays: weekdays.value, skipHolidays: skipHolidays.value, repeatUntil: endMode.value === 'date' ? repeatUntil.value : '', anchorDate: original.value?.date === date.value && original.value?.repeat === repeat.value ? original.value.anchorDate : date.value })
    if ((item.endDate || item.date) > maxDate.value) throw Error('달력 조회 범위 안의 날짜를 선택해 주세요.')
  } catch (e) { error.value = e.message; return }
  busy.value = true
  try {
    applyResult(await maintainSchedules(props.nowMs, { type: editingRule.value ? 'edit-repeat' : 'save', id: item.id, item, expected: original.value }))
    cancel()
  } catch (e) { error.value = e.message || '일정을 저장하지 못했습니다. 다시 시도해 주세요.' }
  finally { busy.value = false }
}
async function remove(item) {
  if (!ready.value || busy.value || !window.confirm('이 일정을 삭제할까요?')) return
  busy.value = true
  error.value = ''
  try {
    applyResult(await maintainSchedules(props.nowMs, { type: 'delete', id: item.id, expected: item }))
    if (editing.value === item.id) cancel()
  } catch { error.value = '일정을 삭제하지 못했습니다.' }
  finally { busy.value = false }
}
async function stopRepeat(rule) {
  if (!ready.value || busy.value || !window.confirm('반복 설정을 삭제할까요? 이미 등록된 일정은 유지됩니다.')) return
  busy.value = true
  error.value = ''
  try {
    applyResult(await maintainSchedules(props.nowMs, { type: 'stop-repeat', id: rule.id, expected: rule }))
    if (editing.value === rule.id) cancel()
  }
  catch (e) { error.value = e.message || '반복 설정을 삭제하지 못했습니다.'; await nextTick(); formSection.value?.scrollIntoView({ block: 'start' }) }
  finally { busy.value = false }
}
</script>

<template>
  <section v-if="!mobile" class="next-schedule" aria-label="다음 일정">
    <h2>{{ next?.state === 'active' ? '진행 중인 일정' : '다음 일정' }}</h2>
    <Transition name="next" mode="out-in">
      <ScheduleCard v-if="next" :key="next.key" :item="next" />
      <p v-else key="empty">{{ ready ? '다가오는 일정이 없습니다.' : '일정 확인 중…' }}</p>
    </Transition>
    <Transition name="next">
      <div v-if="replay.length" class="replay" aria-label="접속 후 일정 갱신">
        <div v-for="(change,index) in replay" :key="change.key" :class="['replay-line',change.kind]" :style="{animationDelay:index*100+'ms'}"><span>{{ change.name }}</span><small>{{ change.label }}</small></div>
      </div>
    </Transition>
  </section>
  <div class="schedule-columns">
    <div v-if="!mobile" class="calendar-column">
      <MonthCalendar :now-ms="nowMs" :schedules="calendarSchedules" />
    </div>
    <div class="schedule-column">
  <dialog id="schedule-add-sheet" ref="addDialog" class="calendar-sheet add-sheet" aria-label="일정 추가"
    @cancel.prevent="!busy && cancel()" @click.self="!busy && cancel()">
    <header>
      <h2>일정 추가</h2>
      <button type="button" autofocus aria-label="일정 추가 닫기" :disabled="busy" @click="cancel">×</button>
    </header>
  </dialog>
  <section ref="formSection" class="schedule-form" aria-label="개인 일정 추가">
    <button v-if="!ready" type="button" class="schedule-button" :disabled="busy" @click="load">{{ busy ? '일정 불러오는 중…' : '일정 다시 불러오기' }}</button>
    <div v-else-if="!formOpen" v-show="!mobile" class="schedule-tools">
      <button type="button" class="schedule-button" :disabled="busy" @click="startNew">+ 일정 추가</button>
      <button type="button" class="schedule-button" :disabled="syncDisabled" @click="syncClick">{{ syncLabel }}</button>
    </div>
    <Teleport v-else to="#schedule-add-sheet" :disabled="!addingInSheet">
    <form @submit.prevent="submit">
      <h2 v-if="!addingInSheet">{{ editingRule ? '반복 설정 수정' : editing ? '일정 수정' : '일정 추가' }}</h2>
      <label>일정 이름<input v-model="name" required maxlength="100" placeholder="일정 이름" :disabled="busy" /></label>
      <label>달력 기준<select v-model="calendarMode" @change="changeCalendar" :disabled="busy"><option value="solar">양력</option><option value="lunar">음력</option></select></label>
      <label v-if="calendarMode === 'solar'">{{ editingRule ? '반복 시작일' : '일정 날짜' }}<input v-model="date" type="date" required :max="maxDate" :disabled="busy" /></label>
      <template v-else>
        <div class="lunar-input">
          <label>음력 연도<input v-model.number="lunarYear" type="number" :min="LUNAR_MIN_YEAR" :max="LUNAR_MAX_YEAR" required :disabled="busy" /></label>
          <label>월<select v-model.number="lunarMonth" :disabled="busy"><option v-for="m in 12" :key="m" :value="m">{{ m }}</option></select></label>
          <label>일<select v-model.number="lunarDay" :disabled="busy"><option v-for="d in 30" :key="d" :value="d">{{ d }}</option></select></label>
        </div>
        <label class="all-day"><input v-model="lunarLeap" type="checkbox" :disabled="busy" /> 윤달</label>
        <small class="holiday-hint">{{ convertedDate ? '양력 ' + convertedDate.replaceAll('-', '.') : '존재하지 않거나 지원하지 않는 음력 날짜입니다.' }}</small>
      </template>
      <label class="all-day"><input v-model="allDay" type="checkbox" :disabled="busy" /> 종일 일정</label>
      <label v-if="!allDay">시작 시간<input v-model="time" type="time" required :disabled="busy" /></label>
      <label>종료 날짜 (선택, 기본 시작일)<input v-model="endDate" type="date" :min="convertedDate" :max="maxDate" :disabled="busy" /></label>
      <label v-if="!allDay">종료 시간 (선택)<input v-model="endTime" type="time" :required="!!endDate" :disabled="busy" /></label>
      <small v-if="!allDay" class="holiday-hint">일정 시작 전에 종료 시간을 미리 설정할 수 있습니다. 종료 날짜와 시간은 시작 시점보다 늦어야 합니다.</small>
      <label v-if="!editing || editingRule">반복 설정<select v-model="repeat" :disabled="busy"><option v-for="(label, value) in repeatChoices" :key="value" :value="value">{{ label }}</option></select></label>
      <template v-if="(!editing || editingRule) && repeat !== 'none'">
        <fieldset v-if="repeat === 'days'" class="weekday-picker">
          <legend>반복 요일</legend>
          <div class="weekday-options"><label v-for="day in dayChoices" :key="day.value"><input v-model="weekdays" type="checkbox" :value="day.value" :disabled="busy" /><span>{{ day.label }}</span></label></div>
        </fieldset>
        <label class="all-day"><input v-model="skipHolidays" type="checkbox" :disabled="busy" /> 공휴일 제외</label>
        <small v-if="skipHolidays" class="holiday-hint">등록된 공휴일·대체공휴일 기준으로 제외합니다.</small>
        <label>반복 종료<select v-model="endMode" :disabled="busy"><option value="date">종료일 지정</option><option value="forever">무기한 반복</option></select></label>
        <label v-if="endMode === 'date'">반복 종료일(양력)<input v-model="repeatUntil" type="date" required :min="convertedDate || undefined" :disabled="busy" /></label>
      </template>
      <small v-if="calendarMode === 'lunar' && repeat === 'yearly'" class="holiday-hint">윤달이 없는 해는 평달, 음력 30일이 없는 해는 29일로 적용합니다. 양력 2050년까지 지원합니다.</small>
      <small v-if="editingRule" class="holiday-hint">이미 생성된 개별 일정은 유지하며, 현재 날짜부터 7일 후까지의 생성 구간 이후에 변경 사항을 적용합니다.</small>
      <p v-if="addingInSheet && error" role="alert">{{ error }}</p>
      <div class="form-actions">
        <button type="button" class="schedule-button" :disabled="busy" @click="cancel">취소</button>
        <button type="submit" class="schedule-button primary" :disabled="busy">{{ editing ? '수정' : '일정 추가' }}</button>
      </div>
    </form>
    </Teleport>
    <div v-if="account && !formOpen" class="sync-account"><span>{{ account }}</span><button type="button" :disabled="busy || loginBusy" @click="logout">로그아웃</button></div>
    <p v-if="loginError && !formOpen" role="alert">{{ loginError }}</p>
    <p v-if="error && !addingInSheet" role="alert">{{ error }}</p>
    <p v-else-if="backupMessage && !formOpen" class="backup-message" role="status">{{ backupMessage }}</p>
  </section>
  <HolidayCountdown :cards="mobile" :now-ms="nowMs" :schedules="schedules" :busy="busy || !ready" @edit="edit" @remove="remove" />
    </div>
    <div class="repeat-column">
  <section class="schedule-form repeat-rules" :class="{ 'repeat-empty': !rules.length }" aria-label="반복 설정">
    <h2>반복 설정</h2>
    <p v-if="!rules.length" class="repeat-empty-note">등록된 반복 일정이 없습니다.</p>
    <div v-for="rule in rules" :key="rule.id" class="repeat-rule">
      <div class="rule-info">
        <strong>{{ rule.name }}</strong>
        <small>{{ rule.repeat === 'days' ? dayChoices.filter(day => rule.weekdays?.includes(day.value)).map(day => day.label).join('·') : REPEAT_LABELS[rule.repeat] }}{{ rule.lunar ? ' · ' + lunarLabel(rule.lunar) : '' }}{{ rule.skipHolidays ? ' · 공휴일 제외' : '' }} · {{ rule.allDay ? '종일' : rule.time + (rule.endTime ? ' ~ ' + rule.endTime : '') }} · {{ rule.repeatUntil ? rule.repeatUntil.replaceAll('-', '.') + '까지' : '무기한' }}</small>
      </div>
      <div class="rule-actions">
        <button type="button" :disabled="busy || !ready" aria-label="반복 설정 수정" title="반복 설정 수정" @click="editRepeat(rule)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 16v4h4L20 8l-4-4zM14 6l4 4"/></svg></button>
        <button type="button" :disabled="busy || !ready" aria-label="반복 설정 삭제" title="반복 설정 삭제" @click="stopRepeat(rule)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7M14 10v7"/></svg></button>
      </div>
    </div>
  </section>
    </div>
  </div>
  <template v-if="mobile">
    <nav class="mobile-menu" aria-label="일정 메뉴">
      <button type="button" aria-haspopup="dialog" @click="calendarSheet.showModal(); calendarOpen = true">
        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18M8 15h2m4 0h2"/></svg>
        달력보기
      </button>
      <button type="button" aria-haspopup="dialog" :disabled="!ready || busy || formOpen" @click="startNew">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v10M7 12h10"/></svg>
        일정추가
      </button>
      <button type="button" :disabled="syncDisabled" @click="syncClick">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 7H4m4-4L4 7l4 4M4 17h16m-4-4 4 4-4 4"/></svg>
        {{ syncLabel }}
      </button>
    </nav>
    <dialog ref="calendarSheet" class="calendar-sheet" aria-label="월간 일정" @click.self="calendarSheet.close()" @close="calendarOpen = false">
      <div class="sheet-content">
        <header><h2>월간 일정</h2><button type="button" autofocus aria-label="달력 닫기" @click="calendarSheet.close()">×</button></header>
        <MonthCalendar v-if="calendarOpen" full-month :now-ms="nowMs" :schedules="calendarSchedules" />
      </div>
    </dialog>
  </template>
</template>

<style scoped>
.repeat-empty { display:none; }
@media (min-width: 1100px) {
  .next-schedule { max-width:none; }
  .schedule-columns { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); align-items:start; padding:20px 12px 0; gap:12px; }
  .calendar-column,.schedule-column,.repeat-column { min-width:0; }
  .calendar-column :deep(.month-calendar) { max-width:none; padding:0; }
  .schedule-column .schedule-form,.repeat-column .schedule-form { max-width:none; padding:0 0 20px; }
  .schedule-column :deep(.holiday-countdown) { max-width:none; padding:0 0 24px; }
  .repeat-empty { display:block; }
  .repeat-empty-note { color:#b7c9d6; }
}
.schedule-form { max-width: 600px; margin: 0 auto; padding: 0 12px 20px; }
form { display: grid; gap: 12px; border: 1px solid #ffffff20; border-radius: 8px; padding: 12px; }
h2 { font-size: 15px; margin: 0; }
label { display: grid; gap: 5px; font-size: 13px; color: #b7c9d6; min-width: 0; }
label input:not([type=checkbox]), label select { min-width: 0; width: 100%; min-height: 40px; padding: 8px; border: 1px solid #ffffff20; border-radius: 6px; background: #111e2b; color: #f3f6ff; font: inherit; }
.all-day { display: flex; align-items: center; }
.lunar-input { display:grid; grid-template-columns: 1.5fr 1fr 1fr; gap:8px; }
.weekday-picker { min-width:0; margin:0; padding:0; border:0; }
.weekday-picker legend { font-size:13px; color:#b7c9d6; margin-bottom:6px; }
.weekday-options { display:grid; grid-template-columns:repeat(7,minmax(0,1fr)); gap:4px; }
.weekday-options label { position:relative; display:grid; min-width:0; }
.weekday-options input { position:absolute; opacity:0; width:100%; height:100%; margin:0; cursor:pointer; }
.weekday-options span { display:grid; place-items:center; min-height:40px; border:1px solid #ffffff20; border-radius:6px; background:#ffffff08; }
.weekday-options input:checked + span { background:#245b60; border-color:#83d9d0; color:#f3f6ff; }
.weekday-options input:focus-visible + span { outline:2px solid #adf7ed; outline-offset:2px; }
.weekday-options input:disabled + span { opacity:.5; }
.holiday-hint { color:#b7c9d6; font-size:12px; }
.schedule-tools { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:6px; }
.schedule-tools button { min-width:0; font-size:13px; white-space:nowrap; }
.backup-message { color:#83d9d0; }
.sync-account { display:flex; align-items:center; justify-content:space-between; gap:8px; margin-top:8px; font-size:12px; color:#b7c9d6; }
.sync-account span { min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.sync-account button { flex-shrink:0; border:0; background:transparent; color:#83d9d0; padding:8px; cursor:pointer; }
.schedule-button { width: 100%; min-height: 44px; border: 1px solid #ffffff20; border-radius: 8px; background: #ffffff08; color: inherit; cursor: pointer; }
.schedule-button:disabled { opacity: .5; cursor: default; }
.primary { background: #245b60; }
.form-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
p { color: #ff9b9b; font-size: 13px; margin: 8px 0 0; }
.repeat-rule { display: flex; justify-content: space-between; gap: 8px; align-items: center; padding: 10px 0; border-bottom: 1px solid #ffffff12; }
.rule-info { display: grid; min-width: 0; gap: 4px; overflow-wrap: anywhere; font-size: 14px; }
.rule-info small { font-size: 12px; color: #b7c9d6; }
.rule-actions { display:flex; flex-shrink:0; gap:2px; }
.repeat-rule button { width:32px; min-height:40px; border:1px solid #ffffff20; border-radius:5px; background:#ffffff08; color:inherit; display:grid; place-items:center; padding:0; }
.rule-actions svg { width:17px; height:17px; fill:none; stroke:currentColor; stroke-width:1.7; stroke-linecap:round; stroke-linejoin:round; }
@media(max-width:420px){.repeat-rule button{width:30px}}
.repeat-rule button:disabled { opacity: .5; }
.next-schedule { max-width:600px; margin:0 auto; padding:12px 12px 0; }
.next-schedule h2 { color:#c4d4df; font-size:14px; margin:0 0 5px; }
.next-enter-active,.next-leave-active { transition:opacity .25s,transform .25s; }
.next-enter-from,.next-leave-to { opacity:0; transform:translateY(4px); }
.replay { margin-top:6px; padding:4px 8px; border-left:2px solid #83d9d0; }
.replay-line { display:flex; justify-content:space-between; gap:8px; font-size:12px; padding:3px 0; animation:replay-in .4s both; }
.replay-line span { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.replay-line small { color:#83d9d0; white-space:nowrap; }
.replay-line.removed small,.replay-line.changed small { color:#ff9b9b; }
@keyframes replay-in { from { opacity:0; transform:translateY(5px); } to { opacity:1; transform:none; } }
@media(prefers-reduced-motion:reduce){.replay-line{animation:none}.next-enter-active,.next-leave-active{transition:none}}
@media (max-width: 767px) {
  .schedule-columns { padding:16px 0 calc(76px + env(safe-area-inset-bottom)); }
  .schedule-column .schedule-form { padding-bottom:0; scroll-margin-top:12px; }
  .schedule-column form { margin-bottom:20px; }
}
.mobile-menu {
  position:fixed; inset:auto 0 0; z-index:5; display:grid; grid-template-columns:repeat(3,1fr);
  padding:4px 0 calc(4px + env(safe-area-inset-bottom)); background:#0c1824;
  border-top:1px solid #83d9d033; box-shadow:0 -6px 20px #080f1844;
}
.mobile-menu button,.add-sheet header button,.sheet-content button { background:transparent; border:0; color:#d9e6ef; }
.mobile-menu button { display:grid; justify-items:center; align-content:center; gap:5px; min-height:58px; font-size:12px; }
.mobile-menu button:disabled { opacity:.4; }
.mobile-menu button:active { background:#83d9d01a; }
.mobile-menu svg { width:22px; height:22px; fill:none; stroke:#83d9d0; stroke-width:1.7; stroke-linecap:round; stroke-linejoin:round; }
.calendar-sheet {
  position:fixed; inset:auto 0 0; width:100%; max-width:none; height:min(82vh,640px); height:min(82svh,640px); max-height:none;
  margin:0; padding:0; border:0; border-radius:20px 20px 0 0;
  background:#142434; color:inherit; overflow:auto; overscroll-behavior:contain;
}
.calendar-sheet::backdrop { background:#030b14ad; }
.sheet-content { min-height:100%; padding-bottom:env(safe-area-inset-bottom); }
.add-sheet header,.sheet-content header { position:sticky; top:0; z-index:1; background:#142434; display:flex; align-items:center; justify-content:space-between; padding:6px 8px 0 16px; }
.add-sheet header button,.sheet-content button { width:44px; height:44px; font-size:26px; }
.add-sheet form { border:0; margin:0; padding:8px 16px 0; }
.add-sheet .form-actions {
  position:sticky; bottom:0; background:#142434; border-top:1px solid #ffffff12;
  padding:10px 0 calc(12px + env(safe-area-inset-bottom));
}
.add-sheet { scroll-padding:58px 0 calc(70px + env(safe-area-inset-bottom)); }
.add-sheet label input:not([type=checkbox]),.add-sheet label select { font-size:16px; }
.sheet-content :deep(.month-calendar) { padding-top:6px; }
@media (prefers-reduced-motion:no-preference) {
  .calendar-sheet[open] { animation:rise .32s ease-out; }
}
@keyframes rise { from { transform:translateY(100%); } }
</style>
