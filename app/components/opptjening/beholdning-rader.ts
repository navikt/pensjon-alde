import type { Beholdning } from './types'

/** Én beholdningsoppføring (en periode med fomDato/tomDato) slik den vises i detaljpanelet. */
export interface BeholdningOppforing {
  id: string
  fomDato: string | null // yyyy-MM-dd
  tomDato: string | null // yyyy-MM-dd
  belop: number | null
  /** Endring fra forrige oppføring (kronologisk, også på tvers av år) */
  endring: number | null
  oppdateringArsak: string | null
}

/** Pensjonsbeholdningen for ett år. */
export interface BeholdningAr {
  /** Beholdning gyldig 1. januar */
  inn: number | null
  /** Beholdning gyldig 31. desember (eller siste kjente beholdning for inneværende år) */
  ut: number | null
  /** Alle oppføringer med fomDato i året, eldste først */
  oppforinger: BeholdningOppforing[]
}

export interface BeholdningHistorikk {
  /** År som har minst én oppføring (år fra fomDato) */
  ar: number[]
  /** Beholdningen for et vilkårlig år, også år uten egne oppføringer */
  forAr: (ar: number) => BeholdningAr
}

type DatertBeholdning = Beholdning & { fomDato: string }

function sisteEndretDato(beholdning: Beholdning): string {
  const stempel = beholdning.changeStamp
  return stempel?.updatedDate ?? stempel?.createdDate ?? ''
}

/** Kronologisk rekkefølge. Ved lik fomDato vinner sist endrede/høyeste id (sist i lista). */
function kronologisk(a: DatertBeholdning, b: DatertBeholdning): number {
  return (
    a.fomDato.localeCompare(b.fomDato) ||
    sisteEndretDato(a).localeCompare(sisteEndretDato(b)) ||
    (a.beholdningId ?? 0) - (b.beholdningId ?? 0)
  )
}

/** Beløpet på beholdningen som var gyldig på `dato` (siste oppføring med fomDato ≤ dato). */
function gyldigBelopPa(sortert: DatertBeholdning[], dato: string): number | null {
  let gyldig: DatertBeholdning | undefined
  for (const beholdning of sortert) {
    if (beholdning.fomDato > dato) break
    gyldig = beholdning
  }
  return gyldig?.belop ?? null
}

function differanse(til: number | null, fra: number | null): number | null {
  return til != null && fra != null ? til - fra : null
}

/**
 * Bygger beholdningshistorikk per år fra beholdningsoppføringene.
 * Oppføringer uten fomDato utelates, siden de ikke kan plasseres i tid.
 */
export function lagBeholdningHistorikk(beholdninger: Beholdning[]): BeholdningHistorikk {
  const sortert = beholdninger
    .filter((beholdning): beholdning is DatertBeholdning => beholdning.fomDato != null)
    .sort(kronologisk)

  const oppforingerPerAr = new Map<number, BeholdningOppforing[]>()
  sortert.forEach((beholdning, indeks) => {
    const ar = Number(beholdning.fomDato.slice(0, 4))
    const forrige = indeks > 0 ? sortert[indeks - 1] : undefined
    const oppforinger = oppforingerPerAr.get(ar) ?? []
    oppforinger.push({
      id: beholdning.beholdningId?.toString() ?? `${beholdning.fomDato}-${indeks}`,
      fomDato: beholdning.fomDato,
      tomDato: beholdning.tomDato,
      belop: beholdning.belop,
      endring: differanse(beholdning.belop, forrige?.belop ?? null),
      oppdateringArsak: beholdning.oppdateringArsak,
    })
    oppforingerPerAr.set(ar, oppforinger)
  })

  return {
    ar: Array.from(oppforingerPerAr.keys()),
    forAr: ar => {
      const inn = gyldigBelopPa(sortert, `${ar}-01-01`)
      const ut = gyldigBelopPa(sortert, `${ar}-12-31`)
      return { inn, ut, oppforinger: oppforingerPerAr.get(ar) ?? [] }
    },
  }
}
