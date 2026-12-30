import type { Landnavn } from '../grunnlag/landnavn'
import { tilPensjonspoengRader } from '../grunnlag/pensjonspoeng-rader'
import { type DatoKilde, dagerMellom, leggTilDager, type OppholdINorge } from '../opphold/opphold-i-norge'
import type { TrygdetidPeriode } from '../trygdetid-perioder'
import type {
  Adresseopplysninger,
  HistoriskAdresse,
  Medlemskapsunntak,
  RegistrerTrygdetidGrunnlag,
  Utenlandsopphold,
} from '../types'

/**
 * Grunnlaget for én trygdetidsperiode i Norge: kilden til fom og tom, bostedsadresser, flyttinger, MEDL,
 * utenlandsopphold i søknaden og opptjening per år.
 */

export type Side = 'fom' | 'tom'

/** Kort navn på kildene */
export const KILDE: Record<DatoKilde | 'MEDL', string> = {
  FYLTE_16: 'Fylte 16 år',
  SLUTTDATO: 'Utgangen av året fyller 66',
  ADRESSE_FLYTTEDATO: 'Bostedsadresse, flyttedato',
  ADRESSE_GYLDIG_FRA: 'Bostedsadresse, gyldig fra',
  ADRESSE_GYLDIG_TIL: 'Bostedsadresse, gyldig til',
  PDL_UTFLYTTINGSDATO: 'PDL, utflyttingsdato',
  PDL_REGISTRERT: 'PDL, registrert',
  SOKNAD: 'Søknad, utenlandsopphold',
  MEDL: 'MEDL, unntak',
}

/** En dato fra en kilde som kan forklare fom eller tom */
export interface Kildedato {
  /** Datoen kilden gir for perioden */
  dato: string
  kilde: string
  detalj: string | null
  /** Datoen slik den står i kilden, når den er forskjøvet en dag */
  kildedato: string | null
  anbefalt: boolean
  advarsel: string | null
}

export interface DatoForklaring {
  dato: string | null
  /** Kildene som gir nøyaktig datoen */
  treff: Kildedato[]
  /** Nærmeste kilde når ingen treffer. Avvik i dager fra datoen til kilden (positivt: kilden er senere). */
  nærmeste: (Kildedato & { avvikDager: number }) | null
}

export interface AdresseIPerioden {
  id: string
  adresse: string
  type: Adresseopplysninger['type']
  norsk: boolean
  landkode: string | null
  angittFlyttedato: string | null
  gyldigFraOgMed: string | null
  gyldigTilOgMed: string | null
}

export interface Intervall {
  fom: string
  tom: string
}

export interface Flytting {
  type: 'INN' | 'UT'
  land: string | null
  /** Datoen som brukes: utflyttingsdato, ellers gyldighetstidspunkt */
  dato: string
  utflyttingsdato: string | null
  gyldighetstidspunkt: string | null
  ajourholdstidspunkt: string | null
}

export type Opptjeningsstatus = 'INNTEKT' | 'OMSORG' | 'INGEN' | 'IKKE_FASTSATT'

export interface ÅrMedOpptjening {
  ar: number
  status: Opptjeningsstatus
  pensjonsgivendeInntekt: number | null
  pensjonspoeng: number | null
  omsorgspoeng: number | null
  epsOmsorgspoeng: boolean
}

/** Hvor en rad ligger i forhold til perioden */
export type Plassering = 'FØR' | 'I' | 'ETTER'

export interface Rad<T> {
  verdi: T
  plassering: Plassering
}

/** Antall rader før og etter perioden som vises for sammenhengen */
export const KONTEKST_RADER = 1

export type FunnStatus = 'success' | 'info' | 'warning'

export interface Funn {
  status: FunnStatus
  tekst: string
}

