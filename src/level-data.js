// Add a new level's content here only when the content is implemented.
export const LEVEL_CONTENTS = Object.freeze({
  1: Object.freeze({ id: 'taxi', title: '택시 운전' }),
  2: Object.freeze({ id: 'taxi-management', title: '택시 경영' }),
})

export function unlockedContents(level, data = LEVEL_CONTENTS) {
  return Object.keys(data).map(Number)
    .filter(n => Number.isSafeInteger(n) && n <= level)
    .sort((a,b) => a - b)
    .map(n => ({ ...data[n], unlockLevel: n }))
}

export function selectedContent(id, level, data = LEVEL_CONTENTS) {
  const available = unlockedContents(level, data)
  return available.find(item => item.id === id) ?? available[0] ?? null
}
