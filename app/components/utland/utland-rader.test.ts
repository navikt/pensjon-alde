import { describe, expect, it } from 'vitest'
import type { Vandring } from './types'
import { tilAdresseRader, tilOpptjeningArRader, tilVandringRader, VANDRING_REGEL } from './utland-rader'

function lagVandring(overrides: Partial<Vandring>): Vandring {
  return {
    type: 'INNVANDRING',
    land: 'SWE',
    utledetDato: '1990-02-01',
    regel: 'BOSTEDSADRESSE_SAMME_GYLDIGHET',
    gyldighetstidspunkt: '1990-03-10',
    historisk: false,
    ...overrides,
  }
}

describe('tilVandringRader', () => {
  it('viser landnavn, type og datoene fra PDL', () => {
    const [rad] = tilVandringRader([lagVandring({ ajourholdstidspunkt: '1990-03-12' })])

    expect(rad).toEqual({
      id: 'INNVANDRING-0',
      type: 'Innvandring',
      land: 'Sverige',
      stedIUtlandet: null,
      utledetDato: '1990-02-01',
      regel: 'BOSTEDSADRESSE_SAMME_GYLDIGHET',
      gyldighetstidspunkt: '1990-03-10',
      ajourholdstidspunkt: '1990-03-12',
      utflyttingsdato: null,
      avvikerFraFolkeregisteret: true,
      historisk: false,
    })
  })

  it('markerer ikke avvik når utledet dato er lik gyldighetstidspunktet', () => {
    const [rad] = tilVandringRader([
      lagVandring({ type: 'UTVANDRING', utledetDato: '2020-08-01', gyldighetstidspunkt: '2020-08-01' }),
    ])

    expect(rad.type).toBe('Utvandring')
    expect(rad.avvikerFraFolkeregisteret).toBe(false)
  })

  it('markerer ikke avvik når en av datoene mangler', () => {
    expect(tilVandringRader([lagVandring({ gyldighetstidspunkt: null })])[0].avvikerFraFolkeregisteret).toBe(false)
    expect(tilVandringRader([lagVandring({ utledetDato: undefined })])[0].avvikerFraFolkeregisteret).toBe(false)
  })

  it('har forklaring for alle regler, og bare registrerte datoer regnes som sikre', () => {
    const sikre = Object.entries(VANDRING_REGEL)
      .filter(([, regel]) => regel.sikker)
      .map(([navn]) => navn)

    expect(sikre).toEqual(['UTFLYTTINGSDATO', 'BOSTEDSADRESSE_SAMME_GYLDIGHET'])
    for (const regel of Object.values(VANDRING_REGEL)) expect(regel.forklaring).not.toBe('')
  })
})

describe('tilAdresseRader', () => {
  const adresser = [
    {
      type: 'BOSTED' as const,
      adresse: 'Storgata 1',
      land: 'NOR',
      utenlandsk: false,
      fom: '2010-01-01',
      historisk: true,
    },
    {
      type: 'OPPHOLD' as const,
      adresse: 'Calle 1',
      land: 'ESP',
      utenlandsk: true,
      fom: '2022-01-01',
      historisk: false,
    },
    { type: 'KONTAKT' as const, land: 'NOR', utenlandsk: false, historisk: false },
  ]

  it('viser alle adressetyper med landnavn', () => {
    const rader = tilAdresseRader(adresser)

    expect(rader.map(it => [it.type, it.land, it.adresse])).toEqual([
      ['BOSTED', 'Norge', 'Storgata 1'],
      ['OPPHOLD', 'Spania', 'Calle 1'],
      ['KONTAKT', 'Norge', null],
    ])
  })

  it('filtrerer på adressetype', () => {
    expect(tilAdresseRader(adresser, ['BOSTED']).map(it => it.type)).toEqual(['BOSTED'])
  })
})

describe('tilOpptjeningArRader', () => {
  it('merker år under 1 G og år uten inntekt', () => {
    const rader = tilOpptjeningArRader([
      { ar: 2022, pensjonsgivendeInntekt: 0, grunnbelop: 109_784, underEnG: false },
      { ar: 2021, pensjonsgivendeInntekt: 50_000, grunnbelop: 104_716, underEnG: true },
      { ar: 2020, pensjonsgivendeInntekt: 500_000, grunnbelop: 100_853, pensjonspoeng: 3.5, underEnG: false },
      { ar: 2019, underEnG: false },
    ])

    expect(rader.map(it => [it.ar, it.merknad])).toEqual([
      [2022, 'INGEN_INNTEKT'],
      [2021, 'UNDER_1G'],
      [2020, null],
      [2019, 'INGEN_INNTEKT'],
    ])
    expect(rader[2]).toEqual({
      id: '2020',
      ar: 2020,
      pensjonsgivendeInntekt: 500_000,
      grunnbelop: 100_853,
      pensjonspoeng: 3.5,
      merknad: null,
    })
  })
})
