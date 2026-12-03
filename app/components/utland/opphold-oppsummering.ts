import { differenceInCalendarDays, parseISO } from 'date-fns'
import { formatDateToNorwegian } from '~/utils/date'
import type { DatoKilde, Datokandidat, OppholdINorge, TrygdetidOvergang } from './types'

export const DATOKILDE_TEKST: Record<DatoKilde, string> = {
  PDL_INNVANDRING: 'PDL innvandring',
  PDL_UTVANDRING: 'PDL utvandring',
  ADRESSE_GYLDIG_FRA: 'Adresse gyldig fra',
  ADRESSE_FLYTTEDATO: 'Adresse flyttedato',
  ADRESSE_GYLDIG_TIL: 'Adresse gyldig til',
  MEDL: 'MEDL',
  SOKNAD: 'Søknad',
}

export interface RegistrertPeriode {
  land: string
  fomDato: string | null
  tomDato: string | null
  state?: string
}

export type MerknadStatus = 'warning' | 'info'

export interface Merknad {
  status: MerknadStatus
  tekst: string
}

export interface OvergangOppsummering {
  overgang: TrygdetidOvergang
  registrertDato: string | null
}

export interface OppholdOppsummering {
  id: string
  nummer: number
  fom: string | null
  tom: string | null
  innreise: OvergangOppsummering | null
  utreise: OvergangOppsummering | null
  registrertPeriode: RegistrertPeriode | null
  merknader: Merknad[]
}

const dato = (verdi: string | null) => formatDateToNorwegian(verdi) || '–'

function datoer(overgang: TrygdetidOvergang): string[] {
  return overgang.kandidater.flatMap(kandidat => (kandidat.dato ? [kandidat.dato] : [])).sort()
}

function overlapper(periode: RegistrertPeriode, fom: string | null, tom: string | null): boolean {
  const periodeFom = periode.fomDato ?? ''
  const periodeTom = periode.tomDato ?? '9999-12-31'
  return periodeFom <= (tom ?? '9999-12-31') && periodeTom >= (fom ?? '')
}

export function finnRegistrertPeriode(
  perioder: RegistrertPeriode[],
  fom: string | null,
  tom: string | null,
): RegistrertPeriode | null {
  return (
    perioder
      .filter(periode => periode.land === 'NOR' && periode.state !== 'FJERNET')
      .filter(periode => overlapper(periode, fom, tom))
      .sort((a, b) => (a.fomDato ?? '').localeCompare(b.fomDato ?? ''))[0] ?? null
  )
}

function medlemskapUnderOpphold(overgang: TrygdetidOvergang | null): Datokandidat | undefined {
  return overgang?.kandidater.find(kandidat => kandidat.kilde === 'MEDL' && kandidat.medlem === true)
}

function kildeMerknader(overgang: TrygdetidOvergang): Merknad[] {
  const navn = overgang.type === 'INNREISE' ? 'innreisen' : 'utreisen'
  const merknader: Merknad[] = []
  const alle = datoer(overgang)

  if (!overgang.samsvar && alle.length > 1) {
    const forste = alle[0]
    const siste = alle[alle.length - 1]
    const dager = differenceInCalendarDays(parseISO(siste), parseISO(forste))
    merknader.push({
      status: 'warning',
      tekst: `Kildene for ${navn} spriker med ${dager} dager (${dato(forste)} – ${dato(siste)}).`,
    })
  }

  for (const kandidat of overgang.kandidater.filter(kandidat => !kandidat.dato)) {
    merknader.push({ status: 'warning', tekst: `${DATOKILDE_TEKST[kandidat.kilde]} mangler dato for ${navn}.` })
  }

  return merknader
}

function innreiseMerknader(
  innreise: TrygdetidOvergang | null,
  periode: RegistrertPeriode,
  dato16ar: string | null,
): Merknad[] {
  if (!periode.fomDato) return []

  if (!innreise) {
    if (dato16ar && periode.fomDato !== dato16ar) {
      return [
        {
          status: 'warning',
          tekst: `Registrert fra og med ${dato(periode.fomDato)}, men bruker fylte 16 år ${dato(dato16ar)}.`,
        },
      ]
    }
    return []
  }

  const alle = datoer(innreise)
  if (alle.includes(periode.fomDato)) return []

  if (alle.length > 0 && periode.fomDato < alle[0]) {
    return [
      {
        status: medlemskapUnderOpphold(innreise) ? 'info' : 'warning',
        tekst: `Registrert periode starter ${dato(periode.fomDato)}, før innreisen, og løper gjennom utenlandsoppholdet.`,
      },
    ]
  }

  return [
    {
      status: 'warning',
      tekst: `Registrert fra og med ${dato(periode.fomDato)} stemmer ikke med noen kilde.`,
    },
  ]
}

function utreiseMerknader(utreise: TrygdetidOvergang | null, periode: RegistrertPeriode): Merknad[] {
  if (!utreise) return []

  const alle = datoer(utreise)
  const periodeTom = periode.tomDato
  if (periodeTom && alle.includes(periodeTom)) return []

  const sisteKilde = alle[alle.length - 1]
  if (sisteKilde && (!periodeTom || periodeTom > sisteKilde)) {
    const medlemskap = medlemskapUnderOpphold(utreise)
    return [
      medlemskap
        ? {
            status: 'info',
            tekst: `Registrert periode fortsetter etter utreisen. MEDL viser frivillig medlemskap fra ${dato(medlemskap.kildedato)}, så dette kan være riktig.`,
          }
        : {
            status: 'warning',
            tekst: `Registrert periode fortsetter etter utreisen (til ${dato(periodeTom)}).`,
          },
    ]
  }

  return [
    {
      status: 'warning',
      tekst: `Registrert til og med ${dato(periodeTom)} stemmer ikke med noen kilde.`,
    },
  ]
}

export function oppsummerOpphold(
  opphold: OppholdINorge[],
  registrertePerioder: RegistrertPeriode[],
  dato16ar: string | null,
): OppholdOppsummering[] {
  return opphold.map((o, indeks) => {
    const fom = o.innreise ? o.innreise.foreslattDato : dato16ar
    const tom = o.utreise?.foreslattDato ?? null
    const registrertPeriode = finnRegistrertPeriode(registrertePerioder, fom, tom)

    const merknader: Merknad[] = [
      ...(o.innreise ? kildeMerknader(o.innreise) : []),
      ...(o.utreise ? kildeMerknader(o.utreise) : []),
      ...(registrertPeriode
        ? [
            ...innreiseMerknader(o.innreise, registrertPeriode, dato16ar),
            ...utreiseMerknader(o.utreise, registrertPeriode),
          ]
        : [{ status: 'warning' as const, tekst: 'Ingen registrert trygdetidsperiode i Norge dekker oppholdet.' }]),
    ]

    const medlemskap = medlemskapUnderOpphold(o.utreise)
    if (medlemskap && !merknader.some(merknad => merknad.tekst.includes('frivillig medlemskap'))) {
      merknader.push({
        status: 'info',
        tekst: `MEDL viser frivillig medlemskap fra ${dato(medlemskap.kildedato)}. Trygdetiden kan løpe under utenlandsoppholdet.`,
      })
    }

    return {
      id: o.id,
      nummer: indeks + 1,
      fom,
      tom,
      innreise: o.innreise ? { overgang: o.innreise, registrertDato: registrertPeriode?.fomDato ?? null } : null,
      utreise: o.utreise ? { overgang: o.utreise, registrertDato: registrertPeriode?.tomDato ?? null } : null,
      registrertPeriode,
      merknader,
    }
  })
}
