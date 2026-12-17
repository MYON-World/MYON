<script setup>
import { computed, ref, watch, onUnmounted } from 'vue'
import { monthCalendar, clampMonthOffset, MAX_MONTH_OFFSET } from '../month-calendar.mjs'
const props = defineProps({ fullMonth: Boolean, nowMs: { type: Number, required: true }, schedules: { type: Array, default: () => [] } })
const offset = ref(0)
const changing = ref([])
let transitionTimer
watch(() => props.nowMs, (now, previous) => {
  if(props.fullMonth || offset.value !== 0 || !previous) return
  const before=monthCalendar(previous,0), after=monthCalendar(now,0)
  const dayChanged=after.cells.some((cell,i)=>cell.today!==before.cells[i]?.today)
  const isSunday=after.cells[0]?.today===true
  const changed=dayChanged&&isSunday?[0,1,2,3,4,5,6]:after.cells.flatMap((cell,i)=>cell.date!==before.cells[i]?.date?[i]:[])
  if(!changed.length)return
  clearTimeout(transitionTimer)
  changing.value=changed
  transitionTimer=setTimeout(()=>{changing.value=[]},15000)
})
onUnmounted(()=>clearTimeout(transitionTimer))
const calendar = computed(() => monthCalendar(props.nowMs, offset.value, props.fullMonth))
const baseMonth = computed(() => new Date(props.nowMs + 9*3600000).toISOString().slice(0,7))
const monthChoices = computed(() => {
  const [y,m] = baseMonth.value.split('-').map(Number)
  return Array.from({length:MAX_MONTH_OFFSET+1},(_,i)=>{
    const d=new Date(Date.UTC(y,m-1+i,1))
    return {offset:i,label:d.getUTCFullYear()+'년 '+(d.getUTCMonth()+1)+'월'}
  })
})
function move(delta) { offset.value = clampMonthOffset(offset.value + delta) }
const scheduleByDay = computed(() => {
  const grouped = {}
  const visible = new Set(calendar.value.cells.filter(c=>!c.outside).map(c=>c.date))
  for (const item of props.schedules) {
    for (const day of visible) {
      if (day >= item.date && day <= (item.endDate || item.date)) (grouped[day] ||= []).push(item)
    }
  }
  return grouped
})
const weekdays = ['일', '월', '화', '수', '목', '금', '토']
const weeks = computed(() => Array.from({length: calendar.value.cells.length / 7}, (_, i) => calendar.value.cells.slice(i * 7, i * 7 + 7)))
</script>

<template>
  <section class="month-calendar" aria-label="일정 달력">
    <div class="month-navigation">
      <button type="button" aria-label="이전 달" :disabled="offset === 0" @click="move(-1)">‹</button>
      <h2><select v-model.number="offset" aria-label="조회할 달">
        <option v-for="choice in monthChoices" :key="choice.offset" :value="choice.offset">{{ choice.label }}</option>
      </select></h2>
      <button type="button" aria-label="다음 달" :disabled="offset === MAX_MONTH_OFFSET" @click="move(1)">›</button>
      <button class="today-button" type="button" @click="offset = 0">오늘</button>
    </div>
    <p v-if="!calendar.holidayDataAvailable" class="holiday-note">일부 날짜의 공식 공휴일 자료는 아직 반영되지 않았습니다.</p>
    <table :aria-label="calendar.year + '년 ' + calendar.month + '월 달력'">
      <thead><tr><th v-for="weekday in weekdays" :key="weekday" scope="col">{{ weekday }}</th></tr></thead>
      <TransitionGroup name="week" tag="tbody">
        <tr v-for="week in weeks" :key="offset + '-' + week[0].date">
          <td v-for="(cell,index) in week" :key="index" :class="{ 'is-today': cell?.today, 'is-holiday': cell?.holiday, 'is-next-week': offset === 0 && cell.nextWeek, 'day-changing': offset === 0 && changing.includes(index) }">
            <template v-if="!cell.outside"><small v-if="cell.yearLabel" class="year-boundary">{{ cell.yearLabel }}</small>
            <span :aria-current="cell.today ? 'date' : undefined">{{ cell.label }}</span>
            <small v-if="cell.lunarText" class="lunar-date">{{ cell.lunarText }}</small>
            <small v-if="cell?.holiday" class="holiday-name">{{ cell.holiday }}</small>
            <template v-if="cell"><small v-for="item in scheduleByDay[cell.date] || []" :key="item.id" class="personal-name">{{ item.name }}</small></template></template>
          </td>
        </tr>
      </TransitionGroup>
    </table>
  </section>
