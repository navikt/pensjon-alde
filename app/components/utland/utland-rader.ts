import { landnavn } from '~/utils/landkode'
import type { AdressePeriode, AdresseType, OpptjeningAr, Vandring, VandringDatoRegel } from './types'

export const ADRESSETYPE_TEKST: Record<AdresseType, string> = {
  BOSTED: 'Bosted',
  KONTAKT: 'Kontakt',
  OPPHOLD: 'Opphold',
}

/**
 * Forklaring av hvordan inn-/utvandringsdatoen er utledet.
 * `sikker` er sant når datoen kommer direkte fra en registrert dato (utflyttingsdato eller angitt flyttedato
 * på adressen som hører til innflyttingen). Ellers er datoen et anslag.
 */
export const VANDRING_REGEL: Record<VandringDatoRegel, { tekst: string; forklaring: string; sikker: boolean }> = {
  UTFLYTTINGSDATO: {
    tekst: 'Utflyttingsdato',
    forklaring: 'Utflyttingsdato registrert i PDL.',
    sikker: true,
  },
  BOSTEDSADRESSE_SAMME_GYLDIGHET: {
    tekst: 'Flyttedato på adresse',
    forklaring: 'Angitt flyttedato på bostedsadressen som ble gyldig samtidig med innflyttingen.',
    sikker: true,
  },
  FORSTE_BOSTEDSADRESSE_ETTER: {
    tekst: 'Første adresse etter',
    forklaring:
      'Ingen bostedsadresse ble gyldig samtidig med innflyttingen. Datoen er hentet fra første norske bostedsadresse etter at innflyttingen ble registrert.',
    sikker: false,
  },
  SISTE_BOSTEDSADRESSE_FOR: {
    tekst: 'Siste adresse før',
    forklaring:
      'PDL mangler utflyttingsdato. Datoen er til og med-datoen på siste norske bostedsadresse før utflyttingen ble registrert.',
    sikker: false,
  },
  GYLDIGHETSTIDSPUNKT: {
    tekst: 'Folkeregisteret',
    forklaring: 'Ingen passende bostedsadresse. Datoen er tidspunktet endringen ble gyldig i Folkeregisteret.',
    sikker: false,
  },
  AJOURHOLDSTIDSPUNKT: {
    tekst: 'Folkeregisteret (ajourhold)',
    forklaring:
      'Ingen passende bostedsadresse eller gyldighetstidspunkt. Datoen er tidspunktet endringen ble registrert.',
    sikker: false,
  },
  UKJENT: {
    tekst: 'Ukjent',
    forklaring: 'PDL har ingen dato for denne endringen.',
    sikker: false,
  },
}

export interface VandringRad {
  id: string
  type: string
  land: string | null
  stedIUtlandet: string | null
  utledetDato: string | null
  regel: VandringDatoRegel
  gyldighetstidspunkt: string | null
  ajourholdstidspunkt: string | null
  utflyttingsdato: string | null
  /** Datoen i Grunnlag trygdetid avviker fra Folkeregisterets gyldighetstidspunkt (det Landtilknytning viser) */
  avvikerFraFolkeregisteret: boolean
  historisk: boolean
}

export function tilVandringRader(vandringer: Vandring[]): VandringRad[] {
  return vandringer.map((vandring, indeks) => {
    const utledetDato = vandring.utledetDato ?? null
    const gyldighetstidspunkt = vandring.gyldighetstidspunkt ?? null
    return {
      id: `${vandring.type}-${indeks}`,
      type: vandring.type === 'INNVANDRING' ? 'Innvandring' : 'Utvandring',
      land: landnavn(vandring.land),
      stedIUtlandet: vandring.stedIUtlandet ?? null,
      utledetDato,
      regel: vandring.regel,
      gyldighetstidspunkt,
      ajourholdstidspunkt: vandring.ajourholdstidspunkt ?? null,
      utflyttingsdato: vandring.utflyttingsdato ?? null,
      avvikerFraFolkeregisteret:
        utledetDato != null && gyldighetstidspunkt != null && utledetDato !== gyldighetstidspunkt,
      historisk: vandring.historisk,
    }
  })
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

export function tilAdresseRader(adresser: AdressePeriode[], typer?: AdresseType[]): AdresseRad[] {
  return adresser
    .map((adresse, indeks) => ({
      id: `${adresse.type}-${indeks}`,
      type: adresse.type,
      land: landnavn(adresse.land),
      adresse: adresse.adresse ?? null,
      utenlandsk: adresse.utenlandsk,
      angittFlyttedato: adresse.angittFlyttedato ?? null,
      fom: adresse.fom ?? null,
      tom: adresse.tom ?? null,
      historisk: adresse.historisk,
    }))
    .filter(rad => !typer || typer.includes(rad.type))
}

export type OpptjeningMerknad = 'UNDER_1G' | 'INGEN_INNTEKT' | null

export interface OpptjeningArRad {
  id: string
  ar: number
  pensjonsgivendeInntekt: number | null
  grunnbelop: number | null
  pensjonspoeng: number | null
  merknad: OpptjeningMerknad
}

export function tilOpptjeningArRader(opptjening: OpptjeningAr[]): OpptjeningArRad[] {
  return opptjening.map(rad => {
    const inntekt = rad.pensjonsgivendeInntekt ?? null
    return {
      id: rad.ar.toString(),
      ar: rad.ar,
      pensjonsgivendeInntekt: inntekt,
      grunnbelop: rad.grunnbelop ?? null,
      pensjonspoeng: rad.pensjonspoeng ?? null,
      merknad: rad.underEnG ? 'UNDER_1G' : !inntekt ? 'INGEN_INNTEKT' : null,
    }
  })
}
