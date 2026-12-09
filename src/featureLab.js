// MYON 사용자 제작 기능: 코드 실행 없이 입력 폼과 계산·판정·문장 규칙을 생성한다.
const FIELD_ID = /^v[1-9][0-9]?$/
const FIELD_TYPES = ['number', 'text', 'choice']
const MODES = ['calculate', 'decision', 'message']

function cleanText(value, limit, label, required = true) {
  const text = String(value ?? '').trim()
  if ((required && !text) || text.length > limit) throw new Error(label + '을(를) 확인해 주세요.')
  return text
}

function numeric(value, label) {
  if (value === null || value === undefined || String(value).trim() === '') {
    throw new Error(label + ' 값을 입력해 주세요.')
  }
  const number = Number(value)
  if (!Number.isFinite(number) || Math.abs(number) > 1e12) throw new Error(label + ' 값이 올바르지 않아요.')
  return number
}

function parseMath(expression, values, allowed) {
  const source = String(expression ?? '').replace(/\s+/g, '')
  if (!source || source.length > 160) throw new Error('계산식을 확인해 주세요.')
  const tokens = source.match(/v[1-9][0-9]?|\d+(?:\.\d+)?|\.\d+|[()+*/-]/g) || []
  if (tokens.join('') !== source || tokens.length > 100) throw new Error('계산식에 사용할 수 없는 기호가 있어요.')
  let position = 0
  function atom() {
    const token = tokens[position++]
    if (token === '+' || token === '-') {
      const value = atom()
      return token === '-' ? -value : value
    }
    if (token === '(') {
      const value = sum()
      if (tokens[position++] !== ')') throw new Error('괄호를 확인해 주세요.')
      return value
    }
    if (token && FIELD_ID.test(token)) {
      if (!allowed.has(token)) throw new Error(token + '은(는) 숫자 입력 항목이 아니에요.')
      return numeric(values[token], token)
    }
    if (token && /^(?:\d+(?:\.\d+)?|\.\d+)$/.test(token)) return Number(token)
    throw new Error('계산식 구성을 확인해 주세요.')
  }
  function product() {
    let value = atom()
    while (tokens[position] === '*' || tokens[position] === '/') {
      const op = tokens[position++]
      const other = atom()
      if (op === '/' && other === 0) throw new Error('0으로 나눌 수 없어요.')
      value = op === '*' ? value * other : value / other
      if (!Number.isFinite(value) || Math.abs(value) > 1e12) throw new Error('계산 결과가 너무 커요.')
    }
    return value
  }
  function sum() {
    let value = product()
    while (tokens[position] === '+' || tokens[position] === '-') {
      const op = tokens[position++]
      const other = product()
      value = op === '+' ? value + other : value - other
      if (!Number.isFinite(value) || Math.abs(value) > 1e12) throw new Error('계산 결과가 너무 커요.')
    }
    return value
  }
  const value = sum()
  if (position !== tokens.length) throw new Error('계산식 끝을 확인해 주세요.')
  return value
}

function parseDecision(expression, values, allowed) {
  const match = String(expression ?? '').match(/^\s*(.*?)\s*(>=|<=|==|!=|>|<)\s*(.*?)\s*$/)
  if (!match || !match[1] || !match[3]) {
    throw new Error('조건을 v1 >= 10 같은 형식으로 입력해 주세요.')
  }
  const left = parseMath(match[1], values, allowed)
  const right = parseMath(match[3], values, allowed)
  switch (match[2]) {
    case '>=': return left >= right
    case '<=': return left <= right
    case '>': return left > right
    case '<': return left < right
    case '==': return left === right
    case '!=': return left !== right
  }
  return false
}

function formatNumber(number) {
  return String(Number(number.toFixed(4)))
}

