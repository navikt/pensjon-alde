import { describe, expect, it } from 'vitest'
import type { AktivitetVurdering, Validering } from '~/types/vurdering'
import { beregnLengde } from './lengde'
import {
  finnBackendfeil,
  finnLagringsstatus,
  fjernPeriode,
  nyPeriode,
  nyPeriodeDto,
  oppdaterPeriode,
  parseVurdering,
  signaturer,
  type Tekster,
  tilTekster,
  tilTrygdetidstabell,
  tilVurderingPayload,
} from './trygdetid-perioder'
import type { RegistrerTrygdetidVurdering, TrygdetidPeriodeDto } from './types'

const eksisterende: TrygdetidPeriodeDto = {
  uuid: 'a',
  trygdetidsgrunnlagId: 1,
  state: 'UENDRET',
  land: 'NOR',
  fomDato: '2000-01-01',
  tomDato: '2010-12-31',
  poengIInnAr: true,
  poengIUtAr: false,
  ikkeProRata: false,
  endretAv: 'Z999999',
  grunnlagKildeCode: 'PEN',
  versjon: 1,
}

function vurdering(perioder: TrygdetidPeriodeDto[]): RegistrerTrygdetidVurdering {
  return { perioder }
}

describe('tilTrygdetidstabell', () => {
  it('lager én rad per periode fra PEN', () => {
    expect(tilTrygdetidstabell(vurdering([eksisterende]).perioder)).toEqual([
      { uuid: 'a', fomDato: '2000-01-01', tomDato: '2010-12-31', grunnlagKildeCode: 'PEN' },
    ])
  })

  it('viser ikke fjernede perioder', () => {
    const ny = { ...nyPeriodeDto('ny'), fomDato: '2020-01-01' }
    const rader = tilTrygdetidstabell(vurdering([{ ...eksisterende, state: 'FJERNET' }, ny]).perioder)
    expect(rader.map(p => p.uuid)).toEqual(['ny'])
  })
})

