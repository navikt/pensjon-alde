import type { VurderingRespons } from '~/types/vurdering'
import { lagPensjonspoeng } from '../grunnlag/test-data'
import type {
  HistoriskAdresse,
  Kap19Periode,
  Kap20Periode,
  RegistrerTrygdetidGrunnlag,
  RegistrerTrygdetidVurdering,
} from '../types'

export const GRUNNBELOP: Record<number, number> = {
  1976: 12000,
  1977: 13383,
  1978: 14550,
  1979: 15200,
  1980: 16633,
  1981: 18658,
  1982: 20667,
  1983: 22333,
  1984: 23667,
  1985: 25333,
  1986: 27433,
  1987: 29267,
  1988: 30850,
  1989: 32275,
  1990: 33575,
  1991: 35033,
  1992: 36167,
  1993: 37033,
  1994: 37820,
  1995: 39230,
  1996: 40410,
  1997: 42000,
  1998: 44413,
  1999: 46423,
  2000: 48377,
  2001: 50603,
  2002: 53233,
  2003: 55964,
  2004: 58139,
  2005: 60059,
  2006: 62892,
  2007: 66812,
  2008: 69108,
  2009: 72006,
  2010: 74721,
  2011: 77789,
  2012: 81153,
  2013: 84204,
  2014: 87328,
  2015: 89502,
  2016: 91740,
  2017: 93281,
  2018: 95800,
  2019: 98866,
  2020: 100853,
  2021: 104716,
  2022: 109784,
  2023: 116239,
  2024: 122225,
  2025: 128116,
}

export function pensjonspoengFor(inntekt: number, g: number): number {
  if (inntekt <= g) return 0
  const overG = Math.min(inntekt, 6 * g) - g
  const over6G = Math.max(Math.min(inntekt, 12 * g) - 6 * g, 0) / 3
  return Math.round(((overG + over6G) / g) * 100) / 100
}

export function lagPensjonspoengListe(fraAr: number, fnr: string, forsteId: number, inntektIG: (ar: number) => number) {
  return Object.entries(GRUNNBELOP)
    .map(([arTekst, grunnbelop]) => ({ ar: Number(arTekst), grunnbelop }))
    .filter(({ ar }) => ar >= fraAr)
    .map(({ ar, grunnbelop }) => ({ ar, grunnbelop, belop: Math.round(inntektIG(ar) * grunnbelop) }))
    .filter(({ belop }) => belop > 0)
    .map(({ ar, grunnbelop, belop }, indeks) =>
      lagPensjonspoeng({
        pensjonspoengId: forsteId + indeks,
        fnr,
        kilde: 'POPP',
        pensjonspoengType: 'PPI',
        ar,
        anvendtPi: belop,
        poeng: pensjonspoengFor(belop, grunnbelop),
        inntekt: {
          inntektId: forsteId + 1000 + indeks,
          fnr,
          kilde: 'SKD',
          kommune: null,
          piMerke: null,
          inntektAr: ar,
          belop,
          changeStamp: null,
          inntektType: 'SUM_PI',
        },
      }),
    )
}

export function tilKap20(kap19Perioder: Kap19Periode[]): Kap20Periode[] {
  return kap19Perioder.map(({ poengIInnAr: _inn, poengIUtAr: _ut, uuid, trygdetidsgrunnlagId, ...periode }) => ({
    ...periode,
    uuid: `${uuid}-kap20`,
    trygdetidsgrunnlagId: trygdetidsgrunnlagId === null ? null : trygdetidsgrunnlagId + 100,
  }))
}

export function norskAdresse(
  adresse: string,
  fom: string,
  tom: string | null,
  angittFlyttedato: string | null = fom,
): HistoriskAdresse {
  const [gate, sted = ''] = adresse.split(', ')
  const [postnummer = null, poststed = null] = sted.split(' ')
  return {
    adresse,
    adresselinjer: [gate, sted],
    detaljer: {
      type: 'vegadresse',
      matrikkelId: null,
      adressenavn: gate,
      husnummer: null,
      husbokstav: null,
      postnummer,
      poststed,
      tilleggsnavn: null,
      kommunenummer: null,
      bruksenhetsnummer: null,
      bydelsnummer: null,
      koordinater: null,
    },
    tilleggsdata: {
      angittFlyttedato,
      gyldigFraOgMed: fom,
      gyldigTilOgMed: tom,
      coAdressenavn: null,
      oppholdAnnetSted: null,
      kontaktadressetype: null,
    },
  }
}

export function utenlandskAdresse(
  adresselinje: string,
  bySted: string,
  landkode: string,
  fom: string | null,
  tom: string | null,
): HistoriskAdresse {
  return {
    adresse: `${adresselinje}, ${bySted}`,
    adresselinjer: [adresselinje, bySted],
    detaljer: {
      type: 'utenlandskAdresseIFrittFormat',
      adresselinje1: adresselinje,
      adresselinje2: null,
      adresselinje3: null,
      postkode: null,
      bySted,
      landkode,
    },
    tilleggsdata: {
      angittFlyttedato: null,
      gyldigFraOgMed: fom,
      gyldigTilOgMed: tom,
      coAdressenavn: null,
      oppholdAnnetSted: null,
      kontaktadressetype: 'Utland',
    },
  }
}

export function foreløpigVurdering(
  grunnlag: RegistrerTrygdetidGrunnlag,
): VurderingRespons<RegistrerTrygdetidVurdering> {
  const { kapittel19, kapittel20, lengde } = grunnlag
  return {
    vurdering: { kapittel19, kapittel20, lengde },
    vurdertTidspunkt: null,
    vurdertAvBrukerId: null,
    vurdertAvBrukerNavn: null,
    begrunnelse: null,
  }
}
