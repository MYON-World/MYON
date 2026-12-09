<script setup>
import { ref } from 'vue'
import RionSymbol from './components/RionSymbol.vue'
import { isMobileDevice, enterMobileFullscreen, leaveGameFullscreen } from './fullscreen.js'

const appOpened = ref(false)
let fullscreenRequest = Promise.resolve(false)

function openRion() {
  appOpened.value = true
  fullscreenRequest = enterMobileFullscreen(document, isMobileDevice(navigator))
}

function goHome() {
  appOpened.value = false
  void leaveGameFullscreen(document, fullscreenRequest)
}
</script>

<template>
  <main class="entry-screen" :class="{ 'app-open': appOpened }">
    <section v-if="!appOpened" class="rion-home" aria-label="마이온 시작 화면">
      <button class="rion-app" type="button" @click="openRion" aria-label="리온 앱 실행">
        <RionSymbol />
        <span class="app-label">리온</span>
      </button>
    </section>
    <section v-else class="rion-screen" aria-label="리온 앱 화면">
      <header class="rion-header">
        <div class="rion-header-brand"><RionSymbol /><span>리온</span></div>
        <button class="home-control" type="button" @click="goHome" aria-label="홈 화면으로 돌아가기">홈</button>
      </header>
    </section>
  </main>
</template>
