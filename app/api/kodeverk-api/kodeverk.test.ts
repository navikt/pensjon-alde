import { beforeEach, describe, expect, it, vi } from 'vitest'
import { type BetydningerRespons, finnTerm, tilKodeverk } from './kodeverk'

vi.mock('~/auth/auth.server', () => ({
  requireAccessToken: vi.fn().mockResolvedValue('test-token'),
}))

vi.mock('~/utils/env.server', () => ({
  isMockEnv: false,
  kodeverkEnv: { url: 'https://kodeverk', scope: 'kodeverk-scope' },
}))

const respons: BetydningerRespons = {
  betydninger: {
    NOR: [
      { gyldigFra: '1900-01-01', gyldigTil: '9999-12-31', beskrivelser: { nb: { term: 'Norge', tekst: 'Norge' } } },
    ],
    YUG: [
      {
        gyldigFra: '1900-01-01',
        gyldigTil: '2003-02-03',
        beskrivelser: {
          nb: { term: 'Jugoslavia', tekst: 'Jugoslavia' },
          en: { term: 'Yugoslavia', tekst: 'Yugoslavia' },
        },
      },
    ],
    SWE: [
      { gyldigFra: '1900-01-01', gyldigTil: '1999-12-31', beskrivelser: { nb: { term: 'Sverige gammel', tekst: '' } } },
      { gyldigFra: '2000-01-01', gyldigTil: '9999-12-31', beskrivelser: { nb: { term: 'Sverige', tekst: 'Sverige' } } },
    ],
  },
}

describe('tilKodeverk', () => {
  it('velger betydningen som gjelder på datoen og sorterer på term', () => {
    const kodeverk = tilKodeverk('Landkoder', respons, { dato: '2024-01-01' })
    expect(kodeverk.koder.map(k => k.term)).toEqual(['Jugoslavia', 'Norge', 'Sverige'])
  })

  it('bruker eldre betydning når datoen er historisk', () => {
    const kodeverk = tilKodeverk('Landkoder', respons, { dato: '1990-01-01' })
    expect(finnTerm(kodeverk, 'SWE')).toBe('Sverige gammel')
  })

  it('faller tilbake til nb når språket mangler', () => {
    const kodeverk = tilKodeverk('Landkoder', respons, { spraak: 'en' })
    expect(finnTerm(kodeverk, 'YUG')).toBe('Yugoslavia')
    expect(finnTerm(kodeverk, 'NOR')).toBe('Norge')
  })

  it('returnerer koden når den ikke finnes', () => {
    expect(finnTerm(tilKodeverk('Landkoder', respons), 'XXX')).toBe('XXX')
  })
})

describe('createKodeverkApi', () => {
  beforeEach(async () => {
    vi.restoreAllMocks()
    const { requireAccessToken } = await import('~/auth/auth.server')
    vi.mocked(requireAccessToken).mockResolvedValue('test-token')
    const { tømKodeverkCache } = await import('./index')
    tømKodeverkCache()
  })

  it('henter betydninger med kodeverk-scope og cacher svaret', async () => {
    const { requireAccessToken } = await import('~/auth/auth.server')
    const { createKodeverkApi } = await import('./index')
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async () => Response.json(respons, { headers: { 'content-type': 'application/json' } }))

    const api = createKodeverkApi({ request: new Request('https://app/x'), url: new URL('https://app/x') })
    const land = await api.hentKodeverk('Landkoder')
    await api.hentKodeverk('Landkoder')

    expect(fetchSpy).toHaveBeenCalledTimes(1)
    expect(String(fetchSpy.mock.calls[0][0])).toBe(
      'https://kodeverk/api/v1/kodeverk/Landkoder/koder/betydninger?spraak=nb',
    )
    expect(requireAccessToken).toHaveBeenCalledWith(expect.any(Request), expect.any(URL), { scope: 'kodeverk-scope' })
    expect(finnTerm(land, 'NOR')).toBe('Norge')
  })

  it('cacher ikke feil', async () => {
    const { createKodeverkApi } = await import('./index')
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response('nei', { status: 500 }))
      .mockResolvedValueOnce(Response.json(respons, { headers: { 'content-type': 'application/json' } }))

    const api = createKodeverkApi({ request: new Request('https://app/x'), url: new URL('https://app/x') })
    await expect(api.hentKodeverk('Landkoder')).rejects.toBeDefined()
    await expect(api.hentKodeverk('Landkoder')).resolves.toMatchObject({ navn: 'Landkoder' })
    expect(fetchSpy).toHaveBeenCalledTimes(2)
  })
})
