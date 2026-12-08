<script setup>
import { roadmap, changes } from './content.js'
</script>

<template>
  <main>
    <header>
      <h1>MYON</h1>
      <p class="subtitle">리온(GPT)과 함께 만드는 1인 게임.</p>
      <p class="notice">개발 과정은 공개되며, 개발 방향과 로드맵은 수시로 변경될 수 있습니다.</p>
    </header>
    <hr>
    <section aria-labelledby="roadmap-title">
      <h2 id="roadmap-title">개발 로드맵</h2>
      <ol>
        <li v-for="(step, index) in roadmap" :key="step.key">
          <span class="number">{{ String(index + 1).padStart(2, '0') }}</span>
          <div>
            <div class="step-top">
              <h3>{{ step.title }}</h3>
              <span class="status" :class="{ active: step.status === '진행 중' }">{{ step.status }}</span>
            </div>
          </div>
        </li>
      </ol>
    </section>
    <section class="history" aria-labelledby="history-title">
      <h2 id="history-title">변경 기록</h2>
      <div v-for="change in changes" :key="change.date + change.text" class="record">
        <time :datetime="change.date">{{ change.date.replaceAll('-', '.') }}</time>
        <p>{{ change.text }}</p>
      </div>
    </section>
    <footer>
      <a href="https://github.com/MYON-World/MYON">GitHub 저장소</a>
      <a href="https://github.com/MYON-World/MYON/commits/main/">변경 이력</a>
    </footer>
  </main>
</template>
