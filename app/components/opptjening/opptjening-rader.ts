import { type BeholdningOppforing, lagBeholdningHistorikk } from './beholdning-rader'
import { tilPensjonspoengRader } from './pensjonspoeng-rader'
import type { Beholdning, Pensjonspoeng } from './types'

/** Én rad per år med både pensjonspoeng og pensjonsbeholdning. */
export interface OpptjeningRad {
  id: string
  ar: number
  pensjonsgivendeInntekt: number | null
  pensjonspoeng: number | null
  omsorgspoeng: number | null
  /** Pensjonsbeholdning gyldig 1. januar */
  beholdningInn: number | null
  /** Pensjonsbeholdning gyldig 31. desember */
  beholdningUt: number | null
  /** Beholdningsoppføringer med fomDato i året, eldste først (vises i detaljpanelet) */
  beholdningOppforinger: BeholdningOppforing[]
  sisteRegistrertDato: string | null // yyyy-MM-dd
}

/**
 * Slår sammen pensjonspoeng og pensjonsbeholdning til én rad per år, nyeste år først.
 * Alle år som har pensjonspoeng eller beholdningsoppføringer tas med.
 */
export function tilOpptjeningRader(pensjonspoeng: Pensjonspoeng[], beholdninger: Beholdning[]): OpptjeningRad[] {
  const poengPerAr = new Map(tilPensjonspoengRader(pensjonspoeng).map(rad => [rad.ar, rad]))
  const beholdning = lagBeholdningHistorikk(beholdninger)
  const alleAr = new Set([...poengPerAr.keys(), ...beholdning.ar])

  return Array.from(alleAr)
    .sort((a, b) => b - a)
    .map(ar => {
      const poeng = poengPerAr.get(ar)
      const beholdningIAret = beholdning.forAr(ar)
      return {
        id: ar.toString(),
        ar,
        pensjonsgivendeInntekt: poeng?.pensjonsgivendeInntekt ?? null,
        pensjonspoeng: poeng?.pensjonspoeng ?? null,
        omsorgspoeng: poeng?.omsorgspoeng ?? null,
        beholdningInn: beholdningIAret.inn,
        beholdningUt: beholdningIAret.ut,
        beholdningOppforinger: beholdningIAret.oppforinger,
        sisteRegistrertDato: poeng?.sisteRegistrertDato ?? null,
      }
    })
}
