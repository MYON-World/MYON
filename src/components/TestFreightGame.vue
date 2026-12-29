<script setup>
import { computed, ref, watch } from 'vue'
import { formatClock } from '../game-clock.js'
import { createFreightState, acceptFreight, advanceFreight, freightProgress } from '../test-freight.js'
const props = defineProps({ nowMs: { type: Number, required: true }, clockSource: { type: String, required: true }, clockReady: Boolean })
const state = ref(createFreightState())
const clock = computed(() => formatClock(props.nowMs))
const progress = computed(() => freightProgress(state.value.active, props.nowMs))
watch(() => props.nowMs, now => { state.value = advanceFreight(state.value, now) })
function accept(id) {
  if (!props.clockReady) return
  state.value = acceptFreight(advanceFreight(state.value, props.nowMs), id, props.nowMs)
}
</script>

<template>
  <section class="freight-game" aria-label="도로 화물 운송">
    <div class="freight-top">
      <div><small>도로 화물</small><h1>운송 관리</h1></div>
      <div class="freight-clock"><time>{{ clock.time }}</time><small>{{ clock.date }} · {{ clockSource }}</small></div>
    </div>
    <div class="freight-summary"><span>완료 임무</span><strong>{{ state.completed }}건</strong><span>테스트 · 저장 안 됨</span></div>
    <section class="freight-section" aria-label="진행 중인 임무">
      <h2>진행 중인 임무</h2>
      <article v-if="state.active" class="freight-active">
        <div class="freight-row"><strong>{{ state.active.origin }} → {{ state.active.destination }}</strong><span>운송 중</span></div>
        <p>{{ state.active.cargo }} · {{ progress.remaining }}초 남음</p>
        <progress :value="progress.percent" max="100" :aria-label="'운송 진행률 ' + progress.percent + '%'"></progress>
        <small>{{ progress.percent }}%</small>
      </article>
      <p v-else class="freight-empty">{{ state.lastCompleted ? state.lastCompleted.cargo + ' 운송 완료' : '진행 중인 임무가 없습니다.' }}</p>
    </section>
    <section class="freight-section" aria-label="개인 임무">
      <h2>개인 임무 <span>{{ state.offers.length }}건</span></h2>
      <article v-for="mission in state.offers" :key="mission.id" class="freight-offer">
        <div><strong>{{ mission.origin }} → {{ mission.destination }}</strong><small>{{ mission.cargo }} · {{ mission.seconds }}초</small></div>
        <button type="button" :disabled="!!state.active || !clockReady" @click="accept(mission.id)">수락</button>
      </article>
    </section>
    <nav class="freight-menu" aria-label="콘텐츠 메뉴"><button type="button" aria-current="page">화물 운송</button></nav>
  </section>
</template>

<style scoped>
.freight-game{display:flex;flex-direction:column;gap:15px;width:100%;min-width:0;color:#e2f5f4}
.freight-top,.freight-row,.freight-summary{display:flex;align-items:center;justify-content:space-between;gap:8px}
.freight-top h1{font-size:23px;margin:3px 0 0}.freight-top small{font-size:12px;color:#9fb8c5}
.freight-clock{text-align:right;white-space:nowrap}.freight-clock time{display:block;font-size:23px;font-weight:650;font-variant-numeric:tabular-nums}
.freight-clock small{display:block;font-size:10px}.freight-summary{border-block:1px solid #8daebc33;padding:10px 0;font-size:12px}.freight-summary strong{margin-right:auto;color:#83d9d0;font-size:16px}
.freight-summary span:last-child{color:#9fb8c5;font-size:10px}
.freight-section h2{font-size:15px;margin:0 0 8px}.freight-section h2 span{font-size:12px;font-weight:400;color:#a2bac7}
.freight-empty{font-size:13px;color:#a2bac7;padding:12px 0;margin:0}.freight-active,.freight-offer{border:1px solid #8daebc40;border-radius:10px;background:#1a3140;padding:12px}
.freight-active p{font-size:12px;margin:8px 0;color:#b9c9d4}.freight-row span{font-size:11px;color:#83d9d0}.freight-active progress{width:100%;height:8px;accent-color:#83d9d0}.freight-active small{display:block;text-align:right;font-variant-numeric:tabular-nums}
.freight-offer{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:8px}.freight-offer strong{font-size:14px}.freight-offer small{display:block;margin-top:5px;color:#b9c9d4;font-size:12px}
.freight-offer button,.freight-menu button{min-height:40px;border:1px solid #83d9d077;border-radius:8px;background:#83d9d0;color:#0e252c;padding:8px 13px;font:inherit;font-weight:650;cursor:pointer}
.freight-offer button:disabled{opacity:.4;cursor:not-allowed}.freight-menu{border-top:1px solid #8daebc33;padding-top:12px}.freight-menu button{width:100%;background:#244b50;color:#e2f5f4}
</style>
