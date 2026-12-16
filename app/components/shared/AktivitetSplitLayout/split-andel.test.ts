import { describe, expect, it } from 'vitest'
import { andelFraPeker, begrensAndel, hoydeTilBunnen } from './split-andel'

const grenser = { min: 25, max: 75 }

describe('begrensAndel', () => {
  it('holder andelen innenfor grensene', () => {
    expect(begrensAndel(10, grenser)).toBe(25)
    expect(begrensAndel(90, grenser)).toBe(75)
    expect(begrensAndel(40, grenser)).toBe(40)
  })

  it('runder til én desimal', () => {
    expect(begrensAndel(33.333, grenser)).toBe(33.3)
  })
})

describe('andelFraPeker', () => {
  const beholder = { left: 100, width: 1000 }

  it('regner ut andelen fra pekerens posisjon i beholderen', () => {
    expect(andelFraPeker(500, beholder, grenser)).toBe(40)
  })

  it('stopper ved grensene når pekeren dras utenfor', () => {
    expect(andelFraPeker(0, beholder, grenser)).toBe(25)
    expect(andelFraPeker(2000, beholder, grenser)).toBe(75)
  })

  it('gir minste andel når beholderen ikke har bredde', () => {
    expect(andelFraPeker(500, { left: 0, width: 0 }, grenser)).toBe(25)
  })
})

describe('hoydeTilBunnen', () => {
  it('gir høyden fra toppen av layouten til bunnen av vinduet', () => {
    expect(hoydeTilBunnen(200, 900, 400)).toBe(700)
  })

  it('blir aldri lavere enn minstehøyden', () => {
    expect(hoydeTilBunnen(700, 900, 400)).toBe(400)
  })
})
