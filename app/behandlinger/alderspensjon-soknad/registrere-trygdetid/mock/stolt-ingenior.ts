import type { MockPerson } from '~/mocks/aktivitet-mock'
import {
  innflytting,
  kap19,
  lagGrunnlag,
  lagPensjonspoengListe,
  medlemskapsunntak,
  norskAdresse,
  sluttdato,
  utenlandskAdresseIFrittFormat,
  utenlandsopphold,
  utflytting,
} from './felles'

// Født 02.11.1952 i Bergen. Født før 1954, så kun kapittel 19. Utvandret til USA 1978 (ingeniør i Houston),
// returnerte 1994. Jobbet i Göteborg 2001–2003; PDL mangler utflyttingsdato for Sverige, så datoen er
// gyldighetstidspunktet. Har poeng i både inn- og utår. Beholdt kontaktadresse i USA.

const FNR = '02915211111'
const FODSELSDATO = '1952-11-02'

export const person: MockPerson = {
  fornavn: 'STOLT',
  mellomnavn: 'GRÅ',
  etternavn: 'INGENIØR',
  fnr: FNR,
  fodselsdato: FODSELSDATO,
}

function inntektIG(ar: number): number {
  if (ar < 1978) return 3
  if (ar < 1994) return 0
  if (ar === 1994) return 2.5
  if (ar === 2001) return 3
  if (ar === 2002) return 0
  if (ar === 2003) return 2
  return 5.5
}

export const grunnlag = lagGrunnlag({
  fodselsdato: FODSELSDATO,
  dato66årsutgang: sluttdato(FODSELSDATO),
  pensjonspoeng: lagPensjonspoengListe(1976, FNR, 81000, inntektIG),
  kapittel19: [
    kap19(950001, '1968-11-02', '1978-08-31', { poengIUtAr: true }),
    kap19(950002, '1994-06-01', '2001-03-31', { poengIInnAr: true, poengIUtAr: true }),
    kap19(950003, '2003-09-01', sluttdato(FODSELSDATO), { poengIInnAr: true }),
  ],
  kapittel20: [],
  innflyttingsHistorikk: [
    innflytting('USA', '1994-06-01', '1994-06-08'),
    innflytting('SWE', '2003-09-01', '2003-09-03'),
  ],
  utflyttingsHistorikk: [
    utflytting('USA', '1978-09-01', '1978-09-01', '1978-09-15'),
    utflytting('SWE', null, '2001-04-02', '2001-04-10'),
  ],
  adressehistorikk: {
    bostedsadresser: [
      norskAdresse('Nygårdsgaten 4, 5015 Bergen', '1952-11-02', '1978-08-31'),
      norskAdresse('Kalfarveien 31, 5018 Bergen', '1994-06-01', '2001-03-31'),
      norskAdresse('Fjøsangerveien 50, 5054 Bergen', '2003-09-01', null),
    ],
    oppholdsadresser: [],
    kontaktadresser: [
      utenlandskAdresseIFrittFormat(['2200 Westheimer Rd', 'Houston, TX 77098'], 'USA', '1978-09-01', '1994-05-31'),
      utenlandskAdresseIFrittFormat(['Avenyn 12', '411 36 Göteborg'], 'SWE', '2001-04-01', '2003-08-31'),
    ],
  },
  utenlandsopphold: [
    utenlandsopphold(85001, 'USA', '1978-09-01', '1994-05-31', { arbeidet: true, pensjonsordning: 'Social Security' }),
    utenlandsopphold(85002, 'SWE', '2001-04-01', '2003-08-31', {
      arbeidet: true,
      pensjonsordning: 'Pensionsmyndigheten',
    }),
  ],
  // Unntak for arbeid i Sverige, og en feilregistrert periode med frivillig medlemskap i USA (avvist).
  medlemskapsunntak: [
    medlemskapsunntak(1850001, 'SWE', '2001-04-01', '2003-08-31', { grunnlag: 'FO_1408_1971_ART13_2A' }),
    medlemskapsunntak(1850002, 'USA', '1978-09-01', '1994-05-31', {
      medlem: true,
      dekning: 'FTL_2_9_1_ledd_a',
      grunnlag: 'FTL_2_8',
      status: 'AVST',
      statusaarsak: 'Feilregistrert',
      kildesystem: 'MEDL',
      registrertDato: '1978-10-12',
      beslutningDato: '1979-01-05',
    }),
  ],
})
