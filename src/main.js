import { createApp } from 'vue'
import App from './App.vue'
import './styles/game.css'
import { catalog } from './rion/catalog.js'
import { mountRionViews } from './rion/bridge.js'
import { applyStoryTheme, playPrologue } from './rion/ui/1/background.js'
import StoryOpeningView from './rion/story/0/View.vue'
window.MYON_DEV_MODE = new URLSearchParams(location.search).get('dev') === '1'
window.MYON_OPENING_ART = import.meta.env.BASE_URL+'assets/myon-damaged.jpg'
window.MYON_MOUNT_OPENING = el => createApp(StoryOpeningView, { openingOnly: true }).mount(el)
window.MYON_STORY_THEME=applyStoryTheme
window.MYON_STORY_PROLOGUE=playPrologue
window.MYON_BUILD_REVISION = import.meta.env.VITE_BUILD_REVISION || 'development'
window.RION_CATALOG = catalog
createApp(App).mount('#app')
window.MYON_RION_VIEWS = mountRionViews()
// Preserve the classic shared lexical scope while migrating view components incrementally.
const scripts = [
  "core/rion-engine.js",
  "content/idle/mission-logic-list.js",
  "content/idle/management-engine.js",
  "core/session-state.js",
  "core/clock.js",
  "core/save.js",
  "core/update.js",
  "ui/navigation.js",
  "content/idle/view.js",
  "ui/rion-jobs.js",
  "core/story-collapse.js",
  ...(window.MYON_DEV_MODE ? ["core/season1-opening.js"] : []),
  "core/runtime.js"
]
const start = document.getElementById('start')
start.disabled = true
function load(path) {
  return new Promise((resolve,reject) => {
    const script = document.createElement('script')
    script.src = import.meta.env.BASE_URL + 'runtime/' + path + '?v=' + encodeURIComponent(window.MYON_BUILD_REVISION)
    script.onload = resolve
    script.onerror = () => reject(new Error('Cannot load ' + path))
    document.head.append(script)
  })
}
async function boot() {
  try {
    for (const path of scripts) await load(path)
    start.disabled = false
    if(window.MYON_DEV_MODE) start.click()
  } catch (error) {
    console.error(error)
    start.textContent = '게임을 불러올 수 없습니다. 새로고침해 주세요.'
  }
}
boot()
