import { describe, expect, it } from 'vitest'
import type { Adressehistorikk, HistoriskAdresse } from '../types'
import { lagLandnavn } from './landnavn'
import { tilAdresseRader, tilVandringRader } from './utland-rader'

const landnavn = lagLandnavn({ NOR: 'Norge', SWE: 'Sverige', SYR: 'Syria' })

describe('tilVandringRader', () => {
  it('slår sammen inn- og utflytting med landnavn', () => {
    const rader = tilVandringRader(
      [{ fraflyttingsland: 'SYR', gyldighetstidspunkt: '1991-03-04', ajourholdstidspunkt: '1991-03-06' }],
      [
        {
          tilflyttingsland: 'SWE',
          utflyttingsdato: '2008-06-01',
          gyldighetstidspunkt: '2008-06-01',
          ajourholdstidspunkt: '2008-05-20',
        },
      ],
      landnavn,
    )

    expect(rader).toEqual([
      { id: 'inn-0', type: 'Innflytting', land: 'Syria', dato: '1991-03-04' },
      { id: 'ut-0', type: 'Utflytting', land: 'Sverige', dato: '2008-06-01' },
    ])
  })

  it('bruker gyldighetstidspunktet når utflyttingsdato mangler', () => {
    const [rad] = tilVandringRader(
      [],
      [
        {
          tilflyttingsland: 'SWE',
          utflyttingsdato: null,
          gyldighetstidspunkt: '2008-06-03',
          ajourholdstidspunkt: '2008-05-20',
        },
      ],
      landnavn,
    )
    expect(rad.dato).toBe('2008-06-03')
  })

  it('beholder null når landet mangler', () => {
    const [rad] = tilVandringRader(
      [{ fraflyttingsland: null, gyldighetstidspunkt: null, ajourholdstidspunkt: null }],
      [],
      landnavn,
    )
    expect(rad.land).toBeNull()
  })
})

function norskAdresse(adresse: string, fom: string, tom: string | null): HistoriskAdresse {
  return {
    adresse,
    adresselinjer: [adresse],
    detaljer: {
      type: 'vegadresse',
      matrikkelId: null,
      adressenavn: null,
      husnummer: null,
      husbokstav: null,
      postnummer: null,
      poststed: null,
      tilleggsnavn: null,
      kommunenummer: null,
      bruksenhetsnummer: null,
      bydelsnummer: null,
      koordinater: null,
    },
    tilleggsdata: {
      angittFlyttedato: fom,
      gyldigFraOgMed: fom,
      gyldigTilOgMed: tom,
      coAdressenavn: null,
      oppholdAnnetSted: null,
      kontaktadressetype: null,
    },
  }
}

const historikk: Adressehistorikk = {
  bostedsadresser: [norskAdresse('Tøyengata 12, 0190 Oslo', '1991-03-04', '2008-05-31')],
  kontaktadresser: [
    {
      adresse: '',
      adresselinjer: ['Baron Street 1', 'Aleppo'],
      detaljer: {
        type: 'utenlandskAdresseIFrittFormat',
        adresselinje1: 'Baron Street 1',
        adresselinje2: null,
        adresselinje3: null,
        postkode: null,
        bySted: 'Aleppo',
        landkode: 'SYR',
      },
      tilleggsdata: null,
    },
  ],
  oppholdsadresser: [norskAdresse('Kirkegata 8, 3015 Drammen', '2013-01-20', null)],
}

describe('tilAdresseRader', () => {
  it('flater ut adressehistorikken og utleder land og status', () => {
    const rader = tilAdresseRader(historikk, landnavn, undefined, '2025-01-01')

    expect(rader).toEqual([
      {
        id: 'BOSTED-0',
        type: 'BOSTED',
        land: 'Norge',
        adresse: 'Tøyengata 12, 0190 Oslo',
        utenlandsk: false,
        angittFlyttedato: '1991-03-04',
        fom: '1991-03-04',
        tom: '2008-05-31',
        historisk: true,
      },
      {
        id: 'KONTAKT-0',
        type: 'KONTAKT',
        land: 'Syria',
        adresse: 'Baron Street 1, Aleppo',
        utenlandsk: true,
        angittFlyttedato: null,
        fom: null,
        tom: null,
        historisk: false,
      },
      {
        id: 'OPPHOLD-0',
        type: 'OPPHOLD',
        land: 'Norge',
        adresse: 'Kirkegata 8, 3015 Drammen',
        utenlandsk: false,
        angittFlyttedato: '2013-01-20',
        fom: '2013-01-20',
        tom: null,
        historisk: false,
      },
    ])
  })

  it('filtrerer på type', () => {
    expect(tilAdresseRader(historikk, landnavn, ['KONTAKT']).map(rad => rad.id)).toEqual(['KONTAKT-0'])
  })

  it('gir tom liste når adressehistorikken mangler', () => {
    expect(tilAdresseRader(undefined, landnavn)).toEqual([])
  })
})
