import type {
  HistoriskAdresse,
  Kap19Periode,
  Kap20Periode,
  Medlemskapsunntak,
  RegistrerTrygdetidGrunnlag,
  Utenlandsopphold,
  Utflytting,
} from '../types'

/** Antall dager før og etter en grense der flytting og søknad regnes som en del av den. */
const VINDU_DAGER = 365

export type DatoKilde =
  | 'FYLTE_16'
  | 'SLUTTDATO'
  | 'ADRESSE_FLYTTEDATO'
  | 'ADRESSE_GYLDIG_FRA'
  | 'ADRESSE_GYLDIG_TIL'
  | 'PDL_UTFLYTTINGSDATO'
  | 'PDL_REGISTRERT'
  | 'SOKNAD'

export const DATOKILDE_TEKST: Record<DatoKilde, string> = {
  FYLTE_16: 'Fylte 16 år',
  SLUTTDATO: 'Utgangen av året bruker fyller 66 år',
  ADRESSE_FLYTTEDATO: 'Flyttedato oppgitt av bruker (bostedsadresse)',
  ADRESSE_GYLDIG_FRA: 'Bosatt fra, vedtak i Folkeregisteret (bostedsadresse)',
  ADRESSE_GYLDIG_TIL: 'Bosatt til, opphør i Folkeregisteret (bostedsadresse)',
  PDL_UTFLYTTINGSDATO: 'Utflyttingsdato oppgitt av bruker (PDL)',
  PDL_REGISTRERT: 'Registrert i Folkeregisteret',
  SOKNAD: 'Utenlandsopphold i søknaden',
}

export interface Datokandidat {
  id: string
  kilde: DatoKilde
  /** Datoen kilden gir for fra og med eller til og med i trygdetidsperioden */
  dato: string | null
  /** Datoen slik den står i kilden, når den er forskjellig fra `dato` */
  kildedato: string | null
  detalj: string | null
  /** Kilden PDL anbefaler for denne grensen */
  anbefalt: boolean
  advarsel: string | null
}

export type Merknad = { status: 'info' | 'warning'; tekst: string }

export interface Grense {
  type: 'FYLTE_16' | 'INNREISE' | 'UTREISE' | 'SLUTTDATO'
  land: string | null
  kandidater: Datokandidat[]
  merknader: Merknad[]
}

export interface OppholdINorge {
  id: string
  nummer: number
  start: Grense
  slutt: Grense
  /** Tidsrommet oppholdet og alle kandidatdatoene dekker. Brukes til å finne trygdetidsperiodene som hører til. */
  vindu: { fom: string; tom: string }
  /** Utenlandsopphold i søknaden som ligger inne i oppholdet i Norge */
  utenlandsoppholdInnenfor: Utenlandsopphold[]
  /** Perioder i MEDL som overlapper oppholdet */
  medlemskap: Medlemskapsunntak[]
  /** Ingen adressehistorikk: oppholdet er bygget fra de registrerte trygdetidsperiodene */
  utenAdresser: boolean
}

const DAG = 86_400_000

export function leggTilDager(dato: string, dager: number) {
  return new Date(Date.parse(`${dato}T00:00:00Z`) + dager * DAG).toISOString().slice(0, 10)
}

export function dagerMellom(fra: string, til: string) {
  return Math.round((Date.parse(`${til}T00:00:00Z`) - Date.parse(`${fra}T00:00:00Z`)) / DAG)
}

const innenfor = (dato: string | null, rundt: string) => !!dato && Math.abs(dagerMellom(rundt, dato)) <= VINDU_DAGER

function nærmeste<T>(liste: T[], dato: (t: T) => string | null, rundt: string): T | undefined {
  return liste
    .filter(t => innenfor(dato(t), rundt))
    .sort((a, b) => Math.abs(dagerMellom(rundt, dato(a) ?? '')) - Math.abs(dagerMellom(rundt, dato(b) ?? '')))[0]
}

/* ---------- Opphold fra norske bostedsadresser ---------- */

interface Adresseintervall {
  fra: string
  til: string | null
  adresse: HistoriskAdresse
}

const erNorsk = (adresse: HistoriskAdresse) =>
  adresse.detaljer.type === 'vegadresse' ||
  adresse.detaljer.type === 'matrikkeladresse' ||
  adresse.detaljer.type === 'ukjentBosted'

function tilIntervaller(adresser: HistoriskAdresse[]): Adresseintervall[] {
  return adresser
    .filter(erNorsk)
    .flatMap(adresse => {
      const fra = adresse.tilleggsdata?.gyldigFraOgMed ?? adresse.tilleggsdata?.angittFlyttedato
      return fra ? [{ fra, til: adresse.tilleggsdata?.gyldigTilOgMed ?? null, adresse }] : []
    })
    .sort((a, b) => a.fra.localeCompare(b.fra))
}

