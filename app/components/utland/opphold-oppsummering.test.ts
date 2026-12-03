import { describe, expect, it } from 'vitest'
import mocks from '~/behandlinger/alderspensjon-soknad/registrere-trygdetid/registrere-trygdetid.mock'
import { finnRegistrertPeriode, oppsummerOpphold, type RegistrertPeriode } from './opphold-oppsummering'
import type { OppholdINorge } from './types'

const { grunnlag } = mocks.standard
const opphold = grunnlag.trygdetidUtland?.opphold ?? []
const registrerte = grunnlag.kapittel19.perioder

const tekster = (oppsummering: ReturnType<typeof oppsummerOpphold>[number]) =>
  oppsummering.merknader.map(merknad => `${merknad.status}: ${merknad.tekst}`)

describe('oppsummerOpphold', () => {
  const [forste, andre, tredje] = oppsummerOpphold(opphold, registrerte, grunnlag.dato16år)

  it('gir ingen merknader når kildene og registrert periode stemmer', () => {
    expect(forste.fom).toBe('1976-03-15')
    expect(forste.tom).toBe('1985-08-31')
    expect(forste.registrertPeriode?.fomDato).toBe('1976-03-15')
    expect(forste.merknader).toEqual([])
  })

  it('viser sprik mellom kildene og frivillig medlemskap ved utreise', () => {
    expect(tekster(andre)).toEqual([
      'warning: Kildene for innreisen spriker med 21 dager (20.05.1992 – 10.06.1992).',
      'warning: Kildene for utreisen spriker med 5 dager (14.08.1995 – 19.08.1995).',
      'info: Registrert periode fortsetter etter utreisen. MEDL viser frivillig medlemskap fra 15.08.1995, så dette kan være riktig.',
    ])
    expect(andre.innreise?.registrertDato).toBe('1992-06-01')
  })

  it('viser at registrert periode løper gjennom utenlandsoppholdet', () => {
    expect(tredje.tom).toBeNull()
    expect(tekster(tredje)).toContain(
      'info: Registrert periode starter 01.06.1992, før innreisen, og løper gjennom utenlandsoppholdet.',
    )
  })

  it('advarer når registrert dato ikke stemmer med noen kilde', () => {
    const endret = registrerte.map(periode =>
      periode.fomDato === '1992-06-01' ? { ...periode, fomDato: '1992-06-05' } : periode,
    )
    const [, andreEndret] = oppsummerOpphold(opphold, endret, grunnlag.dato16år)
    expect(tekster(andreEndret)).toContain('warning: Registrert fra og med 05.06.1992 stemmer ikke med noen kilde.')
  })

  it('advarer når ingen registrert periode dekker oppholdet', () => {
    const [forsteUten] = oppsummerOpphold(opphold, [], grunnlag.dato16år)
    expect(tekster(forsteUten)).toEqual(['warning: Ingen registrert trygdetidsperiode i Norge dekker oppholdet.'])
  })

  it('advarer når en kilde mangler dato', () => {
    const utenPdlDato: OppholdINorge = {
      id: 'x',
      innreise: {
        type: 'INNREISE',
        land: 'SWE',
        foreslattDato: '2000-01-01',
        samsvar: true,
        kandidater: [
          { kilde: 'PDL_INNVANDRING', dato: null, kildedato: null },
          { kilde: 'SOKNAD', dato: '2000-01-01', kildedato: '1999-12-31' },
        ],
      },
      utreise: null,
    }
    const [oppsummering] = oppsummerOpphold([utenPdlDato], [], null)
    expect(tekster(oppsummering)).toContain('warning: PDL innvandring mangler dato for innreisen.')
  })
})

describe('finnRegistrertPeriode', () => {
  const periode = (land: string, fomDato: string, tomDato: string | null, state = 'UENDRET'): RegistrertPeriode => ({
    land,
    fomDato,
    tomDato,
    state,
  })

  it('velger norsk, ikke-fjernet periode som overlapper', () => {
    const perioder = [
      periode('SWE', '1990-01-01', '1995-01-01'),
      periode('NOR', '1990-01-01', '1995-01-01', 'FJERNET'),
      periode('NOR', '1991-01-01', null),
    ]
    expect(finnRegistrertPeriode(perioder, '1992-01-01', '1993-01-01')?.fomDato).toBe('1991-01-01')
    expect(finnRegistrertPeriode(perioder, '1980-01-01', '1985-01-01')).toBeNull()
  })
})
