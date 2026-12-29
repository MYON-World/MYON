<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { missionProgress } from '../game-freight.js'
import { transactGame } from '../game-storage.js'
const props = defineProps({ nowMs: { type:Number, required:true }, clockReady:Boolean })
const state = ref(null)
const busy = ref(false)
const error = ref('')
let disposed = false
const number = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 2 })
const km = value => number.format(value / 1000) + ' km'
const weight = value => value >= 1000 ? number.format(value / 1000) + ' t' : number.format(value) + ' kg'
function duration(ms) {
  const sec = Math.max(0, Math.ceil(ms / 1000))
  const hours = Math.floor(sec / 3600), minutes = Math.floor(sec % 3600 / 60), seconds = sec % 60
  return [hours ? hours + '시간' : '', minutes ? minutes + '분' : '', seconds || !hours && !minutes ? seconds + '초' : ''].filter(Boolean).join(' ')
}
const progress = computed(() => missionProgress(state.value?.active, props.clockReady ? props.nowMs : null))
async function update(type='load', missionId=null) {
  if (busy.value || disposed || (type==='accept' && !props.clockReady)) return
  busy.value = true; error.value = ''
  try {
    const saved = await transactGame({ type, missionId, nowMs: props.clockReady ? props.nowMs : null })
    if (!disposed) state.value = saved
  } catch {
    if (!disposed) error.value = '게임 저장소를 확인하지 못했습니다. 다시 시도해 주세요.'
  } finally { if (!disposed) busy.value = false }
}
function onVisible() { if (!document.hidden) void update() }
onMounted(() => { void update(); document.addEventListener('visibilitychange', onVisible) })
onUnmounted(() => { disposed = true; document.removeEventListener('visibilitychange', onVisible) })
watch([() => props.nowMs, () => props.clockReady], () => {
  if (props.clockReady && state.value?.active && props.nowMs >= state.value.active.endsAtMs && !busy.value && !error.value) void update()
})
</script>

<template>
  <section class="freight-game" aria-label="도로 화물 운송">
    <header class="game-title"><h1>도로 화물 운송</h1><span class="dev-tag">개발 중</span></header>
    <p v-if="error" class="game-notice" role="alert">{{ error }} <button type="button" @click="update()">다시 시도</button></p>
    <p v-if="!state && !error" class="game-notice" role="status">게임 데이터 불러오는 중…</p>
    <template v-if="state">
      <section class="game-section" aria-label="운송 실적">
        <h2>운송 실적</h2>
        <dl class="game-stats">
          <div><dt>완료</dt><dd>{{ number.format(state.completedCount) }}건</dd></div>
          <div><dt>누적 거리</dt><dd>{{ km(state.totalDistanceM) }}</dd></div>
          <div><dt>누적 물량</dt><dd>{{ weight(state.totalWeightKg) }}</dd></div>
        </dl>
      </section>
      <section class="game-section" aria-label="진행 중인 임무">
        <h2>진행 중인 임무</h2>
        <article v-if="state.active" class="active-mission">
          <div class="mission-line"><strong>{{ state.active.cargo }}</strong><span class="mission-running">운송 중</span></div>
          <div class="mission-info">{{ weight(state.active.weightKg) }} · {{ km(state.active.distanceM) }}</div>
          <progress :value="progress.percent" max="100" aria-label="운송 진행률"></progress>
          <div class="mission-line mission-info"><span>{{ clockReady ? duration(progress.remainingMs) + ' 남음' : '서버 시간 확인 중' }}</span><span>{{ progress.percent }}%</span></div>
        </article>
        <p v-else class="game-empty">{{ state.lastCompleted ? state.lastCompleted.cargo + ' 운송 완료' : '진행 중인 임무 없음' }}</p>
      </section>
      <section class="game-section" aria-label="신규 개인 임무">
        <h2>신규 임무 <small>개인</small></h2>
        <article v-for="mission in state.offers" :key="mission.id" class="mission-card">
          <div><strong>{{ mission.cargo }}</strong><div class="mission-info">{{ weight(mission.weightKg) }} · {{ km(mission.distanceM) }} · {{ duration(mission.durationMs) }}</div></div>
          <button type="button" :disabled="busy || !!state.active || !clockReady" @click="update('accept',mission.id)">수락</button>
        </article>
        <p v-if="!clockReady" class="game-notice" role="status">서버 표준시간 확인 중</p>
      </section>
      <small class="save-note">이 기기에 자동 저장</small>
    </template>
  </section>
</template>

<style scoped>
.freight-game { max-width:650px; margin:auto; padding:18px 16px 26px; display:flex; flex-direction:column; gap:18px; color:#e2f5f4; }
.game-title,.mission-line { display:flex; align-items:center; justify-content:space-between; gap:8px; }
.game-title h1 { font-size:20px; font-weight:650; margin:0; }
.dev-tag { font-size:11px; line-height:1; padding:5px 8px; border:1px solid #e7bb6e66; color:#f6cf8a; border-radius:5px; white-space:nowrap; }
.game-section { border-bottom:1px solid #ffffff16; padding-bottom:14px; }
.game-section h2 { font-size:15px; margin:0 0 10px; }
.game-section h2 small { font-size:11px; color:#9fb8c5; font-weight:400; margin-left:5px; }
.game-stats { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:5px; margin:0; padding:4px 0; }
.game-stats div { min-width:0; }
.game-stats dt,.mission-info { font-size:12px; color:#b9c9d4; line-height:1.5; }
.game-stats dd { font-size:16px; font-weight:650; margin:5px 0 0; overflow-wrap:anywhere; font-variant-numeric:tabular-nums; }
.game-empty,.game-notice { font-size:13px; color:#b9c9d4; margin:8px 0; }
.mission-card,.active-mission { border:1px solid #8daebc40; background:#192c39; padding:12px; border-radius:8px; }
.mission-card { display:flex; align-items:center; justify-content:space-between; gap:10px; margin-top:7px; }
.mission-card strong,.active-mission strong { font-size:14px; font-weight:650; }
.mission-info { margin-top:4px; font-variant-numeric:tabular-nums; }
.mission-running { font-size:12px; color:#83d9d0; }
.active-mission progress { display:block; width:100%; height:8px; margin:10px 0; accent-color:#83d9d0; }
.mission-card button,.game-notice button { border:1px solid #83d9d077; border-radius:7px; min-height:38px; background:#83d9d0; color:#0e252c; padding:7px 13px; font:inherit; font-weight:650; flex-shrink:0; cursor:pointer; }
.mission-card button:disabled { opacity:.45; cursor:not-allowed; }
.save-note { font-size:11px; text-align:center; color:#91aab7; }
</style>
