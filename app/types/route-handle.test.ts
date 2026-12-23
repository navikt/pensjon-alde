import type { UIMatch } from 'react-router'
import { describe, expect, it } from 'vitest'
import { harFullBredde } from './route-handle'

const match = (handle: unknown) =>
  ({ id: 'x', pathname: '/', params: {}, data: undefined, loaderData: undefined, handle }) as UIMatch

describe('harFullBredde', () => {
  it('er sann når en av rutene ber om full bredde', () => {
    expect(harFullBredde([match(undefined), match({ fullBredde: true })])).toBe(true)
  })

  it('er usann ellers', () => {
    expect(harFullBredde([])).toBe(false)
    expect(harFullBredde([match(undefined), match({}), match({ fullBredde: false })])).toBe(false)
  })
})
