<script setup>
import { computed } from 'vue'
import { combinedSchedules, REPEAT_LABELS } from '../holiday-countdown.mjs'
const props = defineProps({ nowMs: { type: Number, required: true }, schedules: { type: Array, default: () => [] }, busy: Boolean })
defineEmits(['edit', 'remove'])
const allItems = computed(() => combinedSchedules(props.nowMs, props.schedules))
const items = computed(() => allItems.value.filter(x => x.state !== 'past'))
const pending = computed(() => allItems.value.filter(x => x.personal && x.state === 'past').sort((a,b)=>a.deletionSeconds-b.deletionSeconds))
</script>

<template>
  <section class="holiday-countdown" aria-label="일정">
    <h2>일정</h2>
    <ul v-if="items.length">
      <li v-for="item in items" :key="item.key">
        <div class="holiday-info">
          <strong>{{ item.name }}</strong>
          <time :datetime="item.date">{{ item.date.replaceAll('-', '.') }}{{ item.personal ? (item.allDay ? ' · 종일' : ' · ' + item.time) : '' }}</time>
          <small v-if="item.personal && item.repeat && item.repeat !== 'none'" class="repeat-label">{{ REPEAT_LABELS[item.repeat] }} · {{ item.repeatUntil ? item.repeatUntil.replaceAll('-', '.') + '까지' : '무기한' }}</small>
        </div>
        <div class="holiday-remaining">
          <strong>{{ item.dday === 0 ? 'D-DAY' : item.dday > 0 ? 'D-' + item.dday : 'D+' + Math.abs(item.dday) }}</strong>
          <span>{{ item.state === 'active' ? '진행 중' : item.state === 'past' ? '시간 지남' : item.remaining }}</span>
        </div>
        <div v-if="item.personal" class="personal-actions">
          <button type="button" :disabled="busy" @click="$emit('edit', item)">수정</button>
          <button type="button" :disabled="busy" @click="$emit('remove', item)">삭제</button>
        </div>
      </li>
    </ul>
    <p v-else>등록된 일정이 없습니다.</p>
    <section v-if="pending.length" class="pending-list" aria-label="삭제 예정">
      <h2>삭제 예정</h2>
      <ul>
        <li v-for="item in pending" :key="item.key">
          <div class="holiday-info">
            <strong>{{ item.name }}</strong>
            <time :datetime="item.date">{{ item.date.replaceAll('-', '.') }} · {{ item.allDay ? '종일' : item.time }}</time>
          </div>
          <div class="holiday-remaining deletion"><strong>삭제까지</strong><span>{{ item.deletionRemaining }}</span></div>
          <div class="personal-actions"><button type="button" :disabled="busy" @click="$emit('remove', item)">삭제</button></div>
        </li>
      </ul>
    </section>
  </section>
</template>

<style scoped>
.holiday-countdown { max-width: 600px; margin: 0 auto; padding: 0 12px 24px; }
h2 { margin: 0 0 8px; font-size: 15px; font-weight: 650; }
ul { list-style: none; margin: 0; padding: 0; }
li { display: grid; grid-template-columns: minmax(0,1fr) auto; gap: 8px; align-items: center; padding: 10px 0; border-bottom: 1px solid #ffffff12; }
.holiday-info, .holiday-remaining { display: grid; gap: 4px; min-width: 0; }
.holiday-info strong { font-size: 14px; overflow-wrap: anywhere; }
.holiday-remaining { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
.holiday-remaining strong { font-size: 14px; color: #83d9d0; }
time, .holiday-remaining span, p { font-size: 12px; color: #b7c9d6; }
.personal-actions { grid-column: 1 / -1; display: flex; justify-content: flex-end; gap: 6px; }
.personal-actions button { border: 1px solid #ffffff20; border-radius: 6px; background: #ffffff08; color: inherit; font-size: 12px; min-height: 36px; padding: 0 12px; cursor: pointer; }
.personal-actions button:disabled { opacity: .5; }
.pending-list { margin-top: 24px; }
.deletion strong, .deletion span { color: #ff9b9b; }
.repeat-label { font-size: 11px; color: #b7c9d6; }
</style>
