import { describe, expect, it } from 'vitest'
import { fraJson } from './fra-json'

describe('fraJson', () => {
  it('parser JSON-strenger', () => {
    expect(fraJson('{"a":1}')).toEqual({ a: 1 })
    expect(fraJson('[1]')).toEqual([1])
  })

  it('gir verdier som allerede er parset uendret', () => {
    const objekt = { a: 1 }
    expect(fraJson(objekt)).toBe(objekt)
    expect(fraJson([1])).toEqual([1])
    expect(fraJson([])).toEqual([])
  })

  it('gir null for manglende eller tom verdi', () => {
    expect(fraJson(null)).toBeNull()
    expect(fraJson(undefined)).toBeNull()
    expect(fraJson('')).toBeNull()
  })
})