export interface PeriodeBegrunnelse {
  uuid: string
  fom: DatoForklaring
  tom: DatoForklaring
  opphold: OppholdINorge | null
  adresser: AdresseIPerioden[]
  harAdressehistorikk: boolean
  /** Dager i perioden, dager med norsk bostedsadresse og hullene uten */
  dekning: { dager: number; dekket: number; hull: Intervall[] } | null
  flyttinger: Flytting[]
  medlemskap: Medlemskapsunntak[]
  utenlandsopphold: Utenlandsopphold[]
  opptjening: ÅrMedOpptjening[]
  /** Radene i perioden, med inntil KONTEKST_RADER rader før og etter */
  kontekst: {
    adresser: Rad<AdresseIPerioden>[]
    flyttinger: Rad<Flytting>[]
    medlemskap: Rad<Medlemskapsunntak>[]
    utenlandsopphold: Rad<Utenlandsopphold>[]
    opptjening: Rad<ÅrMedOpptjening>[]
  }
  funn: Funn[]
}

const SISTE_DATO = '9999-12-31'

const overlapper = (a: { fom: string | null; tom: string | null }, b: Intervall) =>
  (a.fom ?? '0000-01-01') <= b.tom && (a.tom ?? SISTE_DATO) >= b.fom

/**
 * Radene som overlapper perioden, og de nærmeste radene før og etter. Rader uten fom sorteres først, rader uten
 * tom regnes som åpne.
 */
export function medKontekst<T>(
  alle: T[],
  tidsrom: (t: T) => { fom: string | null; tom: string | null },
  periode: Intervall,
  antall = KONTEKST_RADER,
): Rad<T>[] {
  const rader = alle
    .map(verdi => {
      const { fom, tom } = tidsrom(verdi)
      const plassering: Plassering =
        (tom ?? SISTE_DATO) < periode.fom ? 'FØR' : (fom ?? '0000-01-01') > periode.tom ? 'ETTER' : 'I'
      return { verdi, plassering, fom: fom ?? '' }
    })
    .sort((a, b) => a.fom.localeCompare(b.fom))
  const før = rader.filter(r => r.plassering === 'FØR').slice(-antall)
  const i = rader.filter(r => r.plassering === 'I')
  const etter = rader.filter(r => r.plassering === 'ETTER').slice(0, antall)
  return [...før, ...i, ...etter].map(({ verdi, plassering }) => ({ verdi, plassering }))
}

const iPerioden = <T>(rader: Rad<T>[]) => rader.filter(r => r.plassering === 'I').map(r => r.verdi)

export const dato = (verdi: string | null | undefined) => (verdi ? verdi.split('-').reverse().join('.') : '–')
const tidsrom = (fom: string | null, tom: string | null) =>
  fom || tom ? `${dato(fom)}–${tom ? dato(tom) : ''}` : 'uten datoer'

/* ---------- Fom og tom ---------- */

function kandidaterFraOpphold(opphold: OppholdINorge[], side: Side, landnavn: Landnavn) {
  return opphold.flatMap(o => {
    const grense = side === 'fom' ? o.start : o.slutt
    const land = landnavn(grense.land)
    return grense.kandidater.flatMap<Kildedato>(k =>
      k.dato
        ? [
            {
              dato: k.dato,
              kilde: KILDE[k.kilde],
              // Forskjøvne datoer (søknad, utflytting) viser kildedatoen i stedet for en forklarende tekst
              // Adressen for adressekilder, ellers landet. Forskjøvne datoer vises med kildedatoen.
              detalj: (k.kildedato ? null : k.detalj) ?? land,
              kildedato: k.kildedato,
              anbefalt: k.anbefalt,
              advarsel: k.advarsel,
            },
          ]
        : [],
    )
  })
}

