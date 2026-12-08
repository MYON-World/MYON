<script setup>
import { useId } from 'vue'

defineProps({
  size: {
    type: String,
    default: 'small'
  }
})

// 시작 화면과 게임 헤더가 동시에 렌더링돼도 SVG 그라디언트 ID가 충돌하지 않게 한다.
const id = useId()
</script>

<template>
  <div class="myon-brand" :class="`myon-brand--${size}`" aria-label="MYON">
    <svg class="myon-symbol" viewBox="0 0 120 120" role="img" aria-label="MYON 심볼" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient :id="`${id}-top`" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#e3fffb"/>
          <stop offset="42%" stop-color="#8bece5"/>
          <stop offset="100%" stop-color="#338ba9"/>
        </linearGradient>
        <linearGradient :id="`${id}-left`" x1="0" y1="0" x2=".95" y2="1">
          <stop offset="0%" stop-color="#4dbbbd"/>
          <stop offset="100%" stop-color="#10344f"/>
        </linearGradient>
        <linearGradient :id="`${id}-right`" x1="0" y1="0" x2="1" y2=".8">
          <stop offset="0%" stop-color="#1d6e90"/>
          <stop offset="100%" stop-color="#071f3c"/>
        </linearGradient>
        <linearGradient :id="`${id}-orbit`" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#3d8199" stop-opacity=".15"/>
          <stop offset="42%" stop-color="#e0fff6"/>
          <stop offset="67%" stop-color="#67e5de"/>
          <stop offset="100%" stop-color="#20556e" stop-opacity=".25"/>
        </linearGradient>
        <radialGradient :id="`${id}-aura`">
          <stop offset="0%" stop-color="#83fff0" stop-opacity=".28"/>
          <stop offset="72%" stop-color="#218ea9" stop-opacity=".09"/>
          <stop offset="100%" stop-color="#218ea9" stop-opacity="0"/>
        </radialGradient>
      </defs>

      <circle cx="60" cy="60" r="57" :fill="`url(#${id}-aura)`"/>
      <circle class="myon-reticle" cx="60" cy="60" r="46" fill="none" stroke="#7de6dc" stroke-width=".65" stroke-dasharray="2 8" opacity=".36"/>

      <g class="myon-orbit-rear">
        <ellipse cx="60" cy="60" rx="54" ry="21" transform="rotate(-28 60 60)"
          fill="none" :stroke="`url(#${id}-orbit)`" stroke-width="2.5" opacity=".76"/>
      </g>

      <!-- 마이온의 중심: 세 면으로 구성된 입체 코어 -->
      <g class="myon-cube">
        <path d="M60 25 L91 43 L60 61 L29 43 Z" :fill="`url(#${id}-top)`"/>
        <path d="M29 43 L60 61 L60 96 L29 78 Z" :fill="`url(#${id}-left)`"/>
        <path d="M91 43 L60 61 L60 96 L91 78 Z" :fill="`url(#${id}-right)`"/>
        <path d="M60 25 L91 43 L91 78 L60 96 L29 78 L29 43 Z"
          fill="none" stroke="#a0fff1" stroke-width="1.4" stroke-linejoin="round" opacity=".82"/>
        <path d="M29 43 L60 61 L91 43 M60 61 V96"
          fill="none" stroke="#a4fff0" stroke-width="1.2" stroke-linejoin="round" opacity=".55"/>
        <path d="M60 34 L82 46 L60 58 L38 46 Z"
          fill="none" stroke="#d8fff9" stroke-width="1" opacity=".33"/>
        <path d="M36 55 V74 L52 84" fill="none" stroke="#71e8dc" stroke-width="1.1" opacity=".3"/>
        <path d="M84 54 V73 L68 83" fill="none" stroke="#8ceaf5" stroke-width="1.1" opacity=".22"/>
        <path d="M60 47 L72 54 L60 61 L48 54 Z" fill="#d2fff5" opacity=".78"/>
        <path d="M48 54 L60 61 L60 74 L48 67 Z" fill="#53ccd1" opacity=".78"/>
        <path d="M72 54 L60 61 L60 74 L72 67 Z" fill="#1f7d9a" opacity=".85"/>
        <path d="M60 43 V47" stroke="#eafffc" stroke-width="1.5" stroke-linecap="round"/>
      </g>

      <!-- 궤도가 코어 앞쪽을 가로질러 입체적으로 감싼다 -->
      <g class="myon-orbit-front" transform="rotate(-28 60 60)">
        <path d="M 8 60 A 52 20 0 0 0 112 60"
          fill="none" :stroke="`url(#${id}-orbit)`" stroke-width="3.3" stroke-linecap="round"/>
      </g>

      <circle class="myon-satellite" cx="19" cy="78" r="2.8" fill="#e1fff8"/>
      <circle cx="101" cy="42" r="1.8" fill="#95f7ed"/>
      <path d="M59 12 V19 M59 101 V108 M12 60 H19 M101 60 H108"
        fill="none" stroke="#7bd7df" stroke-width="1" opacity=".35" stroke-linecap="round"/>
    </svg>
    <span class="myon-wordmark">MYON</span>
  </div>
</template>
