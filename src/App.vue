<script setup>
import { ref } from 'vue'
import MyonLogo from './components/MyonLogo.vue'
import { roadmap, changes } from './content.js'
import { initialNavigation, navigate } from './navigation.js'

const navigation = ref({ ...initialNavigation })

function move(action) {
  navigation.value = navigate(navigation.value, action)
}
</script>

<template>
  <main v-if="navigation.page === 'entry'" class="entry-screen">
    <div class="entry-brand">
      <MyonLogo size="large" />
      <section class="entry-prologue" aria-label="프롤로그">
        <span class="prologue-label">PROLOGUE</span>
        <p>현실 세계에서 큰 시련을 겪은 한 사람.</p>
        <p>그는 뛰어난 코딩 실력과 세상이 알지 못하는 능력으로 자신만의 세계를 만들어 그 안으로 들어갔다.</p>
        <p>평생 조용히 살아온 그가 사라졌다는 사실을 아는 사람은 아무도 없었다.</p>
      </section>
      <blockquote class="entry-declaration">“여기 주인은 나야.”</blockquote>
      <button type="button" class="start-button" @click="move('start-game')">게임 시작하기</button>
    </div>
  </main>

  <main v-else class="game-shell">
    <header class="game-header">
      <MyonLogo size="small" />
      <div class="game-header-right">
        <span class="region-label">현재 지역: {{ navigation.region === 'start' ? '시작 지역' : '개발 구역' }}</span>
        <button type="button" class="text-button" @click="move('exit-game')">시작 화면</button>
      </div>
    </header>

    <section v-if="navigation.region === 'start'" class="world-area" aria-labelledby="world-heading">
      <div class="area-header">
        <h2 id="world-heading">시작 지역</h2>
        <p>이동할 지역을 선택하세요.</p>
      </div>
      <div class="region-grid">
        <article class="region-card current-card">
          <span class="region-meta">현재 위치</span>
          <h3>시작 지역</h3>
          <p>게임의 출발 지점</p>
        </article>
        <article class="region-card">
          <span class="region-meta">이동 가능</span>
          <h3>개발 구역</h3>
          <p>공개 개발 로드맵과 변경 기록</p>
          <button type="button" class="primary-button" @click="move('visit-development')">개발 구역으로 이동</button>
        </article>
      </div>
    </section>

    <section v-else class="development-area" aria-labelledby="development-heading">
      <div class="area-header area-header-row">
        <div>
          <h2 id="development-heading">개발 구역</h2>
          <p>리온(GPT)과 함께 만드는 1인 게임. 개발 방향과 로드맵은 수시로 변경될 수 있습니다.</p>
        </div>
        <button type="button" class="secondary-button" @click="move('return-start')">시작 지역으로 이동</button>
      </div>

      <div class="development-layout">
        <section class="data-panel" aria-labelledby="roadmap-heading">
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
        <section class="data-panel" aria-labelledby="changes-heading">
          <h2 id="changes-heading">변경 기록</h2>
          <div class="changes-list">
            <div v-for="change in changes" :key="change.date + change.text" class="change-record">
              <time :datetime="change.date">{{ change.date.replaceAll('-', '.') }}</time>
              <p>{{ change.text }}</p>
            </div>
          </div>
        </section>
      </div>
    </section>
  </main>
</template>
