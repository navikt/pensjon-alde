import type { MockPerson } from '~/mocks/aktivitet-mock'
import {
  innflytting,
  kap20,
  lagGrunnlag,
  lagPensjonspoengListe,
  medlemskapsunntak,
  norskAdresse,
  sluttdato,
  utenlandskAdresse,
  utenlandsopphold,
  utflytting,
} from './felles'

// Født 20.08.1965 i Kraków, Polen (EØS). Født etter 1962, så kun kapittel 20. Kom til Norge som
// bygningsarbeider 01.05.2004, flyttet til Tyskland for jobb 2009–2011, tilbake til Norge 2011.
// Utflyttingen i 2009 mangler utflyttingsdato i PDL, så datoen i «Inn- og utvandring» er gyldighetstidspunktet.
// Har beholdt kontaktadresse hos familien i Polen, og oppgir polsk og tysk pensjonsordning i søknaden.

const FNR = '20886598765'
const FODSELSDATO = '1965-08-20'

export const person: MockPerson = {
  fornavn: 'FLITTIG',
  etternavn: 'SNEKKER',
  fnr: FNR,
  fodselsdato: FODSELSDATO,
}

function inntektIG(ar: number): number {
  if (ar === 2004) return 2.1
  if (ar <= 2008) return 4.2
  if (ar <= 2010) return 0
  if (ar === 2011) return 2.0
  return 4.8
}

export const grunnlag = lagGrunnlag({
  fodselsdato: FODSELSDATO,
  dato66årsutgang: sluttdato(FODSELSDATO),
  pensjonspoeng: lagPensjonspoengListe(2004, FNR, 71000, inntektIG),
  kapittel19: [],
  kapittel20: [kap20(940001, '2004-05-01', '2009-03-14'), kap20(940002, '2011-09-01', sluttdato(FODSELSDATO))],
  innflyttingsHistorikk: [
    innflytting('POL', '2004-05-10', '2004-05-12'),
    innflytting('DEU', '2011-09-01', '2011-09-05'),
  ],
  utflyttingsHistorikk: [utflytting('DEU', null, '2009-03-20', '2009-03-25')],
  adressehistorikk: {
    bostedsadresser: [
      norskAdresse('Grønlandsleiret 40, 0190 Oslo', '2004-05-10', '2009-03-14', '2004-05-01'),
      norskAdresse('Storgata 101, 3018 Drammen', '2011-09-01', '2019-12-31'),
      norskAdresse('Bølerlia 22, 0689 Oslo', '2020-01-01', null),
    ],
    oppholdsadresser: [
      utenlandskAdresse('Kaiserstraße 12', '60311', 'Frankfurt am Main', 'DEU', '2009-03-15', '2011-08-31'),
    ],
    kontaktadresser: [utenlandskAdresse('ul. Floriańska 3/7', '31-019', 'Kraków', 'POL', '2004-05-10', null)],
  },
  utenlandsopphold: [
    utenlandsopphold(84001, 'POL', '1981-08-20', '2004-04-30', { arbeidet: true, pensjonsordning: 'ZUS' }),
    utenlandsopphold(84002, 'DEU', '2009-03-15', '2011-08-31', {
      arbeidet: true,
      pensjonsordning: 'Deutsche Rentenversicherung',
    }),
  ],
  medlemskapsunntak: [
    medlemskapsunntak(1840001, 'DEU', '2009-03-15', '2011-08-31', {
      kildesystem: 'srvmelosys',
      grunnlag: 'FO_883_2004_ART11_3A',
      registrertDato: '2009-04-02',
      beslutningDato: '2009-04-20',
    }),
  ],
})
