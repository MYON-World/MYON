<script setup>
import { computed, onUnmounted, ref } from 'vue'
import MyonLogo from './components/MyonLogo.vue'
import StandardClock from './components/StandardClock.vue'
import FeatureLab from './components/FeatureLab.vue'
import { roadmap, changes } from './content.js'
import { initialNavigation, navigate } from './navigation.js'
import { TRAFFIC0_DURATION, initialTraffic0, departTraffic0, tickTraffic0 } from './traffic0.js'

const navigation = ref({ ...initialNavigation })
const traffic0 = ref({ ...initialTraffic0 })
const traffic0Progress = computed(() => 100 * (TRAFFIC0_DURATION - traffic0.value.remaining) / TRAFFIC0_DURATION)
let trafficTimer = null

function stopTrafficTimer() {
  if (trafficTimer !== null) {
    clearInterval(trafficTimer)
    trafficTimer = null
  }
}

function depart() {
  if (traffic0.value.phase === 'running') return
  traffic0.value = departTraffic0(traffic0.value)
  stopTrafficTimer()
  trafficTimer = setInterval(() => {
    traffic0.value = tickTraffic0(traffic0.value)
    if (traffic0.value.phase !== 'running') stopTrafficTimer()
  }, 1000)
}

function move(action) {
  navigation.value = navigate(navigation.value, action)
  if (action === 'exit-game' && navigation.value.page === 'entry') {
    stopTrafficTimer()
    traffic0.value = { ...initialTraffic0 }
  }
}

onUnmounted(stopTrafficTimer)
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
      <div class="game-header-brand">
        <MyonLogo size="small" />
        <span class="game-brand-name">마이온</span>
      </div>
      <StandardClock />
    </header>

    <section v-if="navigation.region === 'start'" class="story-zero" aria-label="스토리 0">
      <div class="story-zero-symbol" aria-hidden="true">R</div>
      <div class="story-zero-content">
        <div class="story-zero-heading">
          <span class="story-zero-stage">STORY 0</span>
          <span class="story-zero-name">리온</span>
        </div>
        <p>뭔가 이상해요. 멈춘 것 같기도 하고, 동작하는 것 같기도 하고… 체크해 봅시다.</p>
      </div>
    </section>

    <section v-if="navigation.region === 'start'" class="world-area" aria-labelledby="world-heading">
      <div class="area-header">
        <h2 id="world-heading">시작 지역</h2>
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
        <article class="region-card">
          <span class="region-meta">체험 가능</span>
          <h3>교통 0</h3>
          <p>버스 1대를 운행해 본다.</p>
          <button type="button" class="primary-button" @click="move('visit-traffic')">체험하기</button>
        </article>
      </div>
      <FeatureLab />
    </section>

    <section v-else-if="navigation.region === 'traffic'" class="traffic-area" aria-labelledby="traffic-heading">
      <div class="area-header area-header-row">
        <h2 id="traffic-heading">교통 0</h2>
        <button type="button" class="secondary-button" @click="move('return-start')">시작 지역으로 이동</button>
      </div>
      <div class="traffic-panel">
        <span class="region-meta">버스 1대</span>
        <h3>{{ traffic0.phase === 'ready' ? '운행 대기' : traffic0.phase === 'running' ? '운행 중' : '운행 완료' }}</h3>
        <div class="traffic-progress" role="progressbar" :aria-valuenow="traffic0Progress" aria-valuemin="0" aria-valuemax="100" aria-label="운행 진행률">
          <div class="traffic-progress-bar" :style="{ width: traffic0Progress + '%' }"></div>
        </div>
        <div class="traffic-details">
          <span>{{ traffic0.phase === 'complete' ? '도착' : traffic0.remaining + '초 남음' }}</span>
          <span>완료 {{ traffic0.completed }}회</span>
        </div>
        <button type="button" class="primary-button traffic-action" :disabled="traffic0.phase === 'running'" @click="depart">
          {{ traffic0.phase === 'complete' ? '다시 운행하기' : traffic0.phase === 'running' ? '운행 중…' : '운행 시작하기' }}
        </button>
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