/** Utenlandsopphold i søknaden og unntak i MEDL: fom er dagen etter, tom er dagen før. */
function kandidaterInnenfor(grunnlag: RegistrerTrygdetidGrunnlag, side: Side, landnavn: Landnavn) {
  const forskyv = side === 'fom' ? 1 : -1
  const søknad = grunnlag.utenlandsopphold.flatMap<Kildedato>(o => {
    const kildedato = side === 'fom' ? o.tom : o.fom
    return kildedato
      ? [
          {
            dato: leggTilDager(kildedato, forskyv),
            kilde: KILDE.SOKNAD,
            detalj: landnavn(o.land),
            kildedato,
            anbefalt: false,
            advarsel: null,
          },
        ]
      : []
  })
  const medl = (grunnlag.medlemskapsunntak ?? [])
    .filter(m => m.medlem === false)
    .flatMap<Kildedato>(m => {
      const kildedato = side === 'fom' ? m.tom : m.fom
      return kildedato
        ? [
            {
              dato: leggTilDager(kildedato, forskyv),
              kilde: KILDE.MEDL,
              detalj: landnavn(m.lovvalgsland),
              kildedato,
              anbefalt: false,
              advarsel: null,
            },
          ]
        : []
    })
  return [...søknad, ...medl]
}

function forklarDato(verdi: string | null, kandidater: Kildedato[]): DatoForklaring {
  if (!verdi) return { dato: null, treff: [], nærmeste: null }

  const alle = [...new Map(kandidater.map(k => [`${k.dato}|${k.kilde}|${k.detalj}`, k])).values()]
  const treff = alle.filter(k => k.dato === verdi).sort((a, b) => Number(b.anbefalt) - Number(a.anbefalt))
  if (treff.length > 0) return { dato: verdi, treff, nærmeste: null }

  const nærmeste = alle
    .map(k => ({ ...k, avvikDager: dagerMellom(verdi, k.dato) }))
    .sort((a, b) => Math.abs(a.avvikDager) - Math.abs(b.avvikDager))[0]
  return { dato: verdi, treff: [], nærmeste: nærmeste ?? null }
}

/* ---------- Adresser ---------- */

const NORSKE: Adresseopplysninger['type'][] = ['vegadresse', 'matrikkeladresse', 'ukjentBosted']

function landkode({ detaljer }: HistoriskAdresse) {
  return detaljer.type === 'utenlandskAdresse' || detaljer.type === 'utenlandskAdresseIFrittFormat'
    ? detaljer.landkode
    : null
}

/** Tidligste av flyttedato og gyldig fra */
const adresseFom = (a: AdresseIPerioden) =>
  [a.angittFlyttedato, a.gyldigFraOgMed].filter((d): d is string => !!d).sort()[0] ?? null

function alleAdresser(grunnlag: RegistrerTrygdetidGrunnlag): AdresseIPerioden[] {
  return (grunnlag.adressehistorikk?.bostedsadresser ?? []).map((adresse, i) => ({
    id: `bosted-${i}`,
    adresse: adresse.adresse || adresse.adresselinjer.join(', ') || '–',
    type: adresse.detaljer.type,
    norsk: NORSKE.includes(adresse.detaljer.type),
    landkode: landkode(adresse),
    angittFlyttedato: adresse.tilleggsdata?.angittFlyttedato ?? null,
    gyldigFraOgMed: adresse.tilleggsdata?.gyldigFraOgMed ?? null,
    gyldigTilOgMed: adresse.tilleggsdata?.gyldigTilOgMed ?? null,
  }))
}

const senest = (a: string, b: string) => (a > b ? a : b)
const tidligst = (a: string, b: string) => (a < b ? a : b)

function beregnDekning(adresser: AdresseIPerioden[], periode: Intervall) {
  const norske = adresser
    .filter(a => a.norsk && adresseFom(a))
    .map(a => ({
      fom: senest(adresseFom(a) ?? '', periode.fom),
      tom: tidligst(a.gyldigTilOgMed ?? SISTE_DATO, periode.tom),
    }))
    .sort((a, b) => a.fom.localeCompare(b.fom))

  const hull: Intervall[] = []
  let neste = periode.fom
  for (const a of norske) {
    if (a.fom > neste) hull.push({ fom: neste, tom: leggTilDager(a.fom, -1) })
    if (a.tom >= neste) neste = leggTilDager(a.tom, 1)
  }
  if (neste <= periode.tom) hull.push({ fom: neste, tom: periode.tom })

  const dager = dagerMellom(periode.fom, periode.tom) + 1
  const udekket = hull.reduce((sum, h) => sum + dagerMellom(h.fom, h.tom) + 1, 0)
  return { dager, dekket: dager - udekket, hull }
}

