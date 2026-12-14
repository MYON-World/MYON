// Content unlocking is independent of levels. Keep each mode's last active
// snapshot separately so switching never resets vehicles, funds or timers.
export const CONTENTS = Object.freeze([
  Object.freeze({ id:'taxi', title:'택시 운전' }),
  Object.freeze({ id:'taxi-management', title:'택시 경영' })
])

export function selectableContents(player) {
  if (!player) return []
  return CONTENTS.filter(item => item.id === 'taxi' ||
    player.taxiManagementUnlocked === true)
}

export function switchToContent(player, contentId, starters) {
  if (!player || player.contentId === contentId ||
    !selectableContents(player).some(c => c.id === contentId) ||
    typeof starters?.[contentId] !== 'function') return player

  const saved = player.savedContents ?? {}
  const prior = saved[contentId] ?? starters[contentId]()
  if (!prior || prior.contentId !== contentId) return player

  // Never nest the savedContents dictionary inside its own snapshots.
  const { savedContents: _old, taxiManagementUnlocked: _global, ...leaving } = player
  const { savedContents: _incoming, taxiManagementUnlocked: _fromTarget, ...target } = prior
  const nextSaved = {...saved, [player.contentId]: leaving}
  delete nextSaved[contentId]

  return {
    ...target,
    taxiManagementUnlocked: player.taxiManagementUnlocked === true,
    savedContents: nextSaved
  }
}