/** Datoen en utflytting gjelder fra: utflyttingsdato hvis den finnes, ellers registreringstidspunktet. */
const utflyttingDato = (u: Utflytting) => u.utflyttingsdato ?? u.gyldighetstidspunkt

/**
 * Slår sammen norske bostedsadresser som følger etter hverandre til opphold i Norge.
 * Et nytt opphold starter når adressen er opphørt før neste adresse, eller når det er registrert en utflytting
 * mellom to adresser.
 */
function grupperAdresser(intervaller: Adresseintervall[], utflyttinger: Utflytting[]): Adresseintervall[][] {
  const grupper: Adresseintervall[][] = []
  for (const intervall of intervaller) {
    const gruppe = grupper.at(-1)
    const forrige = gruppe?.at(-1)
    const opphørtFør = forrige?.til != null && leggTilDager(forrige.til, 1) < intervall.fra
    const utflyttetMellom =
      !!forrige &&
      forrige.til == null &&
      utflyttinger.some(u => {
        const dato = utflyttingDato(u)
        return !!dato && dato > forrige.fra && dato < intervall.fra
      })
    if (!gruppe || !forrige || opphørtFør || utflyttetMellom) grupper.push([intervall])
    else gruppe.push(intervall)
  }
  return grupper
}

/* ---------- Grenser og kandidater ---------- */

function kandidat(
  grense: string,
  kilde: DatoKilde,
  dato: string | null,
  valg: Partial<Omit<Datokandidat, 'id' | 'kilde' | 'dato'>> = {},
): Datokandidat {
  return {
    id: `${grense}-${kilde}-${valg.detalj ?? ''}`,
    kilde,
    dato,
    kildedato: valg.kildedato ?? null,
    detalj: valg.detalj ?? null,
    anbefalt: valg.anbefalt ?? false,
    advarsel: valg.advarsel ?? null,
  }
}

const REGISTRERT_ADVARSEL = 'Tidspunktet endringen ble registrert, ikke når flyttingen skjedde.'

/** Datoene som sammenlignes. Registreringstidspunktet i Folkeregisteret er ikke en flyttedato og holdes utenfor. */
const sammenlignbareDatoer = (kandidater: Datokandidat[]) =>
  [...new Set(kandidater.flatMap(k => (k.dato && k.kilde !== 'PDL_REGISTRERT' ? [k.dato] : [])))].sort()

function avvikMerknad(kandidater: Datokandidat[], navn: string): Merknad[] {
  const datoer = sammenlignbareDatoer(kandidater)
  if (datoer.length === 0) {
    return [{ status: 'warning', tekst: `Ingen kilde har dato for ${navn}. Datoen må fastsettes manuelt.` }]
  }
  if (datoer.length === 1) return []
  return [
    {
      status: 'warning',
      tekst: `Kildene for ${navn} spriker med ${dagerMellom(datoer[0], datoer.at(-1) ?? datoer[0])} dager.`,
    },
  ]
}

function innreise(
  id: string,
  fra: string,
  adresse: HistoriskAdresse | null,
  grunnlag: RegistrerTrygdetidGrunnlag,
): Grense {
  const { angittFlyttedato = null, gyldigFraOgMed = null } = adresse?.tilleggsdata ?? {}
  const fraAdresse = adresse?.adresse || null
  const innflyttingen = nærmeste(grunnlag.innflyttingsHistorikk, i => i.gyldighetstidspunkt, fra)
  const søknad = nærmeste(grunnlag.utenlandsopphold, o => o.tom, fra)

  const kandidater = [
    ...(adresse
      ? [
          kandidat(id, 'ADRESSE_FLYTTEDATO', angittFlyttedato, { detalj: fraAdresse, anbefalt: !!angittFlyttedato }),
          kandidat(id, 'ADRESSE_GYLDIG_FRA', gyldigFraOgMed, { detalj: fraAdresse, anbefalt: !angittFlyttedato }),
        ]
      : []),
    ...(søknad?.tom
      ? [
          kandidat(id, 'SOKNAD', leggTilDager(søknad.tom, 1), {
            kildedato: søknad.tom,
            detalj: 'Dagen etter oppholdet',
          }),
        ]
      : []),
    ...(innflyttingen?.gyldighetstidspunkt
      ? [
          kandidat(id, 'PDL_REGISTRERT', innflyttingen.gyldighetstidspunkt, {
            detalj: 'Innflytting',
            advarsel: REGISTRERT_ADVARSEL,
          }),
        ]
      : []),
  ]

  return {
    type: 'INNREISE',
    land: innflyttingen?.fraflyttingsland ?? søknad?.land ?? null,
    kandidater,
    merknader: avvikMerknad(kandidater, 'innreisen'),
  }
}

