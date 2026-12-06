<script setup>
defineProps({ items: { type: Array, required: true } })
defineEmits(['select'])
</script>
<template>
  <button v-for="item in items" :key="item.id" type="button" class="rion-menu-button" @click="$emit('select', item.id === 'idle' && item.level === null ? 'home' : 'rion:' + item.id)">
    <span class="rion-name">{{ item.name }}</span><span v-if="item.level !== null" class="rion-menu-level">Lv. {{ item.level }}</span><span class="rion-menu-arrow" aria-hidden="true">›</span>
  </button>
</template>
