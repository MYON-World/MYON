<script setup>
import { onMounted, onUnmounted, ref } from 'vue'

const appOpened = ref(false)
const time = ref('')
const formatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
})
let timer
function updateClock() { time.value = formatter.format(new Date()) }
function openRion() { appOpened.value = true }
function goHome() { appOpened.value = false }
onMounted(() => {
  updateClock()
  timer = setInterval(updateClock, 1000)
})
onUnmounted(() => clearInterval(timer))
</script>

<template>
  <main class="entry-screen">
    <div class="phone-frame">
      <div class="phone-screen" :class="{ 'app-open': appOpened }">
        <div class="status-bar" aria-label="휴대폰 상태 표시">
          <time>{{ time }}</time>
          <span class="camera" aria-hidden="true"></span>
          <div class="status-icons" aria-hidden="true">
            <svg viewBox="0 0 20 16" width="19" height="15" fill="currentColor">
              <rect x="1" y="11" width="3" height="4" rx="1"/><rect x="6" y="8" width="3" height="7" rx="1"/>
              <rect x="11" y="4" width="3" height="11" rx="1"/><rect x="16" y="1" width="3" height="14" rx="1"/>
            </svg>
            <svg viewBox="0 0 26 14" width="24" height="14" fill="none">
              <rect x="1" y="2" width="21" height="10" rx="3" stroke="currentColor" stroke-width="1.3"/>
              <rect x="3.5" y="4.5" width="16" height="5" rx="1.2" fill="currentColor"/>
              <path d="M24 5v4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            </svg>
          </div>
        </div>
        <section v-if="!appOpened" class="phone-home" aria-label="휴대폰 홈 화면">
          <button class="rion-app" type="button" @click="openRion" aria-label="리온 앱 실행">
            <span class="rion-icon" aria-hidden="true">
              <svg viewBox="0 0 64 64" fill="none">
                <path d="M19 47V17h15c8 0 13 4 13 11s-5 11-13 11H19m15 0 13 10" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
                <circle cx="47" cy="14" r="3" fill="currentColor"/>
              </svg>
            </span>
            <span class="app-label">리온</span>
          </button>
        </section>
        <section v-else class="rion-screen" aria-label="리온 앱 화면">
          <header class="rion-header">리온</header>
        </section>
        <button v-if="appOpened" class="home-control" type="button" @click="goHome" aria-label="홈 화면으로 돌아가기"><span aria-hidden="true"></span></button>
        <div v-else class="home-indicator" aria-hidden="true"></div>
      </div>
    </div>
  </main>
</template>
