<script setup>
import { ref } from 'vue'
import MyonLogo from './components/MyonLogo.vue'
import StandardClock from './components/StandardClock.vue'
import StoryZero from './components/StoryZero.vue'

const gameStarted = ref(false)
</script>

<template>
  <main v-if="!gameStarted" class="entry-screen">
    <div class="entry-brand">
      <MyonLogo size="large" />
      <section class="entry-prologue" aria-label="프롤로그">
        <span class="prologue-label">PROLOGUE</span>
        <p>현실 세계에서 큰 시련을 겪은 한 사람.</p>
        <p>그는 뛰어난 코딩 실력과 세상이 알지 못하는 능력으로 자신만의 세계를 만들어 그 안으로 들어갔다.</p>
        <p>평생 조용히 살아온 그가 사라졌다는 사실을 아는 사람은 아무도 없었다.</p>
      </section>
      <blockquote class="entry-declaration">“여기 주인은 나야.”</blockquote>
      <button type="button" class="start-button" @click="gameStarted = true">게임 시작하기</button>
    </div>
  </main>

  <main v-else class="game-shell">
    <header class="game-header">
      <div class="game-header-brand">
        <MyonLogo size="small" />
        <span class="game-brand-name">마이온</span>
      </div>
      <StandardClock />
    </header>

    <StoryZero />
  </main>
</template>