function utreise(
  id: string,
  slutt: string,
  adresse: HistoriskAdresse | null,
  grunnlag: RegistrerTrygdetidGrunnlag,
): Grense {
  const gyldigTilOgMed = adresse?.tilleggsdata?.gyldigTilOgMed ?? null
  const tilAdresse = adresse?.adresse || null
  const utflyttingen = nærmeste(grunnlag.utflyttingsHistorikk, utflyttingDato, slutt)
  const søknad = nærmeste(grunnlag.utenlandsopphold, o => o.fom, slutt)
  const utflyttingsdato = utflyttingen?.utflyttingsdato ?? null

  const kandidater = [
    ...(utflyttingsdato
      ? [
          kandidat(id, 'PDL_UTFLYTTINGSDATO', leggTilDager(utflyttingsdato, -1), {
            kildedato: utflyttingsdato,
            detalj: 'Dagen før utflyttingen',
            anbefalt: true,
          }),
        ]
      : []),
    ...(adresse
      ? [kandidat(id, 'ADRESSE_GYLDIG_TIL', gyldigTilOgMed, { detalj: tilAdresse, anbefalt: !utflyttingsdato })]
      : []),
    ...(søknad?.fom
      ? [kandidat(id, 'SOKNAD', leggTilDager(søknad.fom, -1), { kildedato: søknad.fom, detalj: 'Dagen før oppholdet' })]
      : []),
    ...(utflyttingen?.gyldighetstidspunkt
      ? [
          kandidat(id, 'PDL_REGISTRERT', utflyttingen.gyldighetstidspunkt, {
            detalj: 'Utflytting',
            advarsel: REGISTRERT_ADVARSEL,
          }),
        ]
      : []),
  ]

  const merknader = avvikMerknad(kandidater, 'utreisen')
  const land = utflyttingen?.tilflyttingsland ?? søknad?.land ?? null
  if (utflyttingen?.tilflyttingsland === 'XUK' && !utflyttingsdato) {
    merknader.unshift({
      status: 'warning',
      tekst:
        'Utflyttingen til ukjent land er trolig administrativ: Folkeregisteret registrerer den når bruker har hatt ukjent bosted i over to år. Faktisk utreise kan være tidligere, eller ikke ha skjedd.',
    })
  }
  if (!utflyttingen) {
    merknader.push({
      status: 'info',
      tekst: adresse
        ? 'Ingen utflytting i PDL med dato nær utreisen. Utreisen ses bare av at den norske adressen opphørte.'
        : 'Ingen utflytting i PDL med dato nær utreisen.',
    })
  }

  return { type: 'UTREISE', land, kandidater, merknader }
}

function fylte16(id: string, dato16år: string): Grense {
  return {
    type: 'FYLTE_16',
    land: null,
    kandidater: [kandidat(id, 'FYLTE_16', dato16år, { anbefalt: true })],
    merknader: [],
  }
}

function sluttdato(id: string, dato66årsutgang: string): Grense {
  return {
    type: 'SLUTTDATO',
    land: null,
    kandidater: [kandidat(id, 'SLUTTDATO', dato66årsutgang, { anbefalt: true })],
    merknader: [],
  }
}

/* ---------- Samlet ---------- */

function lagOpphold(
  nummer: number,
  fra: string,
  til: string | null,
  start: Grense,
  slutt: Grense,
  grunnlag: RegistrerTrygdetidGrunnlag,
  utenAdresser: boolean,
): OppholdINorge {
  const tilEllerSlutt = til ?? grunnlag.dato66årsutgang
  const datoer = [
    fra,
    tilEllerSlutt,
    ...[start, slutt].flatMap(g => g.kandidater.flatMap(k => (k.dato ? [k.dato] : []))),
  ]
  const sortert = [...datoer].sort()

  return {
    id: `opphold-${nummer}`,
    nummer,
    start,
    slutt,
    vindu: { fom: sortert[0], tom: sortert.at(-1) ?? tilEllerSlutt },
    utenlandsoppholdInnenfor: grunnlag.utenlandsopphold.filter(
      o =>
        !!o.fom &&
        !!o.tom &&
        o.fom > leggTilDager(fra, VINDU_DAGER) &&
        o.tom < leggTilDager(tilEllerSlutt, -VINDU_DAGER),
    ),
    medlemskap: (grunnlag.medlemskapsunntak ?? []).filter(
      m => m.fom <= tilEllerSlutt && (m.tom ?? '9999-12-31') >= fra,
    ),
    utenAdresser,
  }
}

