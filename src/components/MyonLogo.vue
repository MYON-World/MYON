<script setup>
defineProps({
  size: {
    type: String,
    default: 'small'
  }
})
</script>

<template>
  <div class="myon-brand" :class="`myon-brand--${size}`" aria-label="MYON">
    <svg class="myon-symbol" viewBox="0 0 120 120" role="img" aria-label="MYON 심볼">
      <defs>
        <radialGradient id="myon-core-glow" cx="34%" cy="23%" r="79%">
          <stop offset="0" stop-color="#affff3" />
          <stop offset=".3" stop-color="#5cddda" />
          <stop offset=".64" stop-color="#1a7d9a" />
          <stop offset="1" stop-color="#0a2646" />
        </radialGradient>
        <linearGradient id="myon-ring" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stop-color="#a8fff2" />
          <stop offset=".6" stop-color="#56c8d8" />
          <stop offset="1" stop-color="#2e789c" />
        </linearGradient>
      </defs>
      <circle cx="60" cy="60" r="34" fill="url(#myon-core-glow)" />
      <path d="M40 30c9-7 25-8 36-2" fill="none" stroke="#d6fff8" stroke-width="1.4" stroke-linecap="round" opacity=".4" />
      <ellipse cx="60" cy="60" rx="55" ry="20" transform="rotate(-25 60 60)"
        fill="none" stroke="url(#myon-ring)" stroke-width="3.2" />
      <path d="M32 72c17 9 42 9 58-1" fill="none" stroke="#071d31" stroke-width="3.3" stroke-linecap="round" opacity=".35" />
      <rect x="53" y="53" width="14" height="14" rx="3" fill="#c3fff2" transform="rotate(45 60 60)" />
      <circle cx="27" cy="77" r="3" fill="#befff0" />
      <circle cx="91" cy="39" r="2.4" fill="#7be9e7" />
    </svg>
    <span class="myon-wordmark">MYON</span>
  </div>
</template>