export function makeFeature(spec) {
  if (!spec || typeof spec !== 'object') throw new Error('기능 설정이 없어요.')
  const name = cleanText(spec.name, 40, '기능 이름')
  const mode = spec.mode
  if (!MODES.includes(mode)) throw new Error('기능 유형을 선택해 주세요.')
  if (!Array.isArray(spec.fields) || spec.fields.length < 1 || spec.fields.length > 8) {
    throw new Error('입력 항목은 1~8개로 만들어 주세요.')
  }
  const unique = new Set()
  const fields = spec.fields.map((field) => {
    const id = String(field.id ?? '')
    if (!FIELD_ID.test(id) || unique.has(id)) throw new Error('입력 항목 ID가 중복되었어요.')
    unique.add(id)
    const label = cleanText(field.label, 30, '입력 이름')
    if (!FIELD_TYPES.includes(field.type)) throw new Error('입력 종류를 확인해 주세요.')
    let options = []
    if (field.type === 'choice') {
      const raw = Array.isArray(field.options) ? field.options : String(field.options ?? '').split(',')
      options = [...new Set(raw.map(item => String(item).trim()).filter(Boolean))]
      if (options.length < 2 || options.length > 8 || options.some(item => item.length > 30)) {
        throw new Error(label + ': 선택 항목을 2~8개 입력해 주세요.')
      }
    }
    return { id, label, type: field.type, options }
  })
  const expression = cleanText(spec.expression, 160, '계산식·조건식', mode !== 'message')
  const resultLabel = cleanText(spec.resultLabel ?? '결과', 30, '결과 이름')
  const yesText = cleanText(spec.yesText ?? '조건에 해당합니다.', 120, '참일 때 메시지')
  const noText = cleanText(spec.noText ?? '조건에 해당하지 않습니다.', 120, '거짓일 때 메시지')
  const message = cleanText(spec.message, 300, '출력 문장', mode === 'message')

  const allowed = new Set(fields.filter(field => field.type === 'number').map(field => field.id))
  if (mode !== 'message' && allowed.size === 0) throw new Error('계산이나 조건에는 숫자 입력 항목이 필요해요.')
  const sample = Object.fromEntries(fields.map((field, i) => [field.id, field.type === 'number' ? (i + 2) : (field.options[0] || '예시')]))
  if (mode === 'calculate') parseMath(expression, sample, allowed)
  if (mode === 'decision') parseDecision(expression, sample, allowed)
  if (mode === 'message') {
    for (const match of message.matchAll(/\{(v\d+)\}/g)) {
      if (!unique.has(match[1])) throw new Error(match[1] + ' 입력 항목이 없어요.')
    }
  }
  return { name, mode, fields, expression, resultLabel, yesText, noText, message }
}

export function initialFeatureValues(feature) {
  return Object.fromEntries(feature.fields.map(field => [field.id, field.type === 'number' ? 0 : field.type === 'choice' ? field.options[0] : '']))
}

export function runFeature(feature, values) {
  const input = {}
  for (const field of feature.fields) {
    const raw = values?.[field.id]
    if (field.type === 'number') input[field.id] = numeric(raw, field.label)
    else if (field.type === 'choice') {
      if (!field.options.includes(String(raw))) throw new Error(field.label + ' 값을 선택해 주세요.')
      input[field.id] = String(raw)
    } else input[field.id] = cleanText(raw, 200, field.label)
  }
  const allowed = new Set(feature.fields.filter(field => field.type === 'number').map(field => field.id))
  if (feature.mode === 'calculate') {
    const value = parseMath(feature.expression, input, allowed)
    return { type: 'number', value, text: feature.resultLabel + ': ' + formatNumber(value) }
  }
  if (feature.mode === 'decision') {
    const outcome = parseDecision(feature.expression, input, allowed)
    return { type: 'decision', value: outcome, text: outcome ? feature.yesText : feature.noText }
  }
  return { type: 'message', value: null, text: feature.message.replace(/\{(v\d+)\}/g, (_, key) => String(input[key])) }
}