function fraRegistrertePerioder(grunnlag: RegistrerTrygdetidGrunnlag): OppholdINorge[] {
  const perioder: (Kap19Periode | Kap20Periode)[] = [...grunnlag.kapittel19.perioder, ...grunnlag.kapittel20.perioder]
  const intervaller = perioder
    .filter(p => p.state !== 'FJERNET' && p.fomDato)
    .map(p => ({ fra: p.fomDato ?? '', til: p.tomDato }))
    .sort((a, b) => a.fra.localeCompare(b.fra))

  const sammenslått: { fra: string; til: string | null }[] = []
  for (const intervall of intervaller) {
    const forrige = sammenslått.at(-1)
    if (forrige && (forrige.til == null || leggTilDager(forrige.til, 1) >= intervall.fra)) {
      if (forrige.til != null && (intervall.til == null || intervall.til > forrige.til)) forrige.til = intervall.til
    } else {
      sammenslått.push({ ...intervall })
    }
  }

  return sammenslått.map(({ fra, til }, i) => {
    const id = `opphold-${i + 1}`
    const tom: Grense =
      til == null || til >= grunnlag.dato66årsutgang
        ? sluttdato(`${id}-tom`, grunnlag.dato66årsutgang)
        : utreise(`${id}-tom`, til, null, grunnlag)
    const fom: Grense =
      fra <= grunnlag.dato16år ? fylte16(`${id}-fom`, grunnlag.dato16år) : innreise(`${id}-fom`, fra, null, grunnlag)
    return lagOpphold(i + 1, fra, til, fom, tom, grunnlag, true)
  })
}

/**
 * Finner oppholdene i Norge fra norske bostedsadresser, med kandidatdatoer for fra og med og til og med fra hver
 * kilde. Uten adressehistorikk brukes de registrerte trygdetidsperiodene som utgangspunkt.
 *
 * Valg av kilder følger PDL-dokumentasjonen: innflyttingens gyldighetstidspunkt er registreringstidspunktet, så
 * angitt flyttedato på bostedsadressen anbefales for innreise. For utreise anbefales utflyttingsdato, og ellers
 * gyldig til og med på siste norske bostedsadresse.
 */
export function finnOppholdINorge(grunnlag: RegistrerTrygdetidGrunnlag): OppholdINorge[] {
  const intervaller = tilIntervaller(grunnlag.adressehistorikk?.bostedsadresser ?? [])
  if (intervaller.length === 0) return fraRegistrertePerioder(grunnlag)

  const grupper = grupperAdresser(intervaller, grunnlag.utflyttingsHistorikk)

  return grupper
    .map((gruppe, i) => {
      const første = gruppe[0]
      const siste = gruppe.at(-1) ?? første
      const nesteStart = grupper[i + 1]?.[0].fra
      const utflyttingFørNeste = nesteStart
        ? grunnlag.utflyttingsHistorikk
            .map(utflyttingDato)
            .filter((dato): dato is string => !!dato && dato > siste.fra && dato < nesteStart)
            .sort()[0]
        : undefined
      const til = siste.til ?? (utflyttingFørNeste ? leggTilDager(utflyttingFørNeste, -1) : null)
      return { første, siste, til }
    })
    .filter(({ til }) => til == null || til >= grunnlag.dato16år)
    .map(({ første, siste, til }, i) => {
      const id = `opphold-${i + 1}`
      const start =
        første.fra <= grunnlag.dato16år
          ? fylte16(`${id}-fom`, grunnlag.dato16år)
          : innreise(`${id}-fom`, første.fra, første.adresse, grunnlag)
      const slutt =
        til == null || til >= grunnlag.dato66årsutgang
          ? sluttdato(`${id}-tom`, grunnlag.dato66årsutgang)
          : utreise(`${id}-tom`, til, siste.adresse, grunnlag)
      return lagOpphold(i + 1, første.fra, til, start, slutt, grunnlag, false)
    })
}

/** Første tilgjengelige anbefalte dato, eller første dato fra en kilde. */
export function foreslåttDato(grense: Grense): string | null {
  return grense.kandidater.find(k => k.anbefalt && k.dato)?.dato ?? grense.kandidater.find(k => k.dato)?.dato ?? null
}

/** Hvor stort spenn det er mellom datoene kildene gir. 0 betyr at alle kilder med dato er enige. */
export function avvikDager(grense: Grense): number | null {
  const datoer = sammenlignbareDatoer(grense.kandidater)
  if (datoer.length === 0) return null
  return dagerMellom(datoer[0], datoer.at(-1) ?? datoer[0])
}
