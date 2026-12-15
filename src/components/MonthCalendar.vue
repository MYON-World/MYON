<script setup>
import { computed } from 'vue'
import { monthCalendar } from '../month-calendar.mjs'
const props = defineProps({ nowMs: { type: Number, required: true } })
const calendar = computed(() => monthCalendar(props.nowMs))
const weekdays = ['일', '월', '화', '수', '목', '금', '토']
const weeks = computed(() => Array.from({length: calendar.value.cells.length / 7}, (_, i) => calendar.value.cells.slice(i * 7, i * 7 + 7)))
</script>

<template>
  <section class="month-calendar" aria-label="이번 달 달력">
    <h2>{{ calendar.year }}년 {{ calendar.month }}월</h2>
    <table :aria-label="calendar.year + '년 ' + calendar.month + '월 달력'">
      <thead><tr><th v-for="weekday in weekdays" :key="weekday" scope="col">{{ weekday }}</th></tr></thead>
      <tbody>
        <tr v-for="(week, i) in weeks" :key="i">
          <td v-for="(cell, j) in week" :key="j" :class="{ 'is-today': cell?.today }">
            <span v-if="cell" :aria-current="cell.today ? 'date' : undefined">{{ cell.day }}</span>
          </td>
        </tr>
      </tbody>
    </table>
  </section>
</template>

<style scoped>
.month-calendar { max-width: 600px; margin: 0 auto; padding: 20px 12px; }
h2 { margin: 0 0 16px; text-align: center; font-size: 18px; font-weight: 650; }
table { width: 100%; table-layout: fixed; border-collapse: collapse; }
th { font-size: 13px; font-weight: 500; color: #b7c9d6; padding: 10px 0; }
td { height: clamp(44px, 11vw, 72px); vertical-align: top; text-align: center; border: 1px solid #ffffff12; padding: 7px 0; font-size: 14px; }
th:first-child, td:first-child { color: #ff9b9b; }
th:last-child, td:last-child { color: #93bcff; }
td.is-today span { display: inline-grid; place-items: center; min-width: 28px; min-height: 28px; border-radius: 50%; background: #83d9d0; color: #111e2b; font-weight: 700; }
</style>