describe('tilVurderingPayload', () => {
  const opprinnelig = vurdering([eksisterende])
  const rader = tilTrygdetidstabell(opprinnelig.perioder)
  const tomme: Tekster = { begrunnelse: null, tekstIBrev: null }
  const perioder = (...args: Parameters<typeof tilVurderingPayload>) => tilVurderingPayload(...args).data.perioder

  it('gir samme perioder tilbake når ingenting er endret', () => {
    expect(perioder(rader, opprinnelig, tomme)).toEqual([eksisterende])
  })

  it('sender bare feltene PEN kjenner', () => {
    const payload = tilVurderingPayload(rader, opprinnelig, tomme)
    expect(Object.keys(payload).sort()).toEqual(['begrunnelse', 'data'])
    expect(Object.keys(payload.data)).toEqual(['perioder'])
    expect(Object.keys(payload.data.perioder[0]).sort()).toEqual(Object.keys(eksisterende).sort())
  })

  it('skriver endrede datoer til perioden med samme uuid og beholder resten', () => {
    const endret = oppdaterPeriode(rader, 'a', { tomDato: '2011-12-31' })
    expect(perioder(endret, opprinnelig, tomme)).toEqual([{ ...eksisterende, tomDato: '2011-12-31' }])
  })

  it('legger til nye rader med verdiene PEN krever', () => {
    const medNy = [...rader, { ...nyPeriode('ny'), fomDato: '2020-01-01', tomDato: '2020-12-31' }]
    expect(perioder(medNy, opprinnelig, tomme)[1]).toEqual({
      ...nyPeriodeDto('ny'),
      fomDato: '2020-01-01',
      tomDato: '2020-12-31',
    })
  })

  it('markerer fjernede perioder fra PEN som FJERNET og dropper fjernede nye perioder', () => {
    const medNy = vurdering([eksisterende, { ...nyPeriodeDto('ny'), fomDato: '2020-01-01', tomDato: '2020-12-31' }])
    const fjernet = fjernPeriode(fjernPeriode(tilTrygdetidstabell(medNy.perioder), 'ny'), 'a')
    expect(perioder(fjernet, medNy, tomme)).toEqual([{ ...eksisterende, state: 'FJERNET' }])
  })

  it('beholder perioder som allerede er fjernet', () => {
    const medFjernet = vurdering([{ ...eksisterende, state: 'FJERNET' }])
    expect(perioder([], medFjernet, tomme)).toEqual([{ ...eksisterende, state: 'FJERNET' }])
  })

  it('parser payload tilbake', () => {
    const payload = tilVurderingPayload(rader, opprinnelig, tomme)
    expect(parseVurdering(JSON.stringify(payload))).toEqual(payload)
    expect(parseVurdering(JSON.stringify(opprinnelig))).toBeNull()
    expect(parseVurdering(JSON.stringify({ data: { kapittel19: { perioder: [] } } }))).toBeNull()
    expect(parseVurdering('ugyldig')).toBeNull()
    expect(parseVurdering(null)).toBeNull()
  })

  it('sender begrunnelsen ved siden av vurderingen', () => {
    const payload = tilVurderingPayload(rader, opprinnelig, { begrunnelse: 'Notat', tekstIBrev: null })
    expect(payload.begrunnelse).toBe('Notat')
    expect(payload.data).not.toHaveProperty('begrunnelse')
    expect(parseVurdering(JSON.stringify(payload))).toEqual(payload)
  })

  it('sender ikke tekst i brev, siden PEN ikke kjenner feltet ennå', () => {
    const payload = tilVurderingPayload(rader, opprinnelig, { begrunnelse: null, tekstIBrev: 'Ny brevtekst' })
    expect(payload.data).not.toHaveProperty('tekstIBrev')
    const medTekstIBrev = { ...payload, data: { ...payload.data, tekstIBrev: 'x' } }
    expect(parseVurdering(JSON.stringify(medTekstIBrev))?.data).not.toHaveProperty('tekstIBrev')
  })
})

describe('tilTekster', () => {
  it('henter begrunnelsen fra metadataen og tekst i brev fra vurderingen', () => {
    const lagret = {
      vurdering: { ...vurdering([eksisterende]), tekstIBrev: 'Brevtekst' },
      begrunnelse: 'Notat',
      validering: null,
      vurdertTidspunkt: null,
      vurdertAvBrukerId: null,
      vurdertAvBrukerNavn: null,
    }
    expect(tilTekster(lagret)).toEqual({ begrunnelse: 'Notat', tekstIBrev: 'Brevtekst' })
    expect(tilTekster(null)).toEqual({ begrunnelse: null, tekstIBrev: null })
  })
})

describe('trygdetid-perioder', () => {
  it('nye perioder er lagt til av saksbehandler', () => {
    expect(nyPeriode('ny-1')).toEqual({ uuid: 'ny-1', fomDato: null, tomDato: null, grunnlagKildeCode: 'SAKSB' })
    expect(nyPeriodeDto('ny-2')).toMatchObject({ state: 'LAGT_TIL', land: 'NOR', ikkeProRata: false })
  })
})

describe('beregnLengde', () => {
  it('regner lengden fra datoene, slik PEN gjør', () => {
    expect(beregnLengde('2000-01-01', '2010-12-31')).toEqual({ ar: 11, mnd: 0, dager: 0 })
    expect(beregnLengde('2000-01-15', '2000-03-14')).toEqual({ ar: 0, mnd: 2, dager: 0 })
  })

  it('gir null når en dato mangler eller er ugyldig', () => {
    expect(beregnLengde(null, '2010-12-31')).toBeNull()
    expect(beregnLengde('2011-01-01', '2010-12-31')).toBeNull()
    expect(beregnLengde('2000-01', '2010-12-31')).toBeNull()
  })
})

