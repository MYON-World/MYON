<script setup>
import { roadmap, changes } from './content.js'
</script>

<template>
  <main class="page">
    <header class="site-header">
      <h1>MYON</h1>
      <p class="subtitle">리온(GPT)과 함께 만드는 1인 게임.</p>
      <p class="notice">개발 과정은 공개되며, 개발 방향과 로드맵은 수시로 변경될 수 있습니다.</p>
    </header>

    <div class="workspace">
      <section class="game-panel" aria-labelledby="game-heading">
        <div class="panel-heading">
          <h2 id="game-heading">게임 화면</h2>
          <span class="game-status">준비 중</span>
        </div>
        <div class="game-preview">
          <span class="preview-mark" aria-hidden="true">MYON</span>
          <p>게임 화면을 준비하고 있습니다.</p>
        </div>
        <div class="game-actions">
          <button type="button" disabled aria-label="게임 시작하기, 아직 이용할 수 없음">게임 시작하기</button>
        </div>
      </section>

      <aside class="development" aria-label="공개 개발 정보">
        <section class="dev-section" aria-labelledby="roadmap-heading">
          <h2 id="roadmap-heading">개발 로드맵</h2>
          <ol class="roadmap-list">
            <li v-for="(step, index) in roadmap" :key="step.key" class="roadmap-item">
              <span class="step-number">{{ String(index + 1).padStart(2, '0') }}</span>
              <div class="step-content">
                <h3>{{ step.title }}</h3>
                <span class="step-status" :class="{ 'is-active': step.status.includes('중') }">{{ step.status }}</span>
              </div>
            </li>
          </ol>
        </section>
        <section class="dev-section change-section" aria-labelledby="changes-heading">
          <h2 id="changes-heading">변경 기록</h2>
          <div v-for="change in changes" :key="change.date + change.text" class="change-record">
            <time :datetime="change.date">{{ change.date.replaceAll('-', '.') }}</time>
            <p>{{ change.text }}</p>
          </div>
        </section>
      </aside>
    </div>
  </main>
</template>
