<script setup>
import { computed, defineAsyncComponent } from 'vue'
import { stageViews } from './catalog.js'
const props = defineProps({ detail: { type: Object, required: true } })
const views = new Map()
const view = computed(() => {
  const key = './' + props.detail.id + '/' + props.detail.level + '/View.vue'
  if (!stageViews[key]) return null
  if (!views.has(key)) views.set(key, defineAsyncComponent(stageViews[key]))
  return views.get(key)
})
</script>
<template>
  <div class="rion-detail-heading">
    <span>{{ detail.name }}</span><span class="rion-menu-level">Lv. {{ detail.level }}</span>
    <span v-if="detail.id === 'system'" id="system-detail-status" class="rion-status">{{ detail.status }}</span>
  </div>
  <component v-if="view" :is="view" :detail="detail" />
</template>
