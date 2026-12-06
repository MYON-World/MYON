import { createApp, h, shallowRef } from 'vue'
import RionMenu from './RionMenu.vue'
import RionDetail from './RionDetail.vue'
export function mountRionViews() {
  const items = shallowRef([]), detail = shallowRef(null)
  let select = () => {}, menuKey = '', detailKey = ''
  createApp({ render: () => h(RionMenu, { items: items.value, onSelect: page => select(page) }) }).mount('#rion-menu-panel')
  createApp({ render: () => detail.value ? h(RionDetail, { detail: detail.value }) : null }).mount('#rion-detail-panel')
  return {
    menu(next, handler) { select = handler; const key = JSON.stringify(next); if (key !== menuKey) { menuKey = key; items.value = next } },
    detail(next) { const key = JSON.stringify(next); if (key !== detailKey) { detailKey = key; detail.value = next } }
  }
}
