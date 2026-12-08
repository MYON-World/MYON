import { NPC_NAME_BANKS, NPC_NAME_VERSION } from '../data/npc-names.js'

// 동일한 ID·생성값·이름표 버전을 사용하면 접속 때마다 같은 인물이다.
export function composeNpcIdentity(id, seed, nameVersion = NPC_NAME_VERSION) {
  const bank = NPC_NAME_BANKS[nameVersion]
  if (!bank || !Number.isInteger(seed) || seed < 0 || seed > 0xFFFFFFFF ||
      typeof id !== 'string' || !/^npc-[0-9]{6,}$/.test(id)) {
    throw new Error('NPC 생성 정보가 올바르지 않습니다.')
  }
  let value = seed >>> 0
  const draw = () => {
    value = (value + 0x6D2B79F5) >>> 0
    let mixed = Math.imul(value ^ (value >>> 15), 1 | value)
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)
    return (mixed ^ (mixed >>> 14)) >>> 0
  }
  const gender = draw() % 2 === 0 ? '여성' : '남성'
  const name = bank.surnames[draw() % bank.surnames.length] +
    bank.givenFirst[draw() % bank.givenFirst.length] +
    bank.givenLast[draw() % bank.givenLast.length]
  return { id, name, gender }
}
