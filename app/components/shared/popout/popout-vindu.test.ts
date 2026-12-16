import { describe, expect, it } from 'vitest'
import { beregnPlassering, vindusegenskaper } from './popout-vindu'

describe('vindusegenskaper', () => {
  it('ber om popup uten verktøylinje, adresselinje, meny og statuslinje', () => {
    const egenskaper = vindusegenskaper({ bredde: 900, hoyde: 720, left: 10, top: 20 }).split(',')

    expect(egenskaper).toEqual(
      expect.arrayContaining([
        'popup=yes',
        'width=900',
        'height=720',
        'left=10',
        'top=20',
        'toolbar=no',
        'location=no',
        'menubar=no',
        'status=no',
        'scrollbars=yes',
        'resizable=yes',
      ]),
    )
  })

  it('setter ikke noopener, siden vi trenger referansen til vinduet for portalen', () => {
    expect(vindusegenskaper({ bredde: 1, hoyde: 1, left: 0, top: 0 })).not.toContain('noopener')
  })
})

describe('beregnPlassering', () => {
  const forelder = { screenX: 100, screenY: 50, outerWidth: 1600 }

  it('plasserer vinduet mot høyre kant av hovedvinduet', () => {
    expect(beregnPlassering(forelder, 900, 720, 0)).toEqual({ bredde: 900, hoyde: 720, left: 752, top: 146 })
  })

  it('forskyver hvert nye vindu slik at de ikke legger seg oppå hverandre', () => {
    const første = beregnPlassering(forelder, 900, 720, 0)
    const andre = beregnPlassering(forelder, 900, 720, 1)

    expect(andre.left).toBeLessThan(første.left)
    expect(andre.top).toBeGreaterThan(første.top)
  })

  it('starter kaskaden på nytt etter noen vinduer', () => {
    expect(beregnPlassering(forelder, 900, 720, 6)).toEqual(beregnPlassering(forelder, 900, 720, 0))
  })

  it('plasserer aldri vinduet utenfor skjermen', () => {
    const plassering = beregnPlassering({ screenX: 0, screenY: 0, outerWidth: 400 }, 900, 720, 3)
    expect(plassering.left).toBeGreaterThanOrEqual(0)
    expect(plassering.top).toBeGreaterThanOrEqual(0)
  })
})
