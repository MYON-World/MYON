<script setup>
import { computed } from 'vue'
const props = defineProps({ item: { type: Object, required: true } })
const label = computed(() => {
  const item = props.item
  if (item.state === 'past') return '삭제까지'
  if (item.state === 'active' && item.endRemaining) return '종료까지'
  return item.ddayLabel
})
const clock = computed(() => {
  const item = props.item
  if (item.state === 'past') return item.deletionRemaining
  if (item.state === 'active') return item.endRemaining || '진행 중'
  return item.remaining
})
</script>

<template>
  <div class="next-line">
    <span class="next-info"><strong :title="item.name">{{ item.name }}</strong><small>{{ item.date.replaceAll('-', '.') }} · {{ item.allDay ? '종일' + (item.endDate ? ' ~ ' + item.endDate : '') : item.time + (item.endTime ? ' ~ ' + (item.endDate && item.endDate !== item.date ? item.endDate.replaceAll('-', '.') + ' ' : '') + item.endTime : '') }}</small></span>
    <span v-if="label" class="next-dday">{{ label }}</span>
    <strong class="next-clock">{{ clock }}</strong>
  </div>
</template>

<style scoped>
.next-line { display:flex; align-items:center; gap:8px; padding:10px; border:1px solid #83d9d044; border-radius:8px; }
.next-info { display:grid; gap:3px; min-width:0; flex:1; }
.next-info strong { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:18px; }
.next-info small { font-size:13px; color:#c4d4df; }
.next-clock,.next-dday { color:#83d9d0; white-space:nowrap; font-variant-numeric:tabular-nums; }
.next-clock { font-size:19px; font-weight:700; }
.next-dday { font-size:13px; }
</style>
