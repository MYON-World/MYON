<script setup>
import { ref, nextTick } from 'vue'
import chapter from '../story/season-01/chapter-01.json'
import cover from '../assets/cover-myon.webp'

const screen = ref('cover')
const fontSize = ref(18)

function openChapter() {
  screen.value = 'reader'
  nextTick(() => window.scrollTo({ top: 0, behavior: 'smooth' }))
}
function returnToCover() {
  screen.value = 'cover'
  nextTick(() => window.scrollTo({ top: 0, behavior: 'smooth' }))
}
function changeFont(delta) {
  fontSize.value = Math.min(24, Math.max(16, fontSize.value + delta))
}
</script>

<template>
  <div class="app-shell">
    <header class="site-header">
      <button type="button" class="brand-button" @click="returnToCover" aria-label="마이온 표지로">
        <span class="brand-mark">◈</span><strong>MYON</strong>
      </button>
      <span class="header-label">행성 마이온의 이야기</span>
      <button type="button" class="header-link" @click="returnToCover">작품 홈</button>
    </header>

    <main v-if="screen === 'cover'" class="cover-view">
      <section class="cover-art" aria-label="붕괴 이전의 마이온 행성">
        <img :src="cover" alt="산과 강, 도시와 교통망이 이어진 발전된 행성 마이온" />
        <div class="cover-shade"></div>
        <div class="cover-copy">
          <p class="eyebrow">MYON ORIGINAL STORY</p>
          <h1>마이온</h1>
          <p class="cover-subtitle">새로운 지능의 탄생</p>
          <p class="cover-caption">한 행성의 역사는 언제나 평범한 하루에서 시작된다.</p>
        </div>
      </section>

      <section class="book-panel">
        <div class="book-meta"><span>시즌 1</span><span class="meta-dot">·</span><span>웹소설</span><span class="meta-dot">·</span><span>첫 공개 시안</span></div>
        <h2>그날, 마이온은 평온했다.</h2>
        <p class="synopsis">오래전부터 사람들이 살아온 행성 마이온. 도시와 항만, 산업과 교통이 발전한 세계의 어느 평범한 날, 작은 질문 하나가 중앙 개발센터에 남겨진다. 훗날 거대한 변화로 이어질 이야기는 아직 아무도 모르는 곳에서 시작된다.</p>
        <div class="contents">
          <p class="section-label">목차</p>
          <button type="button" class="chapter-card" @click="openChapter">
            <span class="chapter-number">01</span>
            <span class="chapter-information">
              <strong>평범했던 어느 날</strong>
              <small>시즌 1 · 제1화</small>
            </span>
            <span class="chapter-arrow" aria-hidden="true">›</span>
          </button>
        </div>
        <button type="button" class="primary-button" @click="openChapter">제1화 읽기 <span aria-hidden="true">→</span></button>
      </section>
    </main>

    <main v-else class="reader-view">
      <nav class="reader-toolbar" aria-label="독서 도구">
        <button type="button" class="text-button" @click="returnToCover">← 목차</button>
        <span>시즌 1 · 제1화</span>
        <div class="font-actions">
          <button type="button" aria-label="글자 작게" :disabled="fontSize <= 16" @click="changeFont(-1)">A−</button>
          <button type="button" aria-label="글자 크게" :disabled="fontSize >= 24" @click="changeFont(1)">A+</button>
        </div>
      </nav>
      <div class="reader-heading">
        <p class="eyebrow">MYON · 시즌 1</p>
        <h1>제1화. {{ chapter.title }}</h1>
        <p class="reader-lead">{{ chapter.description }}</p>
        <div class="reading-rule"></div>
      </div>
      <article class="novel-text" :style="{ fontSize: fontSize + 'px' }" aria-label="소설 본문">
        <template v-for="(paragraph, i) in chapter.paragraphs" :key="i">
          <div v-if="chapter.dialogues?.[i]" class="novel-dialogue">
            <span class="speaker-name">{{ chapter.dialogues[i] }}</span>
            <p class="spoken-line">{{ paragraph }}</p>
          </div>
          <p v-else>{{ paragraph }}</p>
        </template>
      </article>
      <div class="end-mark">제1화 끝</div>
      <div class="reader-bottom">
        <p>마이온의 역사는 이어집니다.</p>
        <button type="button" class="primary-button" @click="returnToCover">작품 홈으로 돌아가기 <span aria-hidden="true">↑</span></button>
      </div>
    </main>

    <footer class="site-footer">MYON · STORY ARCHIVE <span>마이온의 시작을 기록합니다.</span></footer>
  </div>
</template>
