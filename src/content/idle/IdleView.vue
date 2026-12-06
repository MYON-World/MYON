<template>
<section id="idle-panel" class="idle-content" aria-label="방치형">
    <section class="idle-upgrades" aria-labelledby="idle-upgrade-title">
      <h2 id="idle-upgrade-title" class="idle-section-title">업그레이드</h2>
      <div id="idle-upgrades" class="missions"></div>
    </section>
    <section aria-labelledby="idle-mission-title">
      <h2 id="idle-mission-title" class="idle-section-title">임무</h2>
      <div id="offer-area" hidden><div class="mission-row mg-section"><span class="mission-name">진행 가능 임무</span><div class="mg-offer-controls"><button id="auto-accept-toggle" class="mission-select" type="button" hidden></button><span id="offer-count">0 / 10</span></div></div><div id="rion-offers"></div><div id="offer-slots"></div></div>
      <h3 class="idle-section-title idle-running-title">진행 임무</h3>
      <div id="missions" class="missions" aria-label="진행 임무"></div>
    </section>
  </section>
</template>
