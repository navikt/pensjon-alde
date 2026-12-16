import type { MockPerson } from '~/mocks/aktivitet-mock'
import {
  barn,
  innflytting,
  lagGrunnlag,
  lagPensjonspoengListe,
  norskAdresse,
  periode,
  sluttdato,
  utenlandskAdresseIFrittFormat,
  utenlandsopphold,
  utflytting,
  vurdering,
  år,
} from './felles'

// Født 04.05.1962 i Aleppo, Syria (ikke avtaleland). Kom til Norge som asylsøker 12.11.1990, bodde i asylmottak
// og ble folkeregistrert 04.03.1991 (oppgitt flyttedato 15.02.1991). Flyttet tilbake til Syria 2008–2013 for å drive familiebedriften, og kom
// tilbake til Norge etter krigsutbruddet. Seks måneder i Tyrkia i 2016 er oppgitt i søknaden, men ikke meldt
// som utflytting.

const FNR = '04856212345'
const FODSELSDATO = '1962-05-04'

export const person: MockPerson = {
  fornavn: 'MODIG',
  etternavn: 'REISENDE',
  fnr: FNR,
  fodselsdato: FODSELSDATO,
}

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

const kap19Perioder = [
  periode(920001, '1991-02-15', '2008-05-31', { poengIUtAr: true }),
  periode(920002, '2013-01-20', sluttdato(FODSELSDATO)),
]

export const grunnlag = lagGrunnlag({
  fodselsdato: FODSELSDATO,
  dato66årsutgang: sluttdato(FODSELSDATO),
  pensjonspoeng: lagPensjonspoengListe(1991, FNR, 51000, inntektIG),
  // Eldste barn født i Syria før flukten. Ektefellen har fått omsorgspoeng mens søker var i arbeid i Norge.
  barn: [barn('1988-09-12', 'SYR'), barn('1993-04-02'), barn('1997-11-23')],
  andreForeldresOmsorgspoengAar: [...år(1991, 2007), ...år(2013, 2015)],
  perioder: kap19Perioder,
  // Som i PDL: gyldighetstidspunktet på inn- og utflytting er registreringstidspunktet, ikke flyttedatoen.
  // Utflyttingen i 2008 er meldt på forhånd og mangler utflyttingsdato.
  innflyttingsHistorikk: [innflytting('SYR', '1991-03-06'), innflytting('SYR', '2013-01-22')],
  utflyttingsHistorikk: [utflytting('SYR', null, '2008-05-20')],
  adressehistorikk: {
    bostedsadresser: [
      norskAdresse('Tøyengata 12, 0190 Oslo', '1991-03-04', '1999-07-31', '1991-02-15'),
      norskAdresse('Fjellgata 3, 2004 Lillestrøm', '1999-08-01', '2008-05-31'),
      norskAdresse('Kirkegata 8, 3015 Drammen', '2013-01-20', null, '2013-01-14'),
    ],
    oppholdsadresser: [norskAdresse('Hvalstad asylmottak, 1395 Hvalstad', '1990-11-20', '1991-02-14', null)],
    // Kontaktadresse oppgitt av bruker, uten gyldighetsperiode.
    kontaktadresser: [utenlandskAdresseIFrittFormat(['Baron Street 14', 'Aleppo'], 'SYR', null, null)],
  },
  utenlandsopphold: [
    utenlandsopphold(82001, 'SYR', '1978-05-04', '1990-11-11', { arbeidet: true }),
    utenlandsopphold(82002, 'SYR', '2008-06-01', '2012-12-31', { arbeidet: true }),
    utenlandsopphold(82003, 'TUR', '2016-02-01', '2016-08-15'),
  ],
})

/** Saksbehandler har delt opp siste periode rundt oppholdet i Tyrkia i 2016, men ikke fullført. */
const påbegyntKap19 = [
  kap19Perioder[0],
  { ...kap19Perioder[1], state: 'FJERNET' as const },
  periode(920901, '2013-01-20', '2016-01-31', {
    state: 'LAGT_TIL',
    kilde: 'SAKSB',
    endretAv: 'Z990000',
    versjon: null,
  }),
  periode(920902, '2016-08-16', sluttdato(FODSELSDATO), {
    state: 'LAGT_TIL',
    kilde: 'SAKSB',
    endretAv: 'Z990000',
    versjon: null,
  }),
]

export const påbegyntVurdering = vurdering(påbegyntKap19)

/**
 * Saksbehandler har fortsatt med perioder som overlapper og mangler til og med-dato, og PEN har avvist vurderingen.
 * Indeksene i `felt` viser til periodene i den lagrede vurderingen, også den fjernede.
 */
const avvistKap19 = [
  kap19Perioder[0],
  { ...kap19Perioder[1], state: 'FJERNET' as const },
  periode(920901, '2013-01-20', '2016-08-31', {
    state: 'LAGT_TIL',
    kilde: 'SAKSB',
    endretAv: 'Z990000',
    versjon: null,
  }),
  periode(920902, '2016-08-16', null, {
    state: 'LAGT_TIL',
    kilde: 'SAKSB',
    endretAv: 'Z990000',
    versjon: null,
  }),
]

export const avvistVurdering = {
  ...vurdering(avvistKap19),
  validering: {
    feil: [
      { melding: 'Dato er påkrevd', felt: 'perioder[3].tomDato' },
      { melding: 'Perioden overlapper med annen periode', felt: 'perioder[2]' },
      { melding: 'Perioden overlapper med annen periode', felt: 'perioder[3]' },
      { melding: 'Perioden overlapper med annen periode', felt: 'perioder[3]' },
      { melding: 'Perioden overlapper med annen periode', felt: 'perioder[2]' },
    ],
  },
}
