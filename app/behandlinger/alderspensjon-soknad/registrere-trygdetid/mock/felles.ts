import type { VurderingRespons } from '~/types/vurdering'
import { lagPensjonspoeng } from '../grunnlag/test-data'
import type {
  AdressehistorikkTilleggsdata,
  Adresseopplysninger,
  ArMndDager,
  Barn,
  HistoriskAdresse,
  Innflytting,
  Kap19Periode,
  Kap20Periode,
  Medlemskapsunntak,
  Pensjonspoeng,
  PeriodeData,
  PeriodeState,
  RegistrerTrygdetidGrunnlag,
  RegistrerTrygdetidVurdering,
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

/* ---------- Lengde, slik PEN regner den (FPSAKPeriodeUtil.kt) ---------- */

const DAG_MS = 24 * 60 * 60 * 1000

function epokedag(dato: string) {
  return Math.round(Date.parse(`${dato}T00:00:00Z`) / DAG_MS)
}

function fraEpokedag(dag: number) {
  return new Date(dag * DAG_MS).toISOString().slice(0, 10)
}

function leggTilMåneder(dato: string, måneder: number) {
  const [år, mnd, dag] = dato.split('-').map(Number)
  const total = år * 12 + (mnd - 1) + måneder
  const nyttÅr = Math.floor(total / 12)
  const nyMnd = (total % 12) + 1
  const sisteDag = new Date(Date.UTC(nyttÅr, nyMnd, 0)).getUTCDate()
  return `${nyttÅr}-${String(nyMnd).padStart(2, '0')}-${String(Math.min(dag, sisteDag)).padStart(2, '0')}`
}

/** `java.time.Period.between(fom, tom + 1 dag)` */
function periodeMellom(fom: string, tom: string): ArMndDager {
  const slutt = fraEpokedag(epokedag(tom) + 1)
  const [fÅr, fMnd, fDag] = fom.split('-').map(Number)
  const [sÅr, sMnd, sDag] = slutt.split('-').map(Number)
  let måneder = sÅr * 12 + sMnd - (fÅr * 12 + fMnd)
  let dager = sDag - fDag
  if (måneder > 0 && dager < 0) {
    måneder--
    dager = epokedag(slutt) - epokedag(leggTilMåneder(fom, måneder))
  }
  return { ar: Math.floor(måneder / 12), mnd: måneder % 12, dager }
}

/** Slår sammen overlappende perioder og summerer, med 30 dager = 1 måned og 12 måneder = 1 år. */
export function summerPerioder(perioder: { fom: string; tom: string }[]): ArMndDager {
  const sammenslått: { fom: string; tom: string }[] = []
  for (const periode of [...perioder].sort((a, b) => a.fom.localeCompare(b.fom))) {
    const forrige = sammenslått.at(-1)
    if (forrige && periode.fom <= forrige.tom) {
      if (periode.tom > forrige.tom) forrige.tom = periode.tom
    } else {
      sammenslått.push({ ...periode })
    }
  }

  const sum = sammenslått
    .map(({ fom, tom }) => periodeMellom(fom, tom))
    .reduce((a, b) => ({ ar: a.ar + b.ar, mnd: a.mnd + b.mnd, dager: a.dager + b.dager }), { ar: 0, mnd: 0, dager: 0 })

  const mnd = sum.mnd + Math.floor(sum.dager / 30)
  return { ar: sum.ar + Math.floor(mnd / 12), mnd: mnd % 12, dager: sum.dager % 30 }
}

function lengde(fom: string | null, tom: string | null): ArMndDager | null {
  return fom && tom ? summerPerioder([{ fom, tom }]) : null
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
}

function periode(id: number, fom: string | null, tom: string | null, valg: PeriodeValg = {}): Kap20Periode {
  const { state = 'UENDRET', kilde = 'PEN', endretAv = 'PEN', versjon = 1, trygdetidsgrunnlagId = id } = valg
  return {
    uuid: uuid(id),
    trygdetidsgrunnlagId,
    state,
    land: 'NOR',
    fomDato: fom,
    tomDato: tom,
    endretAv,
    grunnlagKildeCode: kilde,
    versjon,
    lengde: state === 'LAGT_TIL' ? null : lengde(fom, tom),
  }
}

export function kap19(
  id: number,
  fom: string | null,
  tom: string | null,
  valg: PeriodeValg & { poengIInnAr?: boolean; poengIUtAr?: boolean } = {},
): Kap19Periode {
  const { poengIInnAr = false, poengIUtAr = false, ...rest } = valg
  return { ...periode(id, fom, tom, rest), poengIInnAr, poengIUtAr }
}

export function kap20(id: number, fom: string | null, tom: string | null, valg: PeriodeValg = {}): Kap20Periode {
  return periode(id, fom, tom, valg)
}

export function tilKap20(perioder: Kap19Periode[], idForskyvning = 100): Kap20Periode[] {
  return perioder.map(({ poengIInnAr: _inn, poengIUtAr: _ut, ...p }, i) => ({
    ...p,
    uuid: uuid(Number(p.trygdetidsgrunnlagId ?? i) + idForskyvning),
    trygdetidsgrunnlagId: p.trygdetidsgrunnlagId === null ? null : p.trygdetidsgrunnlagId + idForskyvning,
  }))
}

/** Lengden PEN sender for et kapittel: `null` når en periode mangler fom eller tom. */
export function periodeData<T extends Kap20Periode>(perioder: T[]): PeriodeData<T> {
  const harDatoer = perioder.every(p => p.fomDato && p.tomDato)
  return {
    perioder,
    lengde: harDatoer
      ? summerPerioder(
          perioder.filter(p => p.state !== 'FJERNET').map(p => ({ fom: p.fomDato ?? '', tom: p.tomDato ?? '' })),
        )
      : null,
  }
}

function leggSammen(a: ArMndDager | null, b: ArMndDager | null): ArMndDager | null {
  return a && b ? { ar: a.ar + b.ar, mnd: a.mnd + b.mnd, dager: a.dager + b.dager } : null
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
    'dato16år' | 'kapittel19' | 'kapittel20' | 'lengde' | 'medlemskapsunntak' | 'barn' | 'andreForeldresOmsorgspoengAar'
  > {
  fodselsdato: string
  medlemskapsunntak?: Medlemskapsunntak[]
  barn?: Barn[]
  andreForeldresOmsorgspoengAar?: number[]
  kapittel19: Kap19Periode[]
  kapittel20: Kap20Periode[]
}

export function lagGrunnlag({
  fodselsdato,
  kapittel19,
  kapittel20,
  medlemskapsunntak = [],
  barn = [],
  andreForeldresOmsorgspoengAar = [],
  ...rest
}: GrunnlagInput): RegistrerTrygdetidGrunnlag {
  const [år, mnd, dag] = fodselsdato.split('-')
  const kap19 = periodeData(kapittel19)
  const kap20 = periodeData(kapittel20)
  return {
    ...rest,
    medlemskapsunntak,
    barn,
    andreForeldresOmsorgspoengAar,
    dato16år: `${Number(år) + 16}-${mnd}-${dag}`,
    kapittel19: kap19,
    kapittel20: kap20,
    lengde: leggSammen(kap19.lengde, kap20.lengde),
  }
}

export function sluttdato(fodselsdato: string) {
  return `${Number(fodselsdato.slice(0, 4)) + 66}-12-31`
}

export function foreløpigVurdering(
  grunnlag: RegistrerTrygdetidGrunnlag,
): VurderingRespons<RegistrerTrygdetidVurdering> {
  const { kapittel19, kapittel20, lengde } = grunnlag
  return {
    vurdering: { kapittel19, kapittel20, lengde },
    vurdertTidspunkt: null,
    vurdertAvBrukerId: null,
    vurdertAvBrukerNavn: null,
    begrunnelse: null,
  }
}

export function vurdering(
  kapittel19: Kap19Periode[],
  kapittel20: Kap20Periode[],
  vurdertAv: { tidspunkt: string; ident: string; navn: string } | null = null,
): VurderingRespons<RegistrerTrygdetidVurdering> {
  const kap19 = periodeData(kapittel19)
  const kap20 = periodeData(kapittel20)
  return {
    vurdering: { kapittel19: kap19, kapittel20: kap20, lengde: leggSammen(kap19.lengde, kap20.lengde) },
    vurdertTidspunkt: vurdertAv?.tidspunkt ?? null,
    vurdertAvBrukerId: vurdertAv?.ident ?? null,
    vurdertAvBrukerNavn: vurdertAv?.navn ?? null,
    begrunnelse: null,
  }
}
