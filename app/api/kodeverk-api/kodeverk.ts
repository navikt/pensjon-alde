export type Spraak = 'nb' | 'nn' | 'en' | 'se'

export interface KodeverkBeskrivelse {
  term: string
  tekst: string
}

export interface KodeverkBetydning {
  gyldigFra: string
  gyldigTil: string
  beskrivelser: Partial<Record<Spraak, KodeverkBeskrivelse>>
}

export interface KodeverksnavnRespons {
  kodeverksnavn: string[]
}

export interface KoderRespons {
  koder: string[]
}

export interface BetydningerRespons {
  betydninger: Record<string, KodeverkBetydning[]>
}

export interface Kode {
  kode: string
  term: string
  tekst: string
  gyldigFra: string
  gyldigTil: string
}

export interface Kodeverk {
  navn: string
  koder: Kode[]
}

export interface TilKodeverkValg {
  spraak?: Spraak
  dato?: string
}

const iDag = () => new Date().toISOString().slice(0, 10)

function velgBetydning(betydninger: KodeverkBetydning[], dato: string) {
  const gyldig = betydninger.find(b => b.gyldigFra <= dato && dato <= b.gyldigTil)
  if (gyldig) return gyldig
  return [...betydninger].sort((a, b) => b.gyldigTil.localeCompare(a.gyldigTil))[0]
}

export function tilKodeverk(navn: string, respons: BetydningerRespons, valg: TilKodeverkValg = {}): Kodeverk {
  const { spraak = 'nb', dato = iDag() } = valg

  const koder = Object.entries(respons.betydninger).flatMap(([kode, betydninger]) => {
    const betydning = velgBetydning(betydninger, dato)
    if (!betydning) return []
    const beskrivelse = betydning.beskrivelser[spraak] ?? betydning.beskrivelser.nb
    return [
      {
        kode,
        term: beskrivelse?.term ?? kode,
        tekst: beskrivelse?.tekst ?? beskrivelse?.term ?? kode,
        gyldigFra: betydning.gyldigFra,
        gyldigTil: betydning.gyldigTil,
      },
    ]
  })

  koder.sort((a, b) => a.term.localeCompare(b.term, 'nb'))

  return { navn, koder }
}

export function finnKode(kodeverk: Kodeverk, kode: string | null | undefined) {
  if (!kode) return undefined
  return kodeverk.koder.find(k => k.kode === kode)
}

export function finnTerm(kodeverk: Kodeverk, kode: string | null | undefined) {
  if (!kode) return ''
  return finnKode(kodeverk, kode)?.term ?? kode
}

export function erGyldig(kode: Kode, dato: string = iDag()) {
  return kode.gyldigFra <= dato && dato <= kode.gyldigTil
}

export type Kodetermer = Record<string, string>

export function tilTermer(kodeverk: Kodeverk): Kodetermer {
  return Object.fromEntries(kodeverk.koder.map(k => [k.kode, k.term]))
}
