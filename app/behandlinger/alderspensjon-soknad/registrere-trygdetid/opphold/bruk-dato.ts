import type { Periode } from '../trygdetid-perioder'
import { foreslåttDato, type OppholdINorge } from './opphold-i-norge'

export type Side = 'fom' | 'tom'

const overlapper = (periode: Periode, vindu: OppholdINorge['vindu']) =>
  (periode.fomDato ?? '0000-01-01') <= vindu.tom && (periode.tomDato ?? '9999-12-31') >= vindu.fom

/** Periodene i tabellen som hører til oppholdet, sortert på fra og med. */
export function perioderForOpphold<T extends Periode>(perioder: T[], opphold: OppholdINorge): T[] {
  return perioder
    .filter(p => p.state !== 'FJERNET' && overlapper(p, opphold.vindu))
    .sort((a, b) => (a.fomDato ?? '').localeCompare(b.fomDato ?? ''))
}

/** Perioden som får datoen: den første for fra og med, den siste for til og med. */
export function periodeForSide<T extends Periode>(perioder: T[], opphold: OppholdINorge, side: Side): T | undefined {
  const tilhørende = perioderForOpphold(perioder, opphold)
  return side === 'fom' ? tilhørende[0] : tilhørende.at(-1)
}

/** Datoen som står i tabellen for oppholdet, eller `null` når ingen periode hører til. */
export function registrertDato(perioder: Periode[], opphold: OppholdINorge, side: Side): string | null {
  const periode = periodeForSide(perioder, opphold, side)
  return (side === 'fom' ? periode?.fomDato : periode?.tomDato) ?? null
}

/**
 * Setter datoen på perioden som hører til oppholdet. Finnes det ingen, legges det til en ny periode med den valgte
 * datoen og foreslått dato for den andre grensen.
 */
export function brukDato<T extends Periode>(
  perioder: T[],
  opphold: OppholdINorge,
  side: Side,
  dato: string,
  nyPeriode: () => T,
): T[] {
  const felt = side === 'fom' ? 'fomDato' : 'tomDato'
  const periode = periodeForSide(perioder, opphold, side)
  if (periode) return perioder.map(p => (p.uuid === periode.uuid ? { ...p, [felt]: dato } : p))

  const ny = nyPeriode()
  return [
    ...perioder,
    {
      ...ny,
      fomDato: side === 'fom' ? dato : foreslåttDato(opphold.start),
      tomDato: side === 'tom' ? dato : foreslåttDato(opphold.slutt),
    },
  ]
}

/** Kapittel 19 gjelder for dem som er født i 1962 eller tidligere, kapittel 20 for dem født i 1954 eller senere. */
export function gjeldendeKapitler(dato16år: string) {
  const fødselsår = Number(dato16år.slice(0, 4)) - 16
  return { kapittel19: fødselsår <= 1962, kapittel20: fødselsår >= 1954 }
}
