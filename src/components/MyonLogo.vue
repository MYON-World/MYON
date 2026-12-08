<script setup>
import { useId } from 'vue'

defineProps({
  size: {
    type: String,
    default: 'small'
  }
})

const id = useId()
</script>

<template>
  <div class="myon-brand" :class="`myon-brand--${size}`">
    <svg class="myon-symbol" viewBox="0 0 120 120" role="img" aria-label="세계의 문을 상징하는 심볼" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient :id="`${id}-frame`" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#d7fff8"/>
          <stop offset="42%" stop-color="#76e6e2"/>
          <stop offset="100%" stop-color="#1c678f"/>
        </linearGradient>
        <linearGradient :id="`${id}-gate`" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#62d9dd"/>
          <stop offset="52%" stop-color="#134b76"/>
          <stop offset="100%" stop-color="#071b37"/>
        </linearGradient>
        <radialGradient :id="`${id}-light`" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#e7fff9" stop-opacity=".95"/>
          <stop offset="30%" stop-color="#78eee6" stop-opacity=".65"/>
          <stop offset="100%" stop-color="#31aabb" stop-opacity="0"/>
        </radialGradient>
      </defs>

      <!-- 여섯 면의 관문: 세상 밖으로 열린 새로운 세계 -->
      <path class="myon-gate-outer"
        d="M60 9 L103 34 L103 86 L60 111 L17 86 L17 34 Z"
        fill="none" :stroke="`url(#${id}-frame)`" stroke-width="2.8" stroke-linejoin="round"/>
      <path d="M60 18 L95 39 V81 L60 102 L25 81 V39 Z"
        fill="none" stroke="#65d9db" stroke-width="1" opacity=".3"/>
      <path d="M60 9 V20 M60 100 V111 M17 34 L28 40 M92 80 L103 86"
        fill="none" stroke="#e2fff9" stroke-width="2" stroke-linecap="round" opacity=".85"/>

      <!-- 양쪽 날개가 중심으로 모이며 길을 만드는 형상 -->
      <path d="M28 42 L46 52 V78 L28 68 Z" fill="#134d6d" stroke="#5dc5d2" stroke-width="1.2"/>
      <path d="M92 42 L74 52 V78 L92 68 Z" fill="#0e395e" stroke="#5dc5d2" stroke-width="1.2"/>
      <path d="M28 42 L45 29 L60 39 L75 29 L92 42 L75 53 L60 44 L45 53 Z"
        fill="none" :stroke="`url(#${id}-frame)`" stroke-width="3.2"
        stroke-linecap="round" stroke-linejoin="round"/>

      <!-- 선택과 창조의 중심, 열린 다이아몬드 관문 -->
      <path d="M60 42 L78 60 L60 83 L42 60 Z"
        :fill="`url(#${id}-gate)`" :stroke="`url(#${id}-frame)`"
        stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M60 48 L72 60 L60 75 L48 60 Z"
        fill="none" stroke="#b5fff3" stroke-width="1.1" opacity=".76"/>
      <circle cx="60" cy="61" r="15" :fill="`url(#${id}-light)`"/>
      <circle cx="60" cy="61" r="3.5" fill="#dbfff8"/>
      <path d="M60 87 V96 M38 80 L45 84 M82 80 L75 84"
        fill="none" stroke="#6ce1dd" stroke-width="1.4" stroke-linecap="round" opacity=".68"/>
    </svg>
  </div>
</template>
