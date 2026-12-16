import { afterEach, describe, expect, it, vi } from 'vitest'
import { lukkAllePopoutVinduer, type PopoutInfo, registrerPopout } from './popout-register'

function lagPopout(): PopoutInfo {
  return {
    vindu: { close: vi.fn() } as unknown as Window,
    vedLukk: vi.fn(),
  }
}

afterEach(() => lukkAllePopoutVinduer())

describe('popout-register', () => {
  it('lukker alle registrerte vinduer og nullstiller eierne', () => {
    const a = lagPopout()
    const b = lagPopout()
    registrerPopout(a)
    registrerPopout(b)

    lukkAllePopoutVinduer()

    for (const info of [a, b]) {
      expect(info.vindu.close).toHaveBeenCalledOnce()
      expect(info.vedLukk).toHaveBeenCalledOnce()
    }
  })

  it('lukker ikke vinduer som er avregistrert', () => {
    const a = lagPopout()
    const avregistrer = registrerPopout(a)

    avregistrer()
    lukkAllePopoutVinduer()

    expect(a.vindu.close).not.toHaveBeenCalled()
    expect(a.vedLukk).not.toHaveBeenCalled()
  })

  it('lukker hvert vindu bare én gang', () => {
    const a = lagPopout()
    registrerPopout(a)

    lukkAllePopoutVinduer()
    lukkAllePopoutVinduer()

    expect(a.vindu.close).toHaveBeenCalledOnce()
  })
})
