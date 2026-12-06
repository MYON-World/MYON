// Official stage files are discovered at build time; permanent IDs are save references.
const modules = import.meta.glob('./*/[0-9]*/data.js', { eager: true, import: 'default' })
export const catalog = Object.freeze(Object.entries(modules).map(([path, stage]) => {
  const match = /^\.\/([^/]+)\/(\d+)\/data\.js$/.exec(path)
  if (!match || stage.id !== match[1] || stage.level !== Number(match[2])) throw new Error('Invalid RION stage: ' + path)
  return Object.freeze(stage)
}).sort((a,b)=>a.id.localeCompare(b.id)||a.level-b.level))
export const stageViews = import.meta.glob('./*/[0-9]*/View.vue')
