<script setup>
import { computed } from 'vue'
import { upcomingHolidays } from '../holiday-countdown.mjs'
const props = defineProps({ nowMs: { type: Number, required: true } })
const items = computed(() => upcomingHolidays(props.nowMs))
</script>

<template>
  <section class="holiday-countdown" aria-label="다가오는 공휴일">
    <h2>다가오는 공휴일</h2>
    <ul v-if="items.length">
      <li v-for="item in items" :key="item.date">
        <div class="holiday-info">
          <strong>{{ item.name }}</strong>
          <time :datetime="item.date">{{ item.date.replaceAll('-', '.') }}</time>
        </div>
        <div class="holiday-remaining">
          <strong>{{ item.dday === 0 ? 'D-DAY' : 'D-' + item.dday }}</strong>
          <span>{{ item.dday === 0 ? '진행 중' : item.remaining }}</span>
        </div>
      </li>
    </ul>
    <p v-else>등록된 다가오는 공휴일이 없습니다.</p>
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
</style>
