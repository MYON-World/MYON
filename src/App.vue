<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { sampleClock, formatClock } from './game-clock.js'
import RionSymbol from './components/RionSymbol.vue'

const clock = ref(sampleClock())
const clockLabel = computed(() => formatClock(clock.value.nowMs))

let clockTimer
function refreshClock() {
  clock.value = sampleClock(clock.value)
}

onMounted(() => {
  clockTimer = setInterval(refreshClock, 1000)
})
onUnmounted(() => {
  clearInterval(clockTimer)
})
</script>

<template>
  <main class="rion-screen" aria-label="마이온">
    <header class="rion-header">
      <div class="rion-header-brand"><RionSymbol /><span>리온</span></div>
      <time class="standard-clock" :datetime="new Date(clock.nowMs).toISOString()" aria-label="한국 표준시">
        <span class="standard-clock-time">{{ clockLabel.time }}</span>
        <span class="standard-clock-date">{{ clockLabel.date }}</span>
      </time>
    </header>
    <section class="rion-content" aria-label="콘텐츠 영역"></section>
  </main>
</template>
