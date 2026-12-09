<template>
  <svg class="rion-symbol" viewBox="0 0 160 160" fill="none" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="rion-tile" x1="24" y1="10" x2="132" y2="154" gradientUnits="userSpaceOnUse">
        <stop stop-color="#29394b"/><stop offset=".48" stop-color="#14232f"/><stop offset="1" stop-color="#080e18"/>
      </linearGradient>
      <linearGradient id="rion-edge" x1="15" y1="4" x2="144" y2="156" gradientUnits="userSpaceOnUse">
        <stop stop-color="#e8f9ff" stop-opacity=".85"/><stop offset=".35" stop-color="#617a92" stop-opacity=".55"/><stop offset=".75" stop-color="#253b50"/><stop offset="1" stop-color="#82ebdb" stop-opacity=".7"/>
      </linearGradient>
      <linearGradient id="rion-metal" x1="45" y1="32" x2="112" y2="128" gradientUnits="userSpaceOnUse">
        <stop stop-color="#f4ffff"/><stop offset=".27" stop-color="#c3e7ec"/><stop offset=".52" stop-color="#72b7be"/><stop offset=".72" stop-color="#e3fffa"/><stop offset="1" stop-color="#48a99e"/>
      </linearGradient>
      <linearGradient id="rion-core" x1="111" y1="30" x2="127" y2="50" gradientUnits="userSpaceOnUse">
        <stop stop-color="#f2fffa"/><stop offset=".65" stop-color="#8ff6dd"/><stop offset="1" stop-color="#2daaa4"/>
      </linearGradient>
      <radialGradient id="rion-halo">
        <stop stop-color="#64dbcf" stop-opacity=".22"/><stop offset="1" stop-color="#64dbcf" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect x="2" y="2" width="156" height="156" rx="38" fill="url(#rion-tile)" stroke="url(#rion-edge)" stroke-width="1.6"/>
    <rect x="6" y="6" width="148" height="148" rx="34" stroke="#c8eaff" stroke-opacity=".08"/>
    <circle cx="79" cy="76" r="68" fill="url(#rion-halo)"/>
    <path d="M36 100V60L80 34l44 26v40l-44 26-44-26Z" stroke="#83b7c6" stroke-opacity=".17"/>
    <path d="M45 119V41h37c21 0 33 11 33 29 0 14-8 24-23 28l28 27H98L65 91v28H45Zm20-60v21h17c9 0 14-4 14-11 0-6-5-10-14-10H65Z" fill="#020811" fill-opacity=".78" transform="translate(0 3)"/>
    <path d="M45 119V41h37c21 0 33 11 33 29 0 14-8 24-23 28l28 27H98L65 91v28H45Zm20-60v21h17c9 0 14-4 14-11 0-6-5-10-14-10H65Z" fill="url(#rion-metal)" stroke="#efffff" stroke-opacity=".48" stroke-width=".7" stroke-linejoin="round"/>
    <path d="M119 31l8 8-8 8-8-8 8-8Z" fill="url(#rion-core)"/>
    <path d="M119 25v3m0 22v3m-14-14h3m22 0h3" stroke="#8df5dc" stroke-opacity=".55" stroke-linecap="round"/>
  </svg>
</template>
