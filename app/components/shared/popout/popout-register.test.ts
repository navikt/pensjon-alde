import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  abonnerPaPopouter,
  hentPopouter,
  lukkAllePopoutVinduer,
  type PopoutInfo,
  registrerPopout,
} from './popout-register'

function lagPopout(id: string): PopoutInfo {
  return {
    id,
    tittel: `Vindu ${id}`,
    vindu: { close: vi.fn(), focus: vi.fn() } as unknown as Window,
    åpnet: new Date('2026-01-01T10:00:00'),
    vedLukk: vi.fn(),
  }
}

afterEach(() => lukkAllePopoutVinduer())

describe('popout-register', () => {
  it('gir oversikt over registrerte vinduer i rekkefølgen de ble åpnet', () => {
    registrerPopout(lagPopout('a'))
    registrerPopout(lagPopout('b'))

    expect(hentPopouter().map(it => it.id)).toEqual(['a', 'b'])
  })

  it('fjerner vinduet fra oversikten ved avregistrering', () => {
    const avregistrer = registrerPopout(lagPopout('a'))
    registrerPopout(lagPopout('b'))

    avregistrer()

    expect(hentPopouter().map(it => it.id)).toEqual(['b'])
  })

  it('ignorerer avregistrering fra en eldre registrering med samme id', () => {
    const gammelAvregistrering = registrerPopout(lagPopout('a'))
    const ny = lagPopout('a')
    registrerPopout(ny)

    gammelAvregistrering()

    expect(hentPopouter()).toEqual([ny])
  })

  it('lukker alle vinduer og nullstiller eierne', () => {
    const a = lagPopout('a')
    const b = lagPopout('b')
    registrerPopout(a)
    registrerPopout(b)

    lukkAllePopoutVinduer()

    for (const info of [a, b]) {
      expect(info.vindu.close).toHaveBeenCalledOnce()
      expect(info.vedLukk).toHaveBeenCalledOnce()
    }
    expect(hentPopouter()).toEqual([])
  })

  it('varsler abonnenter ved endringer, og gir ny listereferanse', () => {
    const lytter = vi.fn()
    const avslutt = abonnerPaPopouter(lytter)
    const før = hentPopouter()

    registrerPopout(lagPopout('a'))

    expect(lytter).toHaveBeenCalledOnce()
    expect(hentPopouter()).not.toBe(før)
    avslutt()
  })

  it('gjør ingenting når det ikke finnes åpne vinduer', () => {
    const lytter = vi.fn()
    const avslutt = abonnerPaPopouter(lytter)

    lukkAllePopoutVinduer()

    expect(lytter).not.toHaveBeenCalled()
    avslutt()
  })
})
