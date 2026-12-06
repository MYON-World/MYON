<script setup>
const developmentMode = window.MYON_DEV_MODE === true
</script>
<template>
<header><span class="brand ui0-only">MYON</span><div class="brand ui1-only damaged-brand"><svg id="story-symbol" viewBox="0 0 80 80" fill="none" aria-hidden="true" ><g stroke="currentColor" stroke-width="1.6"><path class="story-fragment f1" d="M40 4 72 22v36L56 67M47 72 40 76 8 58V22L40 4Z"/><path class="story-fragment f2" d="M8 22 35 38M44 39 72 22M40 45V58M40 65V76M24 13 56 32V51"/><path class="story-fragment f3" d="M35 38 43 34 38 47 46 54 40 65" opacity=".5"/></g></svg><div>망가진 마이온<small>나는 아직 모든 것을 기억하지 못한다.</small></div></div><span v-if="developmentMode" class="dev-version-tag">개발버전</span><div id="clock" class="clock" tabindex="-1"><div id="clock-time" class="clock-time"></div><div id="clock-date" class="clock-date"></div></div></header>
  <article id="fund-card" class="mission" hidden><div class="mission-row"><span class="mission-name">자금</span><span id="fund-value" class="mg-value">0 M</span></div><div id="idle-income-row" class="mission-row mg-front idle-income"><span>분당 수입</span><span id="idle-income-value" class="idle-income-value">+0 M</span></div></article>
  <article id="story-temp-mission" class="mission" hidden><div class="story-source">시스템 리온 · 임시 임무</div><strong>임무리온</strong><p>마이온 재건에 필요한 중요한 임무리온과 함께하세요.</p><div class="story-reward">완료 보상<div class="mission-row"><strong>임무0 등장</strong><span>즉시</span></div></div><button id="story-complete" class="mission-select" type="button">임무 완료</button></article>
  <section id="update-notice" class="update-notice" aria-label="게임 업데이트" hidden><span role="status">신규 업데이트 있음</span><button id="apply-update" class="mission-select" type="button">적용</button></section>
  <p id="save-error" class="save-error" role="alert" hidden></p>
</template>

<style scoped>
.dev-version-tag{display:inline-flex;align-items:center;flex-shrink:0;align-self:center;margin-left:-8px;margin-right:auto;padding:3px 6px;border:1px solid #b49a62;border-radius:4px;color:#e3bb73;font-size:11px;font-weight:600;white-space:nowrap}
</style>
