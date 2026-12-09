<script setup>
import { onMounted, onUnmounted, ref } from 'vue'

const time = ref('--:--')
const date = ref('----.--.--')
const formatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23'
})

function updateClock() {
  const parts = Object.fromEntries(
    formatter.formatToParts(new Date()).map(({ type, value }) => [type, value])
  )
  time.value = `${parts.hour}:${parts.minute}`
  date.value = `${parts.year}.${parts.month}.${parts.day}`
}

let timer = null
onMounted(() => {
  updateClock()
  timer = setInterval(updateClock, 1000)
})
onUnmounted(() => {
  if (timer !== null) clearInterval(timer)
})
</script>

<template>
  <div class="game-standard-clock" aria-label="표준시간">
    <time class="game-clock-time">{{ time }}</time>
    <time class="game-clock-date">{{ date }}</time>
  </div>
</template>
