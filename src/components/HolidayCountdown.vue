<script setup>
import { computed, ref } from 'vue'
import { displaySchedules, mobileScheduleCards } from '../holiday-countdown.mjs'
const props=defineProps({cards:Boolean,nowMs:{type:Number,required:true},schedules:{type:Array,default:()=>[]},busy:Boolean})
defineEmits(['edit','remove'])
const expanded = ref(null)
const items = computed(() => {
  const list = props.cards ? mobileScheduleCards : displaySchedules
  return list(props.nowMs, props.schedules)
})
function dateRange(item) {
  const start = item.date.replaceAll('-', '.') + (item.allDay ? ' · 종일' : ' · ' + item.time)
  const day = item.endDate && item.endDate !== item.date ? item.endDate.replaceAll('-', '.') : ''
  const end = [day, item.endTime].filter(Boolean).join(' ')
  return end ? start + ' ~ ' + end : start
}
function counterLabel(item) {
  if (item.state === 'past') return '삭제까지'
  if (item.state === 'active') return item.endRemaining ? '종료까지' : '오늘'
  return item.ddayLabel || '시작까지'
}
</script>
<template>
  <section class="holiday-countdown" :class="{ cards }" aria-label="일정">
    <h2 v-if="!cards">일정 <small>30일 이내</small></h2>
    <TransitionGroup v-if="items.length" name="schedule" tag="ul" appear>
      <li v-for="item in items" :key="item.key" :class="{deletion:item.state==='past'}">
        <template v-if="cards">
          <component :is="item.personal ? 'button' : 'div'" class="card-line"
            :type="item.personal ? 'button' : undefined"
            :aria-expanded="item.personal ? expanded === item.key : undefined"
            @click="item.personal && (expanded = expanded === item.key ? null : item.key)">
            <span class="card-info">
              <strong>{{ item.name }}</strong>
              <time :datetime="item.date">{{ dateRange(item) }}</time>
            </span>
            <span class="counter">
              <span class="dday">{{ counterLabel(item) }}</span>
              <strong class="remaining">{{ item.state === 'past' ? item.deletionRemaining : item.state === 'active' ? item.endRemaining || '진행 중' : item.remaining }}</strong>
            </span>
            <span v-if="item.personal" aria-hidden="true" class="chevron">⌄</span>
          </component>
        </template>
        <template v-else>
        <strong class="name" :title="item.name">{{ item.name }}</strong>
        <time :datetime="item.date">{{ item.date.slice(5).replace('-','/') }}{{ item.personal&&!item.allDay?' '+item.time+(item.endTime?'~'+(item.endDate&&item.endDate!==item.date?item.endDate.slice(5).replace('-','/')+' ':'')+item.endTime:''):'' }}</time>
        <span v-if="item.ddayLabel" class="dday">{{ item.ddayLabel }}</span>
        <strong class="remaining" :title="item.state==='past'?'삭제까지 남은 시간':'일정까지 남은 시간'">{{ item.state==='past'?'삭제 '+item.deletionRemaining:item.state==='active'?((item.endTime||item.endDate)?'종료 '+item.endRemaining:'진행 중'):item.remaining }}</strong>
        </template>
        <div v-if="item.personal && (!cards || expanded === item.key)" class="actions">
          <button v-if="item.state!=='past'" type="button" :disabled="busy" aria-label="일정 수정" title="수정" @click="$emit('edit',item)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 16v4h4L20 8l-4-4zM14 6l4 4"/></svg></button>
          <button type="button" :disabled="busy" aria-label="일정 삭제" title="삭제" @click="$emit('remove',item)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7M14 10v7"/></svg></button>
        </div>
      </li>
    </TransitionGroup>
    <p v-else>30일 이내 일정이 없습니다.</p>
  </section>
</template>
<style scoped>
.holiday-countdown { max-width:600px; margin:0 auto; padding:0 12px 24px; }
h2 { margin:0 0 10px; font-size:16px; font-weight:650; }
h2 small,time,p { color:#c4d4df; font-size:12px; font-weight:400; }
ul { list-style:none; margin:0; padding:0; }
li { display:flex; align-items:center; gap:6px; min-height:49px; border-bottom:1px solid #ffffff12; }
.name { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:15px; }
time,.dday,.remaining { white-space:nowrap; font-variant-numeric:tabular-nums; }
.dday { color:#83d9d0; font-size:12px; font-weight:600; }
.remaining { color:#83d9d0; font-size:15px; font-weight:700; }
.deletion .remaining { color:#ff9b9b; }
.actions { display:flex; flex-shrink:0; gap:2px; }
.actions button { width:32px; min-height:40px; border:1px solid #ffffff20; border-radius:5px; background:#ffffff08; color:inherit; display:grid; place-items:center; padding:0; }
.actions button:disabled { opacity:.5; }
svg { width:17px; height:17px; fill:none; stroke:currentColor; stroke-width:1.7; stroke-linecap:round; stroke-linejoin:round; }
.schedule-enter-active,.schedule-leave-active,.schedule-move { transition:opacity .35s,transform .35s; }
.schedule-enter-from,.schedule-leave-to { opacity:0; transform:translateY(5px); }
@media(max-width:420px){li{gap:4px}.actions button{width:30px}}
@media(prefers-reduced-motion:reduce){.schedule-enter-active,.schedule-leave-active,.schedule-move{transition:none}}
.cards ul { display:grid; gap:6px; }
.cards li { display:block; border:1px solid #83d9d044; border-radius:8px; }
.cards li.deletion { border-color:#ff9b9b44; }
.card-line { display:flex; align-items:center; width:100%; gap:8px; padding:8px 10px; color:inherit; text-align:left; border:0; background:none; font:inherit; }
.card-info,.counter { display:grid; gap:2px; }
.card-info { flex:1; min-width:0; font-size:17px; overflow-wrap:anywhere; }
.card-info strong { overflow:hidden; white-space:nowrap; text-overflow:ellipsis; }
[aria-expanded="true"] .card-info strong,.card-info time { white-space:normal; }
.counter { justify-items:end; }
.cards .remaining { font-size:clamp(16px,4.7vw,19px); }
.cards .deletion .dday { color:#ff9b9b; }
.chevron { color:#b7c9d6; line-height:1; }
[aria-expanded="true"] .chevron { transform:rotate(180deg); }
.cards .actions { justify-content:flex-end; gap:6px; border-top:1px solid #ffffff12; }
.cards .actions button { width:44px; min-height:44px; border:0; background:transparent; color:#b7c9d6; }
.cards .actions button:active { background:#ffffff15; }
</style>
