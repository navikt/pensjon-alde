import type { Adressehistorikk, HistoriskAdresse, Innflytting, Utflytting } from '../types'
import type { Landnavn } from './landnavn'

export type AdresseType = 'BOSTED' | 'KONTAKT' | 'OPPHOLD'

export const ADRESSETYPE_TEKST: Record<AdresseType, string> = {
  BOSTED: 'Bosted',
  KONTAKT: 'Kontakt',
  OPPHOLD: 'Opphold',
}

export interface VandringRad {
  id: string
  type: 'Innflytting' | 'Utflytting'
  land: string | null
  dato: string | null
}

/**
 * PDL har ingen flyttedato på innflytting, så der brukes tidspunktet endringen gjelder fra i Folkeregisteret.
 * For utflytting brukes utflyttingsdatoen når den finnes.
 */
export function tilVandringRader(
  innflytting: Innflytting[],
  utflytting: Utflytting[],
  landnavn: Landnavn,
): VandringRad[] {
  return [
    ...innflytting.map((flytting, indeks) => ({
      id: `inn-${indeks}`,
      type: 'Innflytting' as const,
      land: landnavn(flytting.fraflyttingsland),
      dato: flytting.gyldighetstidspunkt,
    })),
    ...utflytting.map((flytting, indeks) => ({
      id: `ut-${indeks}`,
      type: 'Utflytting' as const,
      land: landnavn(flytting.tilflyttingsland),
      dato: flytting.utflyttingsdato ?? flytting.gyldighetstidspunkt,
    })),
  ]
}

export interface AdresseRad {
  id: string
  type: AdresseType
  land: string | null
  adresse: string | null
  utenlandsk: boolean
  angittFlyttedato: string | null
  fom: string | null
  tom: string | null
  historisk: boolean
}

function landkode(adresse: HistoriskAdresse): string | null {
  const { detaljer } = adresse
  if (detaljer.type === 'utenlandskAdresse' || detaljer.type === 'utenlandskAdresseIFrittFormat') {
    return detaljer.landkode
  }
  return null
}

function tilAdresseRad(
  adresse: HistoriskAdresse,
  type: AdresseType,
  indeks: number,
  iDag: string,
  landnavn: Landnavn,
): AdresseRad {
  const kode = landkode(adresse)
  const tom = adresse.tilleggsdata?.gyldigTilOgMed ?? null
  return {
    id: `${type}-${indeks}`,
    type,
    land: kode ? landnavn(kode) : landnavn('NOR'),
    adresse: adresse.adresse || adresse.adresselinjer.join(', ') || null,
    utenlandsk: kode != null,
    angittFlyttedato: adresse.tilleggsdata?.angittFlyttedato ?? null,
    fom: adresse.tilleggsdata?.gyldigFraOgMed ?? null,
    tom,
    historisk: tom != null && tom < iDag,
  }
}

export function tilAdresseRader(
  historikk: Adressehistorikk | null | undefined,
  landnavn: Landnavn,
  typer?: AdresseType[],
  iDag: string = new Date().toISOString().slice(0, 10),
): AdresseRad[] {
  if (!historikk) return []
  const rader = [
    ...historikk.bostedsadresser.map((adresse, i) => tilAdresseRad(adresse, 'BOSTED', i, iDag, landnavn)),
    ...historikk.kontaktadresser.map((adresse, i) => tilAdresseRad(adresse, 'KONTAKT', i, iDag, landnavn)),
    ...historikk.oppholdsadresser.map((adresse, i) => tilAdresseRad(adresse, 'OPPHOLD', i, iDag, landnavn)),
  ]
  return typer ? rader.filter(rad => typer.includes(rad.type)) : rader
}
