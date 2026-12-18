import type { ArMndDager } from './types'

/* Lengde på trygdetidsperioder, regnet slik PEN gjør det (FPSAKPeriodeUtil.kt). PEN sender ikke lengden til ALDE. */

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

/** Lengden på én periode, eller `null` når fra og med eller til og med mangler eller er ugyldig. */
export function beregnLengde(fom: string | null, tom: string | null): ArMndDager | null {
  if (!fom || !tom || !/^\d{4}-\d{2}-\d{2}$/.test(fom) || !/^\d{4}-\d{2}-\d{2}$/.test(tom) || fom > tom) return null
  return summerPerioder([{ fom, tom }])
}