/* ---------- Flyttinger ---------- */

function alleFlyttinger(grunnlag: RegistrerTrygdetidGrunnlag): Flytting[] {
  const inn = grunnlag.innflyttingsHistorikk.flatMap<Flytting>(i =>
    i.gyldighetstidspunkt
      ? [
          {
            type: 'INN',
            land: i.fraflyttingsland,
            dato: i.gyldighetstidspunkt,
            utflyttingsdato: null,
            gyldighetstidspunkt: i.gyldighetstidspunkt,
            ajourholdstidspunkt: i.ajourholdstidspunkt,
          },
        ]
      : [],
  )
  const ut = grunnlag.utflyttingsHistorikk.flatMap<Flytting>(u => {
    const d = u.utflyttingsdato ?? u.gyldighetstidspunkt
    return d
      ? [
          {
            type: 'UT',
            land: u.tilflyttingsland,
            dato: d,
            utflyttingsdato: u.utflyttingsdato,
            gyldighetstidspunkt: u.gyldighetstidspunkt,
            ajourholdstidspunkt: u.ajourholdstidspunkt,
          },
        ]
      : []
  })
  return [...inn, ...ut]
}

/* ---------- Opptjening ---------- */

function finnOpptjening(
  grunnlag: RegistrerTrygdetidGrunnlag,
  periode: Intervall,
  iDag: string,
): Rad<ÅrMedOpptjening>[] {
  const rader = new Map(
    tilPensjonspoengRader(grunnlag.pensjonspoeng, grunnlag.andreForeldresOmsorgspoengAar).map(r => [r.ar, r]),
  )
  // Inntekten for et år fastsettes normalt i løpet av året etter.
  const sisteFastsatteÅr = Number(iDag.slice(0, 4)) - 2
  const fra = Number(periode.fom.slice(0, 4))
  const til = Number(periode.tom.slice(0, 4))
  const første = fra - KONTEKST_RADER

  return Array.from({ length: Math.max(til - første + 1 + KONTEKST_RADER, 0) }, (_, i) => første + i).map(ar => {
    const rad = rader.get(ar)
    const inntekt = rad?.pensjonsgivendeInntekt ?? null
    const omsorg = rad?.omsorgspoeng ?? null
    const status: Opptjeningsstatus =
      inntekt != null && inntekt > 0
        ? 'INNTEKT'
        : omsorg != null && omsorg > 0
          ? 'OMSORG'
          : ar > sisteFastsatteÅr
            ? 'IKKE_FASTSATT'
            : 'INGEN'
    const verdi: ÅrMedOpptjening = {
      ar,
      status,
      pensjonsgivendeInntekt: inntekt,
      pensjonspoeng: rad?.pensjonspoeng ?? null,
      omsorgspoeng: omsorg,
      epsOmsorgspoeng: grunnlag.andreForeldresOmsorgspoengAar.includes(ar),
    }
    return { verdi, plassering: ar < fra ? 'FØR' : ar > til ? 'ETTER' : 'I' }
  })
}

/** [1990, 1991, 1992, 1995] → ['1990–1992', '1995'] */
export function årsintervaller(år: number[]): string[] {
  const grupper: [number, number][] = []
  for (const a of [...år].sort((x, y) => x - y)) {
    const siste = grupper.at(-1)
    if (siste && a === siste[1] + 1) siste[1] = a
    else grupper.push([a, a])
  }
  return grupper.map(([fra, til]) => (fra === til ? `${fra}` : `${fra}–${til}`))
}