</template>

<style scoped>
.month-calendar { max-width: 600px; margin: 0 auto; padding: 20px 12px; }
h2 { margin: 0; text-align: center; font-size: 18px; font-weight: 650; min-width: 0; }
.month-navigation { display: grid; grid-template-columns: 44px minmax(0,1fr) 44px 52px; align-items: center; gap: 8px; margin-bottom: 16px; }
.month-navigation button { border: 1px solid #ffffff20; border-radius: 8px; background: #ffffff08; color: inherit; min-height: 44px; font-size: 24px; cursor: pointer; }
.month-navigation button:disabled { opacity: .35; cursor: default; }
select { max-width: 100%; background: #111e2b; border: 1px solid #ffffff20; border-radius: 8px; color: inherit; font: inherit; padding: 8px; }
.month-navigation .today-button { font-size: 13px; }
.lunar-date { display:block; font-size:10px; line-height:1.2; color:#b7c9d6; white-space:nowrap; margin:2px 0; }
.year-boundary { display: block; font-size: 10px; color: #83d9d0; line-height: 1.2; margin-bottom: 2px; white-space: nowrap; }
.personal-name { display: block; font-size: 10px; line-height: 1.25; color: #83d9d0; overflow-wrap: anywhere; padding: 2px; }
.holiday-note { color: #b7c9d6; font-size: 12px; margin: 0 0 12px; }
td.is-holiday, td.is-holiday:last-child { color: #ff9b9b; }
.holiday-name { display: block; color: #ff9b9b; font-size: 10px; line-height: 1.25; overflow-wrap: anywhere; padding: 2px; }
table { width: 100%; table-layout: fixed; border-collapse: collapse; }
th { font-size: 13px; font-weight: 500; color: #b7c9d6; padding: 10px 0; }
td { height: clamp(44px, 11vw, 72px); vertical-align: top; text-align: center; border: 1px solid #ffffff12; padding: 7px 0; font-size: 14px; }
th:first-child, td:first-child { color: #ff9b9b; }
th:last-child, td:last-child { color: #93bcff; }
td.is-next-week { background: rgba(145,155,166,.13); color: #a8b2bd; }
td.is-next-week .personal-name { color: #a8b2bd; }
td.is-next-week .lunar-date { color: #9ba7b2; }
td.is-next-week.is-holiday, td.is-next-week .holiday-name { color: #bd9d9d; }
td.is-today span { display: inline-grid; place-items: center; min-width: 28px; min-height: 28px; border-radius: 50%; background: #83d9d0; color: #111e2b; font-weight: 700; }
td.is-today.is-holiday span { color: #8b1515; }
.week-enter-active, .week-leave-active { transition: opacity .35s ease, transform .35s ease; }
.week-enter-from { opacity: 0; transform: translateY(10px); }
.week-leave-to { opacity: 0; transform: translateY(-10px); }
@media (prefers-reduced-motion: reduce) { .week-enter-active,.week-leave-active { transition: none; } }

@keyframes day-roll { 0% {box-shadow:inset 0 0 0 #83d9d000;filter:brightness(1)} 20% {box-shadow:inset 0 0 24px #83d9d088;filter:brightness(1.35)} 55% {box-shadow:inset 0 0 32px #83d9d055;filter:brightness(1.15)} 100% {box-shadow:inset 0 0 0 #83d9d000;filter:brightness(1)} }
td.day-changing { animation:day-roll 15s ease-in-out both; }
td.day-changing:not(.is-next-week) { transition: background-color 15s ease, color 15s ease; }
@media(prefers-reduced-motion:reduce){td.day-changing{animation:none}}
</style>
