import { describe, expect, it } from 'vitest'
import { gjeldendeKapitler } from '../opphold/bruk-dato'
import { finnOppholdINorge } from '../opphold/opphold-i-norge'
import mocks from '../registrere-trygdetid.mock'
import { type TrygdetidPeriode, tilTrygdetidstabell } from '../trygdetid-perioder'
import { lagPeriodeBegrunnelse, medKontekst, samletStatus, årsintervaller } from './periode-begrunnelse'

const I_DAG = '2026-05-01'
const landnavn = (kode: string | null | undefined) => kode ?? null

function begrunnelser(scenario: keyof typeof mocks) {
  const { grunnlag, vurdering } = mocks[scenario]
  const opphold = finnOppholdINorge(grunnlag)
  const { perioder } = tilTrygdetidstabell(vurdering?.vurdering ?? null, gjeldendeKapitler(grunnlag.dato16år))
  return perioder.map(p => lagPeriodeBegrunnelse(p, grunnlag, opphold, landnavn, I_DAG))
}

const periode = (fomDato: string | null, tomDato: string | null): TrygdetidPeriode => ({
  uuid: 'x',
  fomDato,
  tomDato,
  grunnlagKildeCode: 'SAKSB',
  lengde: null,
})

describe('lagPeriodeBegrunnelse', () => {
  it('støtter perioden for bruker som har bodd i Norge hele livet', () => {
    const [b] = begrunnelser('bosattHeleLivet')
    expect(b.fom.treff[0].kilde).toBe('Fylte 16 år')
    expect(b.tom.treff[0].kilde).toBe('Utgangen av året fyller 66')
    expect(b.dekning?.hull).toEqual([])
    expect(samletStatus(b.funn)).toBe('success')
  })

  it('finner kilden for fra og med og til og med fra bostedsadressene', () => {
    const [første] = begrunnelser('standard')
    expect(første.fom.treff.map(t => t.kilde)).toContain('Bostedsadresse, flyttedato')
    expect(første.tom.treff.map(t => t.kilde)).toContain('Bostedsadresse, gyldig til')
    expect(første.opphold?.nummer).toBe(1)
  })

  it('bruker flyttedatoen bruker oppga når adressen dekker perioden', () => {
    const [første] = begrunnelser('standard')
    expect(første.dekning?.hull).toEqual([])
  })

  it('advarer om utflytting inne i perioden', () => {
    const [første] = begrunnelser('standard')
    expect(første.funn).toContainEqual({
      status: 'warning',
      tekst: 'Utflytting SYR 20.05.2008 i perioden',
    })
  })

  it('advarer om utenlandsopphold i søknaden inne i perioden', () => {
    const [, andre] = begrunnelser('standard')
    expect(andre.utenlandsopphold.map(o => o.land)).toEqual(['TUR'])
    expect(andre.funn.some(f => f.status === 'warning' && f.tekst === 'Søknad: bodd TUR 01.02.2016–15.08.2016')).toBe(
      true,
    )
  })

  it('forklarer perioder delt rundt et utenlandsopphold med datoene fra søknaden', () => {
    const [, før, etter] = begrunnelser('påbegyntVurdering')
    expect(før.tom.treff[0]).toMatchObject({
      kilde: 'Søknad, utenlandsopphold',
      detalj: 'TUR',
      kildedato: '2016-02-01',
    })
    expect(etter.fom.treff[0]).toMatchObject({
      kilde: 'Søknad, utenlandsopphold',
      detalj: 'TUR',
      kildedato: '2016-08-15',
    })
    expect(før.utenlandsopphold).toEqual([])
  })

  it('nedgraderer utenlandsopphold når MEDL viser medlemskap i oppholdet', () => {
    const [første] = begrunnelser('mangeFlyttinger')
    const søknad = første.funn.find(f => f.tekst.startsWith('Søknad: bodd/arbeid NLD'))
    expect(søknad?.status).toBe('info')
    expect(søknad?.tekst).toContain('(medlem iflg. MEDL)')
  })

  it('viser nærmeste kilde når datoen er satt manuelt', () => {
    const { grunnlag } = mocks.standard
    const b = lagPeriodeBegrunnelse(
      periode('1991-03-01', '2008-05-31'),
      grunnlag,
      finnOppholdINorge(grunnlag),
      landnavn,
      I_DAG,
    )
    expect(b.fom.treff).toEqual([])
    expect(b.fom.nærmeste?.avvikDager).toBeDefined()
    expect(b.funn[0]).toMatchObject({ status: 'warning' })
    expect(b.funn[0].tekst).toContain('Fom: ingen kilde. Nærmest')
  })

  it('finner hull i norsk bostedsadresse', () => {
    const { grunnlag } = mocks.standard
    const b = lagPeriodeBegrunnelse(
      periode('1991-02-15', '2012-12-31'),
      grunnlag,
      finnOppholdINorge(grunnlag),
      landnavn,
      I_DAG,
    )
    expect(b.dekning?.hull).toEqual([{ fom: '2008-06-01', tom: '2012-12-31' }])
    expect(b.funn.find(f => f.tekst.startsWith('Norsk bostedsadresse 7'))).toMatchObject({ status: 'warning' })
  })

  it('gir opptjening per år, og markerer år som ikke er fastsatt', () => {
    const [, andre] = begrunnelser('standard')
    expect(andre.opptjening[0].ar).toBe(2013)
    expect(andre.opptjening.at(-1)).toMatchObject({ ar: 2028, status: 'IKKE_FASTSATT' })
    expect(andre.opptjening.find(a => a.ar === 2020)?.status).toBe('INNTEKT')
  })

  it('melder at datoer mangler, uten å regne på perioden', () => {
    const { grunnlag } = mocks.kanttilfeller
    const b = lagPeriodeBegrunnelse(periode('1996-01-01', null), grunnlag, finnOppholdINorge(grunnlag), landnavn, I_DAG)
    expect(b.funn).toContainEqual({ status: 'warning', tekst: 'Tom mangler' })
    expect(b.dekning).toBeNull()
    expect(b.opptjening).toEqual([])
  })

  it('melder at adressehistorikken mangler', () => {
    const [b] = begrunnelser('utenAdressehistorikk')
    expect(b.harAdressehistorikk).toBe(false)
    expect(b.funn.some(f => f.tekst.startsWith('Ingen adressehistorikk'))).toBe(true)
  })
})

