import { it, expect } from 'vitest'
import { encodeState, decodeState } from './share.js'

it('mã hóa và giải mã link chia sẻ (có tiếng Việt)', () => {
  const s = { gross: 30000000, mode: 'month', note: 'Thuế đất ở' }
  expect(decodeState(encodeState(s))).toEqual(s)
  expect(decodeState('%%%')).toBeNull()
})
