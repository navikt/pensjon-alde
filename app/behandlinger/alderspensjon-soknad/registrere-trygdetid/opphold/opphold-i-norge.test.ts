import { describe, expect, it } from 'vitest'
import mocks from '../registrere-trygdetid.mock'
import { avvikDager, finnOppholdINorge, foreslåttDato, type Grense } from './opphold-i-norge'

const opphold = (scenario: keyof typeof mocks) => finnOppholdINorge(mocks[scenario].grunnlag)
const datoer = (grense: Grense) => grense.kandidater.map(k => `${k.kilde}=${k.dato}`)

describe('finnOppholdInorge', () => {
  it('bosatt hele livet: ett opphold fra 16 år til sluttdato, uten avvik', () => {
    const [o, ...resten] = opphold('bosattHeleLivet')
    expect(resten).toEqual([])
    expect(o.start.type).toBe('FYLTE_16')
    expect(o.slutt.type).toBe('SLUTTDATO')
    expect(foreslåttDato(o.start)).toBe('1976-03-15')
    expect(foreslåttDato(o.slutt)).toBe('2026-12-31')
    expect(avvikDager(o.start)).toBe(0)
  })

  it('anbefaler oppgitt flyttedato for innreise, og viser når kildene spriker', () => {
    const [første, andre] = opphold('standard')
    expect(første.start.type).toBe('INNREISE')
    expect(første.start.land).toBe('SYR')
    expect(datoer(første.start)).toEqual([
      'ADRESSE_FLYTTEDATO=1991-02-15',
      'ADRESSE_GYLDIG_FRA=1991-03-04',
      'SOKNAD=1990-11-12',
      'PDL_REGISTRERT=1991-03-06',
    ])
    expect(foreslåttDato(første.start)).toBe('1991-02-15')
    expect(avvikDager(første.start)).toBe(112)
    expect(andre.slutt.type).toBe('SLUTTDATO')
  })

  it('holder registreringstidspunktet i Folkeregisteret utenfor avviket', () => {
    const [første] = opphold('standard')
    expect(første.slutt.kandidater.find(k => k.kilde === 'PDL_REGISTRERT')).toMatchObject({
      dato: '2008-05-20',
      advarsel: expect.stringContaining('ikke når flyttingen skjedde'),
    })
    expect(avvikDager(første.slutt)).toBe(0)
  })

  it('bruker opphør av siste norske adresse når utflyttingsdato mangler', () => {
    const [første] = opphold('standard')
    expect(foreslåttDato(første.slutt)).toBe('2008-05-31')
    expect(første.slutt.kandidater.find(k => k.anbefalt)?.kilde).toBe('ADRESSE_GYLDIG_TIL')
  })

  it('anbefaler utflyttingsdato (dagen før) når den finnes', () => {
    const andre = opphold('mangeFlyttinger')[1]
    expect(andre.slutt.kandidater[0]).toMatchObject({
      kilde: 'PDL_UTFLYTTINGSDATO',
      dato: '1984-01-14',
      kildedato: '1984-01-15',
      anbefalt: true,
    })
  })

  it('viser utenlandsopphold i søknaden som ikke er meldt som flytting', () => {
    expect(opphold('standard')[1].utenlandsoppholdInnenfor.map(u => u.land)).toEqual(['TUR'])
    expect(opphold('mangeFlyttinger')[0].utenlandsoppholdInnenfor.map(u => u.land)).toEqual(['NLD'])
  })

  it('finner ett opphold per sammenhengende periode med norsk bostedsadresse', () => {
    expect(opphold('mangeFlyttinger')).toHaveLength(10)
    expect(opphold('utvandretOgReturnert')).toHaveLength(3)
    expect(opphold('eosArbeidstaker')).toHaveLength(2)
  })

  it('sier fra når det ikke finnes utflytting med dato nær utreisen', () => {
    const [første] = opphold('utvandretOgReturnert')
    expect(første.slutt.land).toBe('USA')
    expect(første.slutt.merknader.map(m => m.tekst)).toContainEqual(
      expect.stringContaining('Ingen utflytting i PDL med dato nær utreisen'),
    )
  })

  it('advarer om administrativ utflytting til ukjent land', () => {
    const [første] = opphold('kanttilfeller')
    expect(første.slutt.land).toBe('XUK')
    expect(første.slutt.merknader[0]).toMatchObject({
      status: 'warning',
      tekst: expect.stringContaining('trolig administrativ'),
    })
  })

  it('viser kilder uten dato og anbefaler gyldig fra når flyttedato mangler', () => {
    const [første] = opphold('kanttilfeller')
    expect(første.start.kandidater.find(k => k.kilde === 'ADRESSE_FLYTTEDATO')?.dato).toBeNull()
    expect(foreslåttDato(første.start)).toBe('1979-06-01')
  })

  it('bygger opphold fra registrerte perioder når adressehistorikken mangler', () => {
    const resultat = opphold('utenAdressehistorikk')
    expect(resultat).toHaveLength(2)
    expect(resultat.every(o => o.utenAdresser)).toBe(true)
    expect(datoer(resultat[0].start)).toEqual(['SOKNAD=1990-11-12', 'PDL_REGISTRERT=1991-03-06'])
  })

  it('tar med MEDL-perioder som overlapper oppholdet', () => {
    const medlemskap = opphold('kanttilfeller').flatMap(o => o.medlemskap)
    expect(medlemskap.length).toBeGreaterThan(0)
  })
})
