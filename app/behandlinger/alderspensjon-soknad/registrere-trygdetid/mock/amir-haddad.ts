import type { Kap19Periode, RegistrerTrygdetidGrunnlag } from '../types'
import { lagPensjonspoengListe, norskAdresse, tilKap20, utenlandskAdresse } from './felles'

// Født 04.05.1962 i Aleppo, Syria (ikke avtaleland). Kom til Norge som asylsøker 12.11.1990, bodde i asylmottak
// og ble folkeregistrert 04.03.1991. Flyttet tilbake til Syria 2008–2013 for å drive familiebedriften, og kom
// tilbake til Norge etter krigsutbruddet. Seks måneder i Tyrkia i 2016 er oppgitt i søknaden, men ikke meldt
// som utflytting.

const FNR = '04056254321'

function inntektIG(ar: number): number {
  if (ar === 1991) return 0.8
  if (ar <= 1993) return 1.6
  if (ar <= 2007) return 2.4 + (ar - 1994) * 0.07
  if (ar === 2008) return 1.4
  if (ar <= 2012) return 0
  if (ar === 2013) return 0.6
  if (ar === 2016) return 1.2
  return Math.min(2.2 + (ar - 2014) * 0.06, 3)
}

const kap19Perioder: Kap19Periode[] = [
  {
    uuid: '6f1c2a10-0000-4000-8000-000000920001',
    trygdetidsgrunnlagId: 920001,
    state: 'UENDRET',
    land: 'NOR',
    fomDato: '1991-02-15',
    tomDato: '2008-05-31',
    poengIInnAr: false,
    poengIUtAr: true,
    endretAv: 'PEN',
    grunnlagKildeCode: 'PEN',
    versjon: 1,
    lengde: { ar: 17, mnd: 3, dager: 17 },
  },
  {
    uuid: '6f1c2a10-0000-4000-8000-000000920002',
    trygdetidsgrunnlagId: 920002,
    state: 'UENDRET',
    land: 'NOR',
    fomDato: '2013-01-20',
    tomDato: '2028-12-31',
    poengIInnAr: false,
    poengIUtAr: false,
    endretAv: 'PEN',
    grunnlagKildeCode: 'PEN',
    versjon: 1,
    lengde: { ar: 15, mnd: 11, dager: 12 },
  },
]

export const grunnlag: RegistrerTrygdetidGrunnlag = {
  dato16år: '1978-05-04',
  dato66årsutgang: '2028-12-31',
  pensjonspoeng: lagPensjonspoengListe(1991, FNR, 51000, inntektIG),
  kapittel19: { perioder: kap19Perioder, lengde: { ar: 33, mnd: 2, dager: 29 } },
  kapittel20: { perioder: tilKap20(kap19Perioder), lengde: { ar: 33, mnd: 2, dager: 29 } },
  lengde: { ar: 66, mnd: 5, dager: 28 },
  innflyttingsHistorikk: [
    { fraflyttingsland: 'SYR', gyldighetstidspunkt: '1991-03-04', ajourholdstidspunkt: '1991-03-06' },
    { fraflyttingsland: 'SYR', gyldighetstidspunkt: '2013-01-20', ajourholdstidspunkt: '2013-01-22' },
  ],
  utflyttingsHistorikk: [
    {
      tilflyttingsland: 'SYR',
      utflyttingsdato: '2008-06-01',
      gyldighetstidspunkt: '2008-06-01',
      ajourholdstidspunkt: '2008-05-20',
    },
  ],
  adressehistorikk: {
    bostedsadresser: [
      norskAdresse('Tøyengata 12, 0190 Oslo', '1991-03-04', '1999-07-31', '1991-02-15'),
      norskAdresse('Fjellgata 3, 2004 Lillestrøm', '1999-08-01', '2008-05-31'),
      norskAdresse('Kirkegata 8, 3015 Drammen', '2013-01-20', null, '2013-01-14'),
    ],
    oppholdsadresser: [norskAdresse('Hvalstad asylmottak, 1395 Hvalstad', '1990-11-20', '1991-02-14', null)],
    kontaktadresser: [utenlandskAdresse('Baron Street 14', 'Aleppo', 'SYR', '2008-06-01', '2013-01-19')],
  },
  utenlandsopphold: [
    {
      utenlandsoppholdId: 82001,
      fom: '1978-05-04',
      tom: '1990-11-11',
      land: 'SYR',
      pensjonsordning: null,
      bodd: true,
      arbeidet: true,
      persongrunnlagId: 7002,
      version: 1,
      changeStamp: null,
    },
    {
      utenlandsoppholdId: 82002,
      fom: '2008-06-01',
      tom: '2012-12-31',
      land: 'SYR',
      pensjonsordning: null,
      bodd: true,
      arbeidet: true,
      persongrunnlagId: 7002,
      version: 1,
      changeStamp: null,
    },
    {
      utenlandsoppholdId: 82003,
      fom: '2016-02-01',
      tom: '2016-08-15',
      land: 'TUR',
      pensjonsordning: null,
      bodd: true,
      arbeidet: false,
      persongrunnlagId: 7002,
      version: 1,
      changeStamp: null,
    },
  ],
}
