const SPRÅK = 'nb-NO'

const SMÅ_ORD = new Set(['og', 'i', 'på', 'av', 'for', 'med', 'til', 'of', 'da', 'de'])

export interface EgennavnValg {
  /** Ord som skal beholdes med store bokstaver, f.eks. `USA` */
  forkortelser?: Iterable<string>
}

function storForbokstav(ord: string) {
  return ord.charAt(0).toLocaleUpperCase(SPRÅK) + ord.slice(1)
}

/**
 * Gjør et navn skrevet med bare store bokstaver om til vanlig skrivemåte, f.eks. `BOSNIA-HERCEGOVINA` til
 * `Bosnia-Hercegovina` og `TRINIDAD OG TOBAGO` til `Trinidad og Tobago`.
 *
 * - Hvert ord og hver del av et sammensatt ord med bindestrek får stor forbokstav.
 * - Småord som `og`, `i` og `of` skrives med liten bokstav, unntatt først i navnet.
 * - Forkortelser beholdes, også i genitiv (`USAS` blir `USAs`).
 * - Enkeltbokstaver foran apostrof (`D'IVOIRE`) skrives med liten bokstav, unntatt først i navnet.
 * - Tekst som allerede har små bokstaver returneres uendret.
 */
export function tilEgennavn(tekst: string, { forkortelser = [] }: EgennavnValg = {}): string {
  if (tekst !== tekst.toLocaleUpperCase(SPRÅK)) return tekst

  const behold = new Set(forkortelser)
  let erFørste = true

  return tekst.replace(/\p{L}+/gu, (ord: string, indeks: number) => {
    const først = erFørste
    erFørste = false

    if (behold.has(ord)) return ord
    if (ord.endsWith('S') && behold.has(ord.slice(0, -1))) return `${ord.slice(0, -1)}s`

    const små = ord.toLocaleLowerCase(SPRÅK)
    if (først) return storForbokstav(små)

    const forrige = tekst.charAt(indeks - 1)
    const neste = tekst.charAt(indeks + ord.length)
    if (forrige !== '-' && SMÅ_ORD.has(små)) return små
    if (ord.length === 1 && (neste === "'" || neste === '’')) return små

    return storForbokstav(små)
  })
}