describe('finnLagringsstatus', () => {
  const rad = { ...nyPeriode('a'), fomDato: '2000-01-01' }
  const lagret = signaturer([rad])
  const endret = { ...rad, tomDato: '2001-01-01' }
  const sendt = signaturer([endret])

  it('er lagret når raden er lik siste lagring', () => {
    expect(finnLagringsstatus(rad, { lagret, sendt: null, lagrer: false, feilet: false })).toBe('LAGRET')
  })

  it('er ikke lagret når raden er endret og ikke sendt', () => {
    expect(finnLagringsstatus(endret, { lagret, sendt: null, lagrer: false, feilet: false })).toBe('IKKE_LAGRET')
    expect(finnLagringsstatus(nyPeriode('ny'), { lagret, sendt: null, lagrer: false, feilet: false })).toBe(
      'IKKE_LAGRET',
    )
  })

  it('lagrer mens raden er sendt, og feiler når lagringen feilet', () => {
    expect(finnLagringsstatus(endret, { lagret, sendt, lagrer: true, feilet: false })).toBe('LAGRER')
    expect(finnLagringsstatus(endret, { lagret, sendt, lagrer: false, feilet: true })).toBe('FEILET')
  })
})

describe('finnBackendfeil', () => {
  const lagret = (
    perioder: TrygdetidPeriodeDto[],
    validering: Validering | null,
  ): AktivitetVurdering<RegistrerTrygdetidVurdering> => ({
    vurdering: { perioder },
    validering,
    begrunnelse: null,
    vurdertTidspunkt: null,
    vurdertAvBrukerId: null,
    vurdertAvBrukerNavn: null,
  })

  const fjernet: TrygdetidPeriodeDto = { ...eksisterende, uuid: 'fjernet', state: 'FJERNET' }
  const ny: TrygdetidPeriodeDto = { ...nyPeriodeDto('ny'), fomDato: '2005-01-01' }

  it('gir ingen feil uten vurdering eller validering', () => {
    expect(finnBackendfeil(null)).toEqual({ perRad: new Map(), generelle: [] })
    expect(finnBackendfeil(lagret([eksisterende], null))).toEqual({ perRad: new Map(), generelle: [] })
  })

  it('kobler feil til raden via indeksen i den lagrede vurderingen, ikke rekkefølgen i tabellen', () => {
    const { perRad } = finnBackendfeil(
      lagret([fjernet, eksisterende, ny], {
        feil: [
          { melding: 'Dato er påkrevd', felt: 'perioder[2].tomDato' },
          { melding: 'Perioden overlapper med annen periode', felt: 'perioder[1]' },
        ],
      }),
    )
    expect(perRad.get('ny')).toEqual({ tomDato: 'Dato er påkrevd' })
    expect(perRad.get('a')).toEqual({ periode: 'Perioden overlapper med annen periode' })
  })

  it('fjerner duplikater', () => {
    const overlapp = { melding: 'Perioden overlapper med annen periode', felt: 'perioder[0]' }
    const { perRad } = finnBackendfeil(lagret([eksisterende], { feil: [overlapp, overlapp] }))
    expect(perRad.get('a')).toEqual({ periode: 'Perioden overlapper med annen periode' })
  })

  it('viser feil uten felt, med ukjent felt eller på fjernede perioder som generelle feil', () => {
    const { perRad, generelle } = finnBackendfeil(
      lagret([fjernet, eksisterende], {
        feil: [
          { melding: 'Noe gikk galt' },
          { melding: 'Ukjent', felt: 'tekstIBrev' },
          { melding: 'Utenfor', felt: 'perioder[5].fomDato' },
          { melding: 'Dato er påkrevd', felt: 'perioder[0].fomDato' },
          { melding: 'Noe gikk galt', felt: null },
        ],
      }),
    )
    expect(perRad.size).toBe(0)
    expect(generelle).toEqual(['Noe gikk galt', 'Ukjent', 'Utenfor', 'En fjernet periode: Dato er påkrevd'])
  })
})
