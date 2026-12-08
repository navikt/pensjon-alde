import type { Pensjonspoeng } from '../types'

const INNTEKT_TYPE = 'PPI'

export interface PensjonspoengRad {
  ar: number
  pensjonsgivendeInntekt: number | null
  pensjonspoeng: number | null
  omsorgspoeng: number | null
  /** En annen forelder til et felles barn har fått omsorgspoeng dette året */
  epsOmsorgspoeng: boolean
}

function maks(a: number | null, b: number | null | undefined): number | null {
  if (b == null) return a
  return a == null ? b : Math.max(a, b)
}

/**
 * Slår sammen pensjonspoeng til én rad per år.
 * - `PPI` gir pensjonspoeng og pensjonsgivende inntekt
 * - øvrige typer (OBU6, OBU7, OBO6H, OBO7H, OSFE) gir omsorgspoeng
 * - `epsOmsorgspoengAr` er årene der EPS (annen forelder til felles barn) har fått omsorgspoeng
 */
export function tilPensjonspoengRader(
  pensjonspoeng: Pensjonspoeng[],
  epsOmsorgspoengAr: number[] = [],
): PensjonspoengRad[] {
  const epsAr = new Set(epsOmsorgspoengAr)
  const rader = new Map<number, PensjonspoengRad>()

  for (const poeng of pensjonspoeng) {
    const ar = poeng.ar ?? poeng.inntekt?.inntektAr ?? poeng.omsorg?.ar
    if (ar == null) continue

    const rad = rader.get(ar) ?? {
      ar,
      pensjonsgivendeInntekt: null,
      pensjonspoeng: null,
      omsorgspoeng: null,
      epsOmsorgspoeng: epsAr.has(ar),
    }

    if (poeng.pensjonspoengType === INNTEKT_TYPE) {
      rad.pensjonspoeng = maks(rad.pensjonspoeng, poeng.poeng)
      rad.pensjonsgivendeInntekt = maks(rad.pensjonsgivendeInntekt, poeng.inntekt?.belop)
    } else {
      rad.omsorgspoeng = maks(rad.omsorgspoeng, poeng.poeng)
    }

    rader.set(ar, rad)
  }

  return Array.from(rader.values())
}
