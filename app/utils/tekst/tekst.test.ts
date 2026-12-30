import { describe, expect, it } from 'vitest'
import { tilEgennavn } from '.'

describe('tilEgennavn', () => {
  it.each([
    ['NORGE', 'Norge'],
    ['SØR-AFRIKA', 'Sør-Afrika'],
    ['BOSNIA-HERCEGOVINA', 'Bosnia-Hercegovina'],
    ['PAPUA NY-GUINEA', 'Papua Ny-Guinea'],
    ['NEW ZEALAND', 'New Zealand'],
    ['TRINIDAD OG TOBAGO', 'Trinidad og Tobago'],
    ['ST. KITTS OG NEVIS', 'St. Kitts og Nevis'],
    ['CÔTE D’IVOIRE', 'Côte d’Ivoire'],
    ["COTE D'IVOIRE", "Cote d'Ivoire"],
    ['ÅLAND', 'Åland'],
    ['ØSTERRIKE', 'Østerrike'],
  ])('%s blir %s', (inn, ut) => {
    expect(tilEgennavn(inn)).toBe(ut)
  })

  it('gir stor forbokstav på småord først i navnet og etter bindestrek', () => {
    expect(tilEgennavn('I ØST')).toBe('I Øst')
    expect(tilEgennavn('I-LAND')).toBe('I-Land')
  })

  it('beholder forkortelser', () => {
    expect(tilEgennavn('USA', { forkortelser: ['USA'] })).toBe('USA')
    expect(tilEgennavn('DE FORENTE STATER (USA)', { forkortelser: ['USA'] })).toBe('De Forente Stater (USA)')
    expect(tilEgennavn('USAS YTRE SMÅØYER', { forkortelser: ['USA'] })).toBe('USAs Ytre Småøyer')
  })

  it('skriver utenlandske småord med liten bokstav', () => {
    expect(tilEgennavn('ISLE OF MAN')).toBe('Isle of Man')
    expect(tilEgennavn('SANKT HELENA, ASCENSION OG TRISTAN DA CUNHA')).toBe(
      'Sankt Helena, Ascension og Tristan da Cunha',
    )
  })

  it('lar tekst med små bokstaver være uendret', () => {
    expect(tilEgennavn('Trinidad og Tobago')).toBe('Trinidad og Tobago')
    expect(tilEgennavn('McDonald-øyene')).toBe('McDonald-øyene')
  })

  it('håndterer tom tekst og tekst uten bokstaver', () => {
    expect(tilEgennavn('')).toBe('')
    expect(tilEgennavn('123')).toBe('123')
  })
})