describe('årsintervaller', () => {
  it('slår sammen sammenhengende år', () => {
    expect(årsintervaller([1995, 1990, 1991, 1992])).toEqual(['1990–1992', '1995'])
  })
})

describe('medKontekst', () => {
  const periode = { fom: '2000-01-01', tom: '2000-12-31' }
  const rad = (fom: string, tom: string | null) => ({ fom, tom })

  it('tar med nærmeste rad før og etter perioden', () => {
    const rader = [
      rad('1990-01-01', '1990-12-31'),
      rad('1995-01-01', '1995-12-31'),
      rad('1998-01-01', '1998-12-31'),
      rad('2000-03-01', '2000-04-01'),
      rad('2001-01-01', '2001-02-01'),
      rad('2002-01-01', '2002-02-01'),
      rad('2005-01-01', '2005-02-01'),
    ]
    expect(medKontekst(rader, r => r, periode).map(r => `${r.plassering} ${r.verdi.fom}`)).toEqual([
      'FØR 1998-01-01',
      'I 2000-03-01',
      'ETTER 2001-01-01',
    ])
  })

  it('regner åpne rader som overlappende', () => {
    expect(medKontekst([rad('1990-01-01', null)], r => r, periode)[0].plassering).toBe('I')
  })
})

describe('kontekst i begrunnelsen', () => {
  it('viser året før og etter perioden i opptjeningen', () => {
    const [, andre] = begrunnelser('standard')
    const før = andre.kontekst.opptjening.filter(r => r.plassering === 'FØR').map(r => r.verdi.ar)
    expect(før).toEqual([2012])
    expect(andre.opptjening[0].ar).toBe(2013)
  })

  it('viser adressen før perioden nedtonet, uten å regne den med i dekningen', () => {
    const [, andre] = begrunnelser('standard')
    expect(andre.kontekst.adresser.filter(r => r.plassering === 'FØR').at(-1)?.verdi.adresse).toContain('Fjellgata 3')
    expect(andre.adresser.map(a => a.adresse)).toEqual(['Kirkegata 8, 3015 Drammen'])
  })
})
