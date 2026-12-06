<script setup>
import StartScreen from './components/StartScreen.vue'
import TopBar from './components/TopBar.vue'
import IdleView from './content/idle/IdleView.vue'
import BottomBar from './components/BottomBar.vue'
import Dialogue from './components/Dialogue.vue'
</script>
<template>
<StartScreen />
<main id="world" class="world" hidden>
  <TopBar />

  <div id="rion-global-offers" class="missions" hidden></div>
  <section id="rion-menu-panel" class="missions" aria-label="리온" hidden></section>
  <section id="rion-detail-panel" aria-label="리온 상세" hidden></section>
  <IdleView />
  <section id="management-panel" class="management-content" aria-label="경영" hidden>
    <article id="rank-card" class="mission" hidden><div class="mg-rank"><span class="mission-name">순위</span><span id="rank-delta"></span><span id="rank-value" class="mg-value">1,000위</span></div></article>
  </section>
</main>
<BottomBar />
<Dialogue />
</template>
