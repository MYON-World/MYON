<script setup>
defineProps({ detail: { type: Object, required: true } })
</script>
<template>
  <article class="mission rion-detail-card">
    <div class="mission-row" :hidden="detail.age < detail.reveal[0]"><span>활성 리온</span><span>{{ detail.active.length }}개</span></div>
    <div v-for="r in detail.active" :key="r.id" class="mission-row" :hidden="detail.age < detail.reveal[0]"><span>{{ r.name }} 리온</span><span class="rion-menu-level">Lv. {{ r.level }}</span></div>
    <div class="mission-row" :hidden="detail.age < detail.reveal[1]"><span>진행 임무</span><span id="system-detail-count">{{ detail.count }}</span></div>
    <div class="rion-detail-divider" :hidden="detail.collapsed || detail.age < detail.reveal[2]"><strong>자금 분석</strong></div>
    <div class="mission-row" :hidden="detail.collapsed || detail.age < detail.reveal[3]"><span>현재 자금 현황</span><span id="system-detail-fund">{{ detail.fund }}</span></div>
    <div class="mission-row" :hidden="detail.collapsed || detail.age < detail.reveal[4]"><span>분당 수입</span><span id="system-detail-income" class="idle-income-value">{{ detail.income }}</span></div>
  </article>
</template>
