import test from 'node:test'
import assert from 'node:assert/strict'
import { SEASON_RULES } from '../data/season-rules.js'
import { MISSION_CATALOG } from '../data/mission-catalog.js'
import { getAvailableMissions, createInitialWorldState } from '../core/world-model.js'

test('리온 시즌 관계·연애는 수치나 의무 진행이 없는 선택 콘텐츠다', () => {
  assert.equal(SEASON_RULES.dialogue.sentencesPerBeat, 2)
  assert.equal(SEASON_RULES.dialogue.flow, 'action-first')
  assert.equal(SEASON_RULES.relationships.romanceOptional, true)
  assert.equal(SEASON_RULES.relationships.numericScores, false)
  assert.equal(SEASON_RULES.relationships.romanceRequiredForCoreMissions, false)
  assert.equal(SEASON_RULES.relationships.villainRolePredetermined, false)
  for (const mission of MISSION_CATALOG) {
    assert.equal(mission.requiresRomance, undefined)
    assert.equal(mission.requiresAffection, undefined)
    assert.equal(mission.requiresRelationship, undefined)
    if (mission.dialogue) {
      for (const value of Object.values(mission.dialogue)) {
        if (typeof value === 'string') {
          const sentences = value.split(/[.!?。？！]/).filter(x=>x.trim()).length
          assert(sentences <= SEASON_RULES.dialogue.sentencesPerBeat,
            '장면 대사가 너무 깁니다: ' + value)
        }
      }
    }
  }
  assert.deepEqual(getAvailableMissions(createInitialWorldState()).map(m=>m.id),
    ['development-center-first-task'])
})
