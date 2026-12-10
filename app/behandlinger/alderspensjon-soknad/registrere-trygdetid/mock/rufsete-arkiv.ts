import type { MockPerson } from '~/mocks/aktivitet-mock'
import type { HistoriskAdresse } from '../types'
import {
  innflytting,
  kap19,
  kap20,
  lagGrunnlag,
  medlemskapsunntak,
  norskAdresse,
  postadresseIFrittFormat,
  sluttdato,
  ukjentBosted,
  utenlandsopphold,
  utflytting,
} from './felles'

// Kanttilfeller og dårlig datakvalitet. Født 30.01.1961 i Beograd (da Jugoslavia), kom til Norge 1979.
// - Historisk landkode (YUG), PENs ukjent land (XUK), versjonert LandKode (ATF_V1) og en kode som ikke finnes.
// - Innflytting uten land og uten datoer.
// - Åpen trygdetidsperiode uten tom-dato og en periode uten fom: ingen lengde, og total lengde mangler.
// - Utenlandsopphold med tomme felt.
// - Ukjent bosted, adresse i fritt format, adresse uten tekst og uten tilleggsdata.
// - Ingen pensjonspoeng.
// - Ukjent bosted i over to år, så Folkeregisteret har registrert en administrativ utflytting til XUK uten dato.
// - Gammel bostedsadresse uten oppgitt flyttedato (migrert fra det gamle Folkeregisteret).
// - MEDL: uavklart åpen periode, ukjent lovvalgsland og en periode der nesten alt mangler.

const FODSELSDATO = '1961-01-30'

export const person: MockPerson = {
  fornavn: 'RUFSETE',
  etternavn: 'ARKIV',
  fnr: '30816133333',
  fodselsdato: FODSELSDATO,
}

const adresseUtenTekst: HistoriskAdresse = {
  adresse: '',
  adresselinjer: [],
  detaljer: { type: 'ukjentBosted', bostedskommune: null },
  tilleggsdata: null,
}

export const grunnlag = lagGrunnlag({
  fodselsdato: FODSELSDATO,
  dato66årsutgang: sluttdato(FODSELSDATO),
  pensjonspoeng: [],
  kapittel19: [
    kap19(960001, '1979-06-01', '1995-12-31'),
    kap19(960002, '1996-01-01', null, { poengIInnAr: true }),
    kap19(960003, null, '2027-12-31', { kilde: 'SAKSB', endretAv: 'Z990000' }),
  ],
  kapittel20: [kap20(960101, '1979-06-01', null)],
  innflyttingsHistorikk: [
    innflytting('YUG', '2017-09-28'),
    innflytting(null, null, null),
    innflytting('XYZ', '1998-02-03'),
  ],
  utflyttingsHistorikk: [utflytting('XUK', null, '1997-05-02'), utflytting(null, null, null, null)],
  adressehistorikk: {
    bostedsadresser: [
      norskAdresse('Thereses gate 20, 0168 Oslo', '1979-06-01', '1995-02-28', null),
      ukjentBosted('0301', '1995-03-01', '1997-05-01'),
      norskAdresse('Trondheimsveien 100, 0565 Oslo', '1998-02-01', null, '1998-01-20'),
    ],
    oppholdsadresser: [adresseUtenTekst],
    kontaktadresser: [postadresseIFrittFormat(['c/o Rufsete', 'Postboks 77 Sentrum', '0101 Oslo'], '2010-01-01', null)],
  },
  utenlandsopphold: [
    utenlandsopphold(86001, 'YUG', '1977-01-30', '1979-05-31', { arbeidet: true }),
    utenlandsopphold(86002, 'ATF_V1', '1997-05-01', '1998-01-31', { bodd: null, arbeidet: null }),
    utenlandsopphold(86003, null, null, null, { bodd: null, arbeidet: null }),
  ],
  medlemskapsunntak: [
    medlemskapsunntak(1860001, 'ATF_V1', '1997-05-01', null, {
      status: 'UAVK',
      lovvalgstype: 'UAVK',
      kildesystem: 'AVGSYS',
      beslutningDato: null,
    }),
    medlemskapsunntak(1860002, null, '1998-02-01', '1998-02-01', {
      medlem: null,
      kildesystem: null,
      status: null,
      lovvalgstype: null,
      dekning: null,
      grunnlag: null,
      registrertDato: null,
      beslutningDato: null,
    }),
  ],
})
