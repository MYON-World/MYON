<script setup>
defineProps({ mission: { type: Object, required: true }, remainingSeconds: { type: Number, required: true } })
defineEmits(['accept', 'move'])
</script>

<template>
  <section class="layout-region content-region repeat-board" aria-label="현재 임무">
    <p v-if="mission.completed" class="story-status" role="status" aria-live="polite">임무 완료</p>
    <p v-if="mission.phase === 'waiting'" class="story-meta">다음 임무 등장까지 {{ remainingSeconds }}초</p>
    <template v-else>
    <div class="story-heading">
      <strong>{{ mission.kind === 'check' ? '교통리온 확인' : '이동 임무' }}</strong>
      <span class="story-meta">{{ mission.kind === 'check' ? '단일 임무' : '반복 임무' }}</span>
    </div>
    <button v-if="mission.phase === 'offered'" class="story-action" type="button" @click="$emit('accept')">임무 수락</button>
    <template v-else>
      <div class="story-heading"><strong>교통리온</strong><span class="story-meta">Lv.0</span></div>
      <button class="story-action" type="button" @click="$emit('move')">이동</button>
    </template>
    </template>
  </section>
</template>
