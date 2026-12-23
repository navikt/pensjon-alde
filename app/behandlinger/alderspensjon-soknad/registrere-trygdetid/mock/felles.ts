import type { AktivitetVurdering } from '~/types/vurdering'
import { lagPensjonspoeng } from '../grunnlag/test-data'
import type {
  AdressehistorikkTilleggsdata,
  Adresseopplysninger,
  Barn,
  HistoriskAdresse,
  Innflytting,
  Medlemskapsunntak,
  Pensjonspoeng,
  PeriodeState,
  RegistrerTrygdetidGrunnlag,
  RegistrerTrygdetidVurdering,
  TrygdetidPeriodeDto,
  Utenlandsopphold,
  Utflytting,
} from '../types'

export const GRUNNBELOP: Record<number, number> = {
  1976: 12000,
  1977: 13383,
  1978: 14550,
  1979: 15200,
  1980: 16633,
  1981: 18658,
  1982: 20667,
  1983: 22333,
  1984: 23667,
  1985: 25333,
  1986: 27433,
  1987: 29267,
  1988: 30850,
  1989: 32275,
  1990: 33575,
  1991: 35033,
  1992: 36167,
  1993: 37033,
  1994: 37820,
  1995: 39230,
  1996: 40410,
  1997: 42000,
  1998: 44413,
  1999: 46423,
  2000: 48377,
  2001: 50603,
  2002: 53233,
  2003: 55964,
  2004: 58139,
  2005: 60059,
  2006: 62892,
  2007: 66812,
  2008: 69108,
  2009: 72006,
  2010: 74721,
  2011: 77789,
  2012: 81153,
  2013: 84204,
  2014: 87328,
  2015: 89502,
  2016: 91740,
  2017: 93281,
  2018: 95800,
  2019: 98866,
  2020: 100853,
  2021: 104716,
  2022: 109784,
  2023: 116239,
  2024: 122225,
  2025: 128116,
}

export function pensjonspoengFor(inntekt: number, g: number): number {
  if (inntekt <= g) return 0
  const overG = Math.min(inntekt, 6 * g) - g
  const over6G = Math.max(Math.min(inntekt, 12 * g) - 6 * g, 0) / 3
  return Math.round(((overG + over6G) / g) * 100) / 100
}

/* ---------- Trygdetidsperioder ---------- */

