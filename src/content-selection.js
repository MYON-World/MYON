import { unlockedContents } from './level-data.js'

// Only fully implemented content with a start factory is selectable.
// Factories own their content's initial state so another mode cannot
// accidentally inherit taxi money, unlocks, or vehicle data.
export function selectableContents(level, starters, data, player) {
  return unlockedContents(level, data).filter(item =>
    typeof starters?.[item.id] === 'function' &&
    (item.id !== 'taxi-management' || !player || player.taxiManagementUnlocked === true))
}

export function switchToContent(player, contentId, starters, data) {
  if (!player || contentId === player.contentId) return player
  if (!selectableContents(player.level, starters, data, player).some(item => item.id === contentId)) return player
  const fresh = starters[contentId]()
  if (!fresh || fresh.contentId !== contentId || fresh.experience !== 1) return player
  return {
    ...fresh,
    level: player.level,
    pendingLevelChoices: player.pendingLevelChoices ?? 0,
    taxiManagementUnlocked: player.taxiManagementUnlocked === true
  }
}

export function chooseLevelContent(player, contentId, starters, data) {
  if (!Number.isSafeInteger(player?.pendingLevelChoices) || player.pendingLevelChoices <= 0) return player
  if (!selectableContents(player.level, starters, data, player).some(item => item.id === contentId)) return player

  if (contentId === player.contentId) {
    // Keep the entire active content session untouched.
    return { ...player, pendingLevelChoices: player.pendingLevelChoices - 1 }
  }
  const switched = switchToContent(player, contentId, starters, data)
  if (switched === player) return player
  return { ...switched, pendingLevelChoices: player.pendingLevelChoices - 1 }
}