/* ---------- Funn ---------- */

const beskriv = (k: Kildedato) => (k.detalj ? `${k.kilde} (${k.detalj})` : k.kilde)

export const formatAvvik = (dager: number) => `${dager > 0 ? '+' : '−'}${Math.abs(dager)} d`

function datoFunn(navn: string, f: DatoForklaring): Funn {
  if (!f.dato) return { status: 'warning', tekst: `${navn} mangler` }
  const [beste] = f.treff
  if (beste) {
    const flere = f.treff.length > 1 ? ` (+${f.treff.length - 1} kilde${f.treff.length > 2 ? 'r' : ''})` : ''
    return beste.advarsel && f.treff.every(t => t.advarsel)
      ? { status: 'warning', tekst: `${navn}: kun ${beskriv(beste)}` }
      : { status: 'success', tekst: `${navn}: ${beskriv(beste)}${flere}` }
  }
  const n = f.nærmeste
  return {
    status: 'warning',
    tekst: n
      ? `${navn}: ingen kilde. Nærmest ${beskriv(n)} ${dato(n.dato)} (${formatAvvik(n.avvikDager)})`
      : `${navn}: ingen kilde`,
  }
}

function lagFunn(b: Omit<PeriodeBegrunnelse, 'funn'>, landnavn: Landnavn): Funn[] {
  const funn: Funn[] = [datoFunn('Fom', b.fom), datoFunn('Tom', b.tom)]

  if (!b.harAdressehistorikk) {
    funn.push({ status: 'info', tekst: 'Ingen adressehistorikk' })
  } else if (b.dekning) {
    const { dager, dekket, hull } = b.dekning
    funn.push(
      hull.length === 0
        ? { status: 'success', tekst: 'Norsk bostedsadresse hele perioden' }
        : {
            status: 'warning',
            tekst: `Norsk bostedsadresse ${Math.floor((dekket / dager) * 100)} %. Uten: ${hull
              .map(h => tidsrom(h.fom, h.tom))
              .join(', ')}`,
          },
    )
    if (b.adresser.some(a => a.type === 'ukjentBosted'))
      funn.push({ status: 'info', tekst: 'Ukjent bosted i perioden' })
    for (const a of b.adresser.filter(a => !a.norsk)) {
      funn.push({ status: 'warning', tekst: `Utenlandsk bostedsadresse: ${landnavn(a.landkode) ?? 'ukjent land'}` })
    }
  }

  const innenfor = (d: string) => !!b.fom.dato && !!b.tom.dato && d > b.fom.dato && d < b.tom.dato
  for (const f of b.flyttinger.filter(f => f.type === 'UT' && innenfor(f.dato))) {
    funn.push({
      status: 'warning',
      tekst: `Utflytting ${landnavn(f.land) ?? 'ukjent land'} ${dato(f.dato)} i perioden`,
    })
  }

  for (const m of b.medlemskap) {
    const land = m.lovvalgsland ? `, ${landnavn(m.lovvalgsland)}` : ''
    if (m.status && m.status !== 'GYLD') {
      funn.push({ status: 'info', tekst: `MEDL ${m.status} ${tidsrom(m.fom, m.tom)}${land}` })
    } else {
      funn.push({
        status: m.medlem === false ? 'warning' : 'info',
        tekst: `MEDL ${m.medlem === false ? 'unntak' : 'medlem'} ${tidsrom(m.fom, m.tom)}${land}`,
      })
    }
  }

  for (const o of b.utenlandsopphold) {
    const medlem = b.medlemskap.some(
      m => m.medlem && !!o.fom && !!o.tom && m.fom <= o.fom && (m.tom ?? SISTE_DATO) >= o.tom,
    )
    const hva = [o.bodd && 'bodd', o.arbeidet && 'arbeid'].filter(Boolean).join('/') || 'opphold'
    funn.push({
      status: o.bodd && !medlem ? 'warning' : 'info',
      tekst: `Søknad: ${hva} ${landnavn(o.land) ?? 'ukjent land'} ${tidsrom(o.fom, o.tom)}${medlem ? ' (medlem iflg. MEDL)' : ''}`,
    })
  }

  const uten = b.opptjening.filter(a => a.status === 'INGEN').map(a => a.ar)
  if (uten.length > 0) {
    funn.push({ status: 'info', tekst: `Uten opptjening: ${årsintervaller(uten).join(', ')}` })
  } else if (b.opptjening.some(a => a.status !== 'IKKE_FASTSATT')) {
    funn.push({ status: 'success', tekst: 'Opptjening alle fastsatte år' })
  }

  return funn
}

