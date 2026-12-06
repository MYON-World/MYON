<script setup>
defineProps({detail:{type:Object,required:true}})
</script>
<template><article class="mission rion-detail-card"><div class="mission-row"><strong>연계 임무</strong><span class="rion-menu-level">스토리 Lv. {{detail.story}}</span></div><div class="mission-row"><span>연계 임무 목록</span><span>0개</span></div><p>아직 등록된 연계 임무가 없습니다.</p></article></template>