export function uuid(n: number) {
  return `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
}

interface PeriodeValg {
  state?: PeriodeState
  kilde?: string
  endretAv?: string | null
  versjon?: number | null
  trygdetidsgrunnlagId?: number | null
  poengIInnAr?: boolean
  poengIUtAr?: boolean
  ikkeProRata?: boolean
}

/** En trygdetidsperiode slik PEN sender den. */
export function periode(
  id: number,
  fom: string | null,
  tom: string | null,
  valg: PeriodeValg = {},
): TrygdetidPeriodeDto {
  const {
    state = 'UENDRET',
    kilde = 'PEN',
    endretAv = 'PEN',
    versjon = 1,
    trygdetidsgrunnlagId = id,
    poengIInnAr = false,
    poengIUtAr = false,
    ikkeProRata = false,
  } = valg
  return {
    uuid: uuid(id),
    trygdetidsgrunnlagId,
    state,
    land: 'NOR',
    fomDato: fom,
    tomDato: tom,
    poengIInnAr,
    poengIUtAr,
    ikkeProRata,
    endretAv,
    grunnlagKildeCode: kilde,
    versjon,
  }
}

/* ---------- Inn- og utflytting ---------- */

export function innflytting(
  fraflyttingsland: string | null,
  gyldighetstidspunkt: string | null,
  ajourholdstidspunkt: string | null = gyldighetstidspunkt,
): Innflytting {
  return { fraflyttingsland, gyldighetstidspunkt, ajourholdstidspunkt }
}

export function utflytting(
  tilflyttingsland: string | null,
  utflyttingsdato: string | null,
  gyldighetstidspunkt: string | null = utflyttingsdato,
  ajourholdstidspunkt: string | null = gyldighetstidspunkt,
): Utflytting {
  return { tilflyttingsland, utflyttingsdato, gyldighetstidspunkt, ajourholdstidspunkt }
}

/* ---------- Utenlandsopphold i søknaden ---------- */

export function utenlandsopphold(
  id: number,
  land: string | null,
  fom: string | null,
  tom: string | null,
  valg: { bodd?: boolean | null; arbeidet?: boolean | null; pensjonsordning?: string | null } = {},
): Utenlandsopphold {
  const { bodd = true, arbeidet = false, pensjonsordning = null } = valg
  return {
    utenlandsoppholdId: id,
    fom,
    tom,
    land,
    pensjonsordning,
    bodd,
    arbeidet,
    persongrunnlagId: 7000,
    version: 1,
    changeStamp: null,
  }
}

/* ---------- Barn ---------- */

export function barn(foedselsdato: string, foedeland: string | null = 'NOR', doedsdato: string | null = null): Barn {
  return { foedselsdato, doedsdato, foedeland }
}

/** Årene fra og med `fra` til og med `til` */
export function år(fra: number, til: number): number[] {
  return Array.from({ length: til - fra + 1 }, (_, i) => fra + i)
}

/* ---------- Medlemskap fra MEDL ---------- */

/** Standard: endelig, gyldig unntak fra medlemskap (ikke medlem) registrert i MEDL */
export function medlemskapsunntak(
  id: number,
  lovvalgsland: string | null,
  fom: string,
  tom: string | null,
  valg: Partial<Omit<Medlemskapsunntak, 'periodeId' | 'fom' | 'tom' | 'lovvalgsland'>> = {},
): Medlemskapsunntak {
  return {
    periodeId: id,
    fom,
    tom,
    lovvalgsland,
    medlem: false,
    kildesystem: 'MEDL',
    status: 'GYLD',
    lovvalgstype: 'ENDL',
    dekning: 'Unntatt',
    grunnlag: 'FO_13_1_a',
    statusaarsak: null,
    registrertDato: fom,
    beslutningDato: fom,
    ...valg,
  }
}

/* ---------- Adresser ---------- */

function tilleggsdata(
  fom: string | null,
  tom: string | null,
  ekstra: Partial<AdressehistorikkTilleggsdata> = {},
): AdressehistorikkTilleggsdata {
  return {
    angittFlyttedato: fom,
    gyldigFraOgMed: fom,
    gyldigTilOgMed: tom,
    coAdressenavn: null,
    oppholdAnnetSted: null,
    kontaktadressetype: null,
    ...ekstra,
  }
}

function adresse(
  linjer: string[],
  detaljer: Adresseopplysninger,
  data: AdressehistorikkTilleggsdata | null,
): HistoriskAdresse {
  return { adresse: linjer.filter(Boolean).join(', '), adresselinjer: linjer, detaljer, tilleggsdata: data }
}

/** `adresse` på formen `Gate 1, 0123 Sted` */
export function norskAdresse(
  tekst: string,
  fom: string | null,
  tom: string | null,
  angittFlyttedato: string | null = fom,
): HistoriskAdresse {
  const [gate, sted = ''] = tekst.split(', ')
  const [postnummer = null, ...poststed] = sted.split(' ')
  return adresse(
    [gate, sted],
    {
      type: 'vegadresse',
      matrikkelId: null,
      adressenavn: gate,
      husnummer: null,
      husbokstav: null,
      postnummer,
      poststed: poststed.join(' ') || null,
      tilleggsnavn: null,
      kommunenummer: null,
      bruksenhetsnummer: null,
      bydelsnummer: null,
      koordinater: null,
    },
    tilleggsdata(fom, tom, { angittFlyttedato }),
  )
}

export function matrikkeladresse(
  tilleggsnavn: string,
  postnummer: string,
  poststed: string,
  fom: string | null,
  tom: string | null,
): HistoriskAdresse {
  return adresse(
    [tilleggsnavn, `${postnummer} ${poststed}`],
    {
      type: 'matrikkeladresse',
      matrikkelId: '1234567',
      postnummer,
      poststed,
      tilleggsnavn,
      kommunenummer: null,
      bruksenhetsnummer: null,
      bydelsnummer: null,
      koordinater: null,
    },
    tilleggsdata(fom, tom),
  )
}

export function postboksadresse(
  postboks: string,
  postnummer: string,
  poststed: string,
  fom: string | null,
  tom: string | null,
): HistoriskAdresse {
  return adresse(
    [`Postboks ${postboks}`, `${postnummer} ${poststed}`],
    { type: 'postboksadresse', postbokseier: null, postboks, postnummer, poststed },
    tilleggsdata(fom, tom, { angittFlyttedato: null, kontaktadressetype: 'Innland' }),
  )
}

export function postadresseIFrittFormat(linjer: string[], fom: string | null, tom: string | null): HistoriskAdresse {
  return adresse(
    linjer,
    {
      type: 'postadresseIFrittFormat',
      adresselinje1: linjer[0] ?? null,
      adresselinje2: linjer[1] ?? null,
      adresselinje3: linjer[2] ?? null,
      postnummer: null,
      poststed: null,
    },
    tilleggsdata(fom, tom, { angittFlyttedato: null, kontaktadressetype: 'Innland' }),
  )
}

export function ukjentBosted(bostedskommune: string | null, fom: string | null, tom: string | null): HistoriskAdresse {
  return adresse(['Ukjent bosted'], { type: 'ukjentBosted', bostedskommune }, tilleggsdata(fom, tom))
}

export function utenlandskAdresse(
  adressenavnNummer: string,
  postkode: string | null,
  bySted: string,
  landkode: string,
  fom: string | null,
  tom: string | null,
): HistoriskAdresse {
  return adresse(
    [adressenavnNummer, [postkode, bySted].filter(Boolean).join(' ')],
    {
      type: 'utenlandskAdresse',
      adressenavnNummer,
      bygningEtasjeLeilighet: null,
      postboksNummerNavn: null,
      postkode,
      bySted,
      regionDistriktOmraade: null,
      landkode,
    },
    tilleggsdata(fom, tom, { angittFlyttedato: null, kontaktadressetype: 'Utland' }),
  )
}

export function utenlandskAdresseIFrittFormat(
  linjer: string[],
  landkode: string,
  fom: string | null,
  tom: string | null,
): HistoriskAdresse {
  return adresse(
    linjer,
    {
      type: 'utenlandskAdresseIFrittFormat',
      adresselinje1: linjer[0] ?? null,
      adresselinje2: linjer[1] ?? null,
      adresselinje3: linjer[2] ?? null,
      postkode: null,
      bySted: null,
      landkode,
    },
    tilleggsdata(fom, tom, { angittFlyttedato: null, kontaktadressetype: 'Utland' }),
  )
}

/* ---------- Pensjonspoeng ---------- */

export function lagPensjonspoengListe(
  fraAr: number,
  fnr: string,
  forsteId: number,
  inntektIG: (ar: number) => number,
): Pensjonspoeng[] {
  return Object.entries(GRUNNBELOP)
    .map(([arTekst, grunnbelop]) => ({ ar: Number(arTekst), grunnbelop }))
    .filter(({ ar }) => ar >= fraAr)
    .map(({ ar, grunnbelop }) => ({ ar, grunnbelop, belop: Math.round(inntektIG(ar) * grunnbelop) }))
    .filter(({ belop }) => belop > 0)
    .map(({ ar, grunnbelop, belop }, indeks) =>
      lagPensjonspoeng({
        pensjonspoengId: forsteId + indeks,
        fnr,
        kilde: 'POPP',
        pensjonspoengType: 'PPI',
        ar,
        anvendtPi: belop,
        poeng: pensjonspoengFor(belop, grunnbelop),
        inntekt: {
          inntektId: forsteId + 1000 + indeks,
          fnr,
          kilde: 'SKD',
          kommune: null,
          piMerke: null,
          inntektAr: ar,
          belop,
          changeStamp: { createdBy: 'POPP', createdDate: `${ar + 1}-11-15`, updatedBy: null, updatedDate: null },
          inntektType: 'SUM_PI',
        },
      }),
    )
}

export function omsorgspoeng(
  id: number,
  fnr: string,
  ar: number,
  type: 'OBU6' | 'OBU7' | 'OSFE' = 'OBU7',
  poeng = 3,
): Pensjonspoeng {
  return lagPensjonspoeng({
    pensjonspoengId: id,
    fnr,
    kilde: 'POPP',
    pensjonspoengType: type,
    ar,
    poeng,
    omsorg: { omsorgId: id, fnr, fnrOmsorgFor: null, omsorgType: type, kilde: 'BA', ar, changeStamp: null },
  })
}

/* ---------- Grunnlag og vurdering ---------- */

interface GrunnlagInput
  extends Omit<
    RegistrerTrygdetidGrunnlag,
    'dato16år' | 'perioder' | 'medlemskapsunntak' | 'barn' | 'andreForeldresOmsorgspoengAar'
  > {
  fodselsdato: string
  medlemskapsunntak?: Medlemskapsunntak[]
  barn?: Barn[]
  andreForeldresOmsorgspoengAar?: number[]
  perioder: TrygdetidPeriodeDto[]
}

export function lagGrunnlag({
  fodselsdato,
  perioder,
  medlemskapsunntak = [],
  barn = [],
  andreForeldresOmsorgspoengAar = [],
  ...rest
}: GrunnlagInput): RegistrerTrygdetidGrunnlag {
  const [år, mnd, dag] = fodselsdato.split('-')
  return {
    ...rest,
    medlemskapsunntak,
    barn,
    andreForeldresOmsorgspoengAar,
    dato16år: `${Number(år) + 16}-${mnd}-${dag}`,
    perioder,
  }
}

export function sluttdato(fodselsdato: string) {
  return `${Number(fodselsdato.slice(0, 4)) + 66}-12-31`
}

/** Vurderingen PEN lagrer når aktiviteten går til manuell behandling: periodene fra grunnlaget. */
export function foreløpigVurdering(
  grunnlag: RegistrerTrygdetidGrunnlag,
): AktivitetVurdering<RegistrerTrygdetidVurdering> {
  return {
    vurdering: { perioder: grunnlag.perioder },
    validering: null,
    vurdertTidspunkt: null,
    vurdertAvBrukerId: null,
    vurdertAvBrukerNavn: null,
    begrunnelse: null,
  }
}

export function vurdering(
  perioder: TrygdetidPeriodeDto[],
  vurdertAv: { tidspunkt: string; ident: string; navn: string } | null = null,
): AktivitetVurdering<RegistrerTrygdetidVurdering> {
  return {
    vurdering: { perioder },
    validering: null,
    vurdertTidspunkt: vurdertAv?.tidspunkt ?? null,
    vurdertAvBrukerId: vurdertAv?.ident ?? null,
    vurdertAvBrukerNavn: vurdertAv?.navn ?? null,
    begrunnelse: null,
  }
}