/* ---------- Samlet ---------- */

export function lagPeriodeBegrunnelse(
  periode: TrygdetidPeriode,
  grunnlag: RegistrerTrygdetidGrunnlag,
  opphold: OppholdINorge[],
  landnavn: Landnavn,
  iDag: string = new Date().toISOString().slice(0, 10),
): PeriodeBegrunnelse {
  const fast = (d: string, kilde: string): Kildedato => ({
    dato: d,
    kilde,
    detalj: null,
    kildedato: null,
    anbefalt: true,
    advarsel: null,
  })
  const fom = forklarDato(periode.fomDato, [
    fast(grunnlag.dato16år, KILDE.FYLTE_16),
    ...kandidaterFraOpphold(opphold, 'fom', landnavn),
    ...kandidaterInnenfor(grunnlag, 'fom', landnavn),
  ])
  const tom = forklarDato(periode.tomDato, [
    fast(grunnlag.dato66årsutgang, KILDE.SLUTTDATO),
    ...kandidaterFraOpphold(opphold, 'tom', landnavn),
    ...kandidaterInnenfor(grunnlag, 'tom', landnavn),
  ])

  const intervall: Intervall | null =
    periode.fomDato && periode.tomDato && periode.fomDato <= periode.tomDato
      ? { fom: periode.fomDato, tom: periode.tomDato }
      : null

  const harAdressehistorikk = (grunnlag.adressehistorikk?.bostedsadresser.length ?? 0) > 0
  const kontekst: PeriodeBegrunnelse['kontekst'] = intervall
    ? {
        adresser: medKontekst(alleAdresser(grunnlag), a => ({ fom: adresseFom(a), tom: a.gyldigTilOgMed }), intervall),
        flyttinger: medKontekst(alleFlyttinger(grunnlag), f => ({ fom: f.dato, tom: f.dato }), intervall),
        medlemskap: medKontekst(grunnlag.medlemskapsunntak ?? [], m => m, intervall),
        utenlandsopphold: medKontekst(grunnlag.utenlandsopphold, o => o, intervall),
        opptjening: finnOpptjening(grunnlag, intervall, iDag),
      }
    : { adresser: [], flyttinger: [], medlemskap: [], utenlandsopphold: [], opptjening: [] }
  const adresser = iPerioden(kontekst.adresser)

  const uten = {
    uuid: periode.uuid,
    fom,
    tom,
    opphold: intervall ? (opphold.find(o => overlapper(o.vindu, intervall)) ?? null) : null,
    adresser,
    harAdressehistorikk,
    dekning: intervall && harAdressehistorikk ? beregnDekning(adresser, intervall) : null,
    flyttinger: iPerioden(kontekst.flyttinger),
    medlemskap: iPerioden(kontekst.medlemskap),
    utenlandsopphold: iPerioden(kontekst.utenlandsopphold),
    opptjening: iPerioden(kontekst.opptjening),
    kontekst,
  }

  return { ...uten, funn: lagFunn(uten, landnavn) }
}

/** Mest alvorlige status blant funnene */
export function samletStatus(funn: Funn[]): FunnStatus {
  if (funn.some(f => f.status === 'warning')) return 'warning'
  if (funn.some(f => f.status === 'info')) return 'info'
  return 'success'
}
