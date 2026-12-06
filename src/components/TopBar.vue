<template>
<header><span class="brand">MYON</span><div id="clock" class="clock" tabindex="-1"><div id="clock-time" class="clock-time"></div><div id="clock-date" class="clock-date"></div></div></header>
  <article id="fund-card" class="mission" hidden><div class="mission-row"><span class="mission-name">자금</span><span id="fund-value" class="mg-value">0 M</span></div><div id="idle-income-row" class="mission-row mg-front idle-income"><span>분당 수입</span><span id="idle-income-value" class="idle-income-value">+0 M</span></div></article>
  <section id="update-notice" class="update-notice" aria-label="게임 업데이트" hidden><span role="status">신규 업데이트 있음</span><button id="apply-update" class="mission-select" type="button">적용</button></section>
  <p id="save-error" class="save-error" role="alert" hidden></p>
</template>
