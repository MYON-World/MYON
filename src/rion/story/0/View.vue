<script setup>
import { ref } from 'vue'
import { seasons } from './story.js'
const props = defineProps({ openingOnly: Boolean })
const openingSeasons = seasons.filter(s=>s.number===1).map(s=>({...s,episodes:s.episodes.filter(e=>e.title)}))
const opened = ref(null), episode = ref(null)
const art = import.meta.env.BASE_URL + 'assets/myon-damaged.jpg'
function toggleSeason(n){opened.value=opened.value===n?null:n;episode.value=null}
function toggleEpisode(n){episode.value=episode.value===n?null:n}
</script>
<template>
<section class="missions">
 <article v-for="s in (props.openingOnly ? openingSeasons : seasons)" :key="s.number" class="mission story-card" :class="{'coming-soon':!s.title}">
  <span class="story-muted">시즌 {{ s.number }}</span><h3 class="story-title">{{ s.title || 'Coming Soon' }}</h3>
  <template v-if="s.title">
   <img class="story-image" :src="art" alt="망가진 마이온">
   <div class="story-summary">{{ s.summary }}</div>
   <button class="story-button" :aria-expanded="opened===s.number" @click="toggleSeason(s.number)">{{ opened===s.number?'상세보기 닫기':'상세보기' }}</button>
   <section v-if="opened===s.number" class="story-detail">
    <template v-for="e in s.episodes" :key="e.number">
     <div v-if="!e.title" class="mission episode-button coming-soon"><small>제{{ e.number }}화</small><strong>Coming Soon</strong></div>
     <template v-else>
      <button class="mission episode-button" :aria-expanded="episode===e.number" @click="toggleEpisode(e.number)"><span class="mission-row"><span><small>제{{ e.number }}화</small><strong>{{ e.title }}</strong></span><span>{{ episode===e.number?'⌃':'›' }}</span></span></button>
      <section v-if="episode===e.number" class="episode-detail">
       <div class="reader-heading"><span class="story-muted">제{{ e.number }}화</span><h3>{{ e.title }}</h3></div>
       <div class="novel-body"><p v-for="(p,i) in e.paragraphs" :key="i">{{ p }}</p></div>
       <div class="reader-end">— 제{{ e.number }}화 끝 —</div><button class="story-button" @click="toggleEpisode(e.number)">본문 닫기</button>
      </section>
     </template>
    </template>
   </section>
  </template>
 </article>
</section>
</template>