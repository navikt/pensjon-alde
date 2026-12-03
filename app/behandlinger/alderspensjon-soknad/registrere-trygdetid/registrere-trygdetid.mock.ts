import { lagBeholdning, lagPensjonspoeng } from '~/components/opptjening/test-data'
import type {
  DatoKilde,
  Datokandidat,
  OppholdINorge,
  OpptjeningAr,
  OvergangType,
  TrygdetidOvergang,
  TrygdetidUtlandGrunnlag,
} from '~/components/utland/types'
import type { AktivitetMocks } from '~/mocks/aktivitet-mock'
import type {
  Kap19Periode,
  Kap20Periode,
  RegistrerTrygdetidAktivitet,
  RegistrerTrygdetidGrunnlag,
  RegistrerTrygdetidVurdering,
} from './types'

// Mockdata for aktiviteten. Behandlingene ligger i app/mocks/data/behandling-1000004.json og behandling-1000005.json.
// Søker er født 15.03.1960, bodde i Norge til 1985, jobbet i Sverige 1985–1992, og studerte i USA 1995–1996
// (oppgitt i søknaden, frivillig medlem i MEDL). Innreise 1992 og 1996 har bevisste datoavvik mellom kildene.

const FNR = '15036012345'

const GRUNNBELOP: Record<number, number> = {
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

function inntektIG(ar: number): number {
  if (ar <= 1979) return [0.4, 0.8, 1.5, 2.1][ar - 1976]
  if (ar <= 1984) return 3 + (ar - 1980) * 0.2
  if (ar === 1985) return 2.2
  if (ar <= 1991) return 0
  if (ar === 1992) return 1.8
  if (ar === 1995) return 0.3
  if (ar === 1996) return 0.6
  return Math.min(4.2 + (ar - 1993) * 0.08, 7.5)
}

function pensjonspoengFor(inntekt: number, g: number): number {
  if (inntekt <= g) return 0
  const overG = Math.min(inntekt, 6 * g) - g
  const over6G = Math.max(Math.min(inntekt, 12 * g) - 6 * g, 0) / 3
  return Math.round(((overG + over6G) / g) * 100) / 100
}

const opptjening: OpptjeningAr[] = Object.entries(GRUNNBELOP).map(([arTekst, grunnbelop]) => {
  const ar = Number(arTekst)
  const pensjonsgivendeInntekt = Math.round(inntektIG(ar) * grunnbelop)
  return {
    ar,
    pensjonsgivendeInntekt,
    grunnbelop,
    pensjonspoeng: pensjonspoengFor(pensjonsgivendeInntekt, grunnbelop),
    underEnG: pensjonsgivendeInntekt < grunnbelop,
  }
})

const pensjonspoeng = opptjening
  .filter(ar => ar.ar <= 2009 && (ar.pensjonsgivendeInntekt ?? 0) > 0)
  .map((ar, indeks) =>
    lagPensjonspoeng({
      pensjonspoengId: 50000 + indeks,
      fnr: FNR,
      kilde: 'POPP',
      pensjonspoengType: 'PPI',
      ar: ar.ar,
      anvendtPi: ar.pensjonsgivendeInntekt,
      poeng: ar.pensjonspoeng,
    }),
  )

const beholdning = [2021, 2022, 2023, 2024, 2025].flatMap((ar, indeks) => {
  const belop = 3_400_000 + indeks * 180_000
  return [
    lagBeholdning({
      beholdningId: 70000 + indeks * 2,
      fnr: FNR,
      status: 'GJELDENDE',
      fomDato: `${ar}-01-01`,
      tomDato: `${ar}-04-30`,
      belop,
      oppdateringArsak: 'NY_OPPTJENING',
    }),
    lagBeholdning({
      beholdningId: 70001 + indeks * 2,
      fnr: FNR,
      status: 'GJELDENDE',
      fomDato: `${ar}-05-01`,
      tomDato: ar === 2025 ? null : `${ar}-12-31`,
      belop: Math.round(belop * 1.04),
      oppdateringArsak: 'REGULERING',
    }),
  ]
})

const kap19Perioder: Kap19Periode[] = [
  {
    trygdetidsgrunnlagId: 910001,
    state: 'UENDRET',
    land: 'NOR',
    fomDato: '1976-03-15',
    tomDato: '1985-08-31',
    poengIInnAr: false,
    poengIUtAr: true,
    ikkeProRata: false,
    endretAv: 'PEN',
    grunnlagKildeCode: 'PEN',
    versjon: 1,
    lengde: { ar: 9, mnd: 5, dager: 17 },
  },
  {
    trygdetidsgrunnlagId: 910002,
    state: 'UENDRET',
    land: 'SWE',
    fomDato: '1985-09-01',
    tomDato: '1992-05-31',
    poengIInnAr: false,
    poengIUtAr: false,
    ikkeProRata: false,
    endretAv: 'EESSI',
    grunnlagKildeCode: 'EESSI',
    versjon: 1,
    lengde: { ar: 6, mnd: 9, dager: 0 },
  },
  {
    trygdetidsgrunnlagId: 910003,
    state: 'UENDRET',
    land: 'NOR',
    fomDato: '1992-06-01',
    tomDato: '2026-12-31',
    poengIInnAr: true,
    poengIUtAr: false,
    ikkeProRata: false,
    endretAv: 'Z990000',
    grunnlagKildeCode: 'SAKSB',
    versjon: 2,
    lengde: { ar: 34, mnd: 7, dager: 0 },
  },
]

const kap20Perioder: Kap20Periode[] = kap19Perioder.map(
  ({ poengIInnAr: _inn, poengIUtAr: _ut, trygdetidsgrunnlagId, ...periode }) => ({
    ...periode,
    trygdetidsgrunnlagId: trygdetidsgrunnlagId === null ? null : trygdetidsgrunnlagId + 100,
  }),
)

const kapittel19 = { perioder: kap19Perioder, lengde: { ar: 50, mnd: 9, dager: 17 } }
const kapittel20 = { perioder: kap20Perioder, lengde: { ar: 50, mnd: 9, dager: 17 } }
const lengde = { ar: 101, mnd: 7, dager: 4 }

function overgang(
  type: OvergangType,
  land: string,
  foreslattDato: string | null,
  kandidater: Datokandidat[],
): TrygdetidOvergang {
  const datoer = new Set(kandidater.map(kandidat => kandidat.dato).filter(Boolean))
  return { type, land, kandidater, foreslattDato, samsvar: datoer.size <= 1 }
}

function utenKilde(opphold: OppholdINorge[], kilde: DatoKilde): OppholdINorge[] {
  const fjern = (o: TrygdetidOvergang | null) =>
    o &&
    overgang(
      o.type,
      o.land ?? '',
      o.foreslattDato,
      o.kandidater.filter(kandidat => kandidat.kilde !== kilde),
    )
  return opphold.map(o => ({ ...o, innreise: fjern(o.innreise), utreise: fjern(o.utreise) }))
}

const opphold: OppholdINorge[] = [
  {
    id: 'opphold-1',
    innreise: null,
    utreise: overgang('UTREISE', 'SWE', '1985-08-31', [
      { kilde: 'PDL_UTVANDRING', dato: '1985-08-31', kildedato: '1985-09-01', detalj: 'Utflyttingsdato' },
      {
        kilde: 'ADRESSE_GYLDIG_TIL',
        dato: '1985-08-31',
        kildedato: '1985-08-31',
        detalj: 'Kongens gate 10, 7011 Trondheim',
      },
      { kilde: 'MEDL', dato: '1985-08-31', kildedato: '1985-09-01', detalj: 'FO_13_1, unntatt', medlem: false },
      { kilde: 'SOKNAD', dato: '1985-08-31', kildedato: '1985-09-01', detalj: 'Bodd og arbeidet i Sverige' },
    ]),
  },
  {
    id: 'opphold-2',
    innreise: overgang('INNREISE', 'SWE', '1992-05-20', [
      { kilde: 'PDL_INNVANDRING', dato: '1992-06-10', kildedato: '1992-06-10', detalj: 'Gyldighetstidspunkt' },
      { kilde: 'ADRESSE_GYLDIG_FRA', dato: '1992-06-10', kildedato: '1992-06-10', detalj: 'Storgata 1, 0182 Oslo' },
      { kilde: 'ADRESSE_FLYTTEDATO', dato: '1992-05-20', kildedato: '1992-05-20', detalj: 'Storgata 1, 0182 Oslo' },
      { kilde: 'MEDL', dato: '1992-06-01', kildedato: '1992-05-31', detalj: 'FO_13_1, unntatt', medlem: false },
      { kilde: 'SOKNAD', dato: '1992-06-01', kildedato: '1992-05-31', detalj: 'Bodd og arbeidet i Sverige' },
    ]),
    utreise: overgang('UTREISE', 'USA', '1995-08-19', [
      { kilde: 'PDL_UTVANDRING', dato: '1995-08-19', kildedato: '1995-08-20', detalj: 'Gyldighetstidspunkt' },
      { kilde: 'ADRESSE_GYLDIG_TIL', dato: '1995-08-19', kildedato: '1995-08-19', detalj: 'Storgata 1, 0182 Oslo' },
      { kilde: 'MEDL', dato: '1995-08-14', kildedato: '1995-08-15', detalj: 'FTL_2-8, frivillig medlem', medlem: true },
      { kilde: 'SOKNAD', dato: '1995-08-14', kildedato: '1995-08-15', detalj: 'Bodd i USA, ikke arbeidet' },
    ]),
  },
  {
    id: 'opphold-3',
    innreise: overgang('INNREISE', 'USA', '1996-07-02', [
      {
        kilde: 'PDL_INNVANDRING',
        dato: '1996-07-02',
        kildedato: '1996-07-02',
        detalj: 'Mangler gyldighetstidspunkt, bruker ajourholdstidspunkt',
      },
      {
        kilde: 'ADRESSE_GYLDIG_FRA',
        dato: '1996-07-01',
        kildedato: '1996-07-01',
        detalj: 'Thereses gate 20, 0168 Oslo',
      },
      {
        kilde: 'ADRESSE_FLYTTEDATO',
        dato: '1996-06-20',
        kildedato: '1996-06-20',
        detalj: 'Thereses gate 20, 0168 Oslo',
      },
      { kilde: 'MEDL', dato: '1996-06-16', kildedato: '1996-06-15', detalj: 'FTL_2-8, frivillig medlem', medlem: true },
      { kilde: 'SOKNAD', dato: '1996-06-16', kildedato: '1996-06-15', detalj: 'Bodd i USA, ikke arbeidet' },
    ]),
    utreise: null,
  },
]

const trygdetidUtland: TrygdetidUtlandGrunnlag = {
  utenlandsoppholdSoknad: [
    {
      utenlandsoppholdId: 81001,
      fom: '1985-09-01',
      tom: '1992-05-31',
      land: 'SWE',
      pensjonsordning: 'Pensionsmyndigheten',
      bodd: true,
      arbeidet: true,
      persongrunnlagId: 7001,
      version: 1,
      changeStamp: null,
    },
    {
      utenlandsoppholdId: 81002,
      fom: '1995-08-15',
      tom: '1996-06-15',
      land: 'USA',
      pensjonsordning: null,
      bodd: true,
      arbeidet: false,
      persongrunnlagId: 7001,
      version: 1,
      changeStamp: null,
    },
  ],
  landtilknytning: {
    fodeland: 'NOR',
    fodested: 'Trondheim',
    statsborgerskap: [{ land: 'NOR', fom: '1960-03-15', tom: null, historisk: false }],
  },
  innOgUtvandring: [
    {
      type: 'UTVANDRING',
      land: 'SWE',
      stedIUtlandet: 'Göteborg',
      utledetDato: '1985-09-01',
      regel: 'UTFLYTTINGSDATO',
      utflyttingsdato: '1985-09-01',
      gyldighetstidspunkt: '1985-09-10T00:00:00',
      ajourholdstidspunkt: '1985-09-12T00:00:00',
      historisk: true,
    },
    {
      type: 'INNVANDRING',
      land: 'SWE',
      stedIUtlandet: null,
      utledetDato: '1992-05-20',
      regel: 'BOSTEDSADRESSE_SAMME_GYLDIGHET',
      utflyttingsdato: null,
      gyldighetstidspunkt: '1992-06-10T00:00:00',
      ajourholdstidspunkt: '1992-06-15T00:00:00',
      historisk: true,
    },
    {
      type: 'UTVANDRING',
      land: 'USA',
      stedIUtlandet: 'Boston',
      utledetDato: '1995-08-19',
      regel: 'SISTE_BOSTEDSADRESSE_FOR',
      utflyttingsdato: null,
      gyldighetstidspunkt: '1995-08-20T00:00:00',
      ajourholdstidspunkt: '1995-09-01T00:00:00',
      historisk: true,
    },
    {
      type: 'INNVANDRING',
      land: 'USA',
      stedIUtlandet: null,
      utledetDato: '1996-07-02',
      regel: 'AJOURHOLDSTIDSPUNKT',
      utflyttingsdato: null,
      gyldighetstidspunkt: null,
      ajourholdstidspunkt: '1996-07-02T00:00:00',
      historisk: true,
    },
  ],
  adresser: [
    {
      type: 'BOSTED',
      adresse: 'Kongens gate 10, 7011 Trondheim',
      land: 'NOR',
      utenlandsk: false,
      angittFlyttedato: null,
      fom: '1960-03-15',
      tom: '1985-08-31',
      historisk: true,
    },
    {
      type: 'BOSTED',
      adresse: 'Avenyn 5, 411 36 Göteborg',
      land: 'SWE',
      utenlandsk: true,
      angittFlyttedato: '1985-09-01',
      fom: '1985-09-01',
      tom: '1992-05-31',
      historisk: true,
    },
    {
      type: 'BOSTED',
      adresse: 'Storgata 1, 0182 Oslo',
      land: 'NOR',
      utenlandsk: false,
      angittFlyttedato: '1992-05-20',
      fom: '1992-06-10',
      tom: '1995-08-19',
      historisk: true,
    },
    {
      type: 'OPPHOLD',
      adresse: '77 Massachusetts Ave, Cambridge MA 02139',
      land: 'USA',
      utenlandsk: true,
      angittFlyttedato: null,
      fom: '1995-08-20',
      tom: '1996-06-15',
      historisk: true,
    },
    {
      type: 'BOSTED',
      adresse: 'Thereses gate 20, 0168 Oslo',
      land: 'NOR',
      utenlandsk: false,
      angittFlyttedato: '1996-06-20',
      fom: '1996-07-01',
      tom: null,
      historisk: false,
    },
    {
      type: 'KONTAKT',
      adresse: 'Postboks 123, 0102 Oslo',
      land: 'NOR',
      utenlandsk: false,
      angittFlyttedato: null,
      fom: '2015-01-01',
      tom: null,
      historisk: false,
    },
  ],
  medlemskap: [
    {
      periodeId: 6100001,
      fom: '1985-09-01',
      tom: '1992-05-31',
      status: 'GYLD',
      lovvalgstype: 'ENDL',
      dekning: 'Unntatt',
      grunnlag: 'FO_13_1',
      land: 'SWE',
      medlem: false,
      forelopig: false,
    },
    {
      periodeId: 6100002,
      fom: '1995-08-15',
      tom: '1996-06-15',
      status: 'UAVK',
      lovvalgstype: 'FORL',
      dekning: 'FTL_2-9_1_ledd_a',
      grunnlag: 'FTL_2-8',
      land: 'USA',
      medlem: true,
      forelopig: true,
    },
  ],
  opptjening,
  opphold,
}

const grunnlag: RegistrerTrygdetidGrunnlag = {
  dato16år: '1976-03-15',
  dato66årsutgang: '2026-12-31',
  beholdning,
  pensjonspoeng,
  trygdetidUtland,
  kapittel19,
  kapittel20,
  lengde,
}

const foreløpigVurdering: RegistrerTrygdetidVurdering = { kapittel19, kapittel20, lengde }

const vurderingRespons = {
  vurdering: foreløpigVurdering,
  vurdertTidspunkt: null,
  vurdertAvBrukerId: null,
  vurdertAvBrukerNavn: null,
  begrunnelse: null,
}

export default {
  standard: {
    behandlingId: 1000004,
    aktivitetId: 9040001,
    grunnlag,
    vurdering: vurderingRespons,
  },
  kildefeil: {
    behandlingId: 1000005,
    aktivitetId: 9050001,
    grunnlag: {
      ...grunnlag,
      trygdetidUtland: {
        utenlandsoppholdSoknad: trygdetidUtland.utenlandsoppholdSoknad,
        landtilknytning: trygdetidUtland.landtilknytning,
        innOgUtvandring: trygdetidUtland.innOgUtvandring,
        adresser: trygdetidUtland.adresser,
        opphold: utenKilde(opphold, 'MEDL'),
        feil: [
          { kilde: 'MEDL', melding: 'Kunne ikke hente medlemskap fra MEDL' },
          { kilde: 'POPP', melding: 'Kunne ikke hente opptjening fra POPP' },
        ],
      },
    },
    vurdering: vurderingRespons,
  },
} satisfies AktivitetMocks<RegistrerTrygdetidAktivitet>
