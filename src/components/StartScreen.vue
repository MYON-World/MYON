<script setup>
const devPage = import.meta.env.BASE_URL + 'dev/'
</script>
<template>
<main id="home" class="screen">
  <section class="intro" aria-labelledby="game-title">
    <svg class="symbol ui0-only" viewBox="0 0 80 80" fill="none" aria-hidden="true">
      <path d="M40 4 72 22v36L40 76 8 58V22L40 4Z" stroke="currentColor" stroke-width="1.6"/>
      <path d="m8 22 32 19 32-19M40 41v35M24 13l32 19v19" stroke="currentColor" stroke-width="1.6"/>
      <circle cx="40" cy="41" r="3" fill="currentColor"/>
    </svg>
    <svg viewBox="0 0 80 80" fill="none" aria-hidden="true" class="symbol ui1-only"><g stroke="currentColor" stroke-width="1.6"><path d="M40 4 72 22v36L56 67M47 72 40 76 8 58V22L40 4Z"/><path d="M8 22 35 38M44 39 72 22M40 45V58M40 65V76M24 13 56 32V51"/><path d="M35 38 43 34 38 47 46 54 40 65" opacity=".5"/></g></svg>
    <h1 id="game-title">MYON</h1>
    <p class="subtitle ui0-only">새로운 시작</p><p class="subtitle ui1-only">거대한 서막</p><p class="broken ui1-only">망가진 마이온</p>
    <button id="start" class="start" type="button">게임 시작</button>
    <a :href="devPage" class="start dev-start">개발페이지</a>
  </section>
</main>
</template>

<style scoped>
.dev-start{display:block;text-decoration:none;text-align:center;margin-top:10px;box-sizing:border-box}
</style>
