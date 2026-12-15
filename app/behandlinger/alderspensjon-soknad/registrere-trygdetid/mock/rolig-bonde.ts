import type { MockPerson } from '~/mocks/aktivitet-mock'
import {
  barn,
  lagGrunnlag,
  lagPensjonspoengListe,
  matrikkeladresse,
  norskAdresse,
  omsorgspoeng,
  periode,
  postboksadresse,
  sluttdato,
  vurdering,
} from './felles'

// Født 15.03.1960 i Molde. Bodd i Norge hele livet: oppvekst på gård i Fræna, studerte i Trondheim, bosatt i
// Ålesund siden 1987. Tre barn (omsorgspoeng 1986–1993). Ingen inn- eller utflytting og ingen utenlandsopphold.
// Grunnlaget skal være helt «rent»: én periode per kapittel fra 16 år til sluttdato.

const FNR = '15836012345'
const FODSELSDATO = '1960-03-15'

export const person: MockPerson = {
  fornavn: 'ROLIG',
  etternavn: 'BONDE',
  fnr: FNR,
  fodselsdato: FODSELSDATO,
}

function inntektIG(ar: number): number {
  if (ar < 1980) return 0.4
  if (ar < 1985) return 2.5
  if (ar <= 1993) return 0.9
  return Math.min(3.2 + (ar - 1994) * 0.05, 4.5)
}

const kap19Perioder = [periode(930001, '1976-03-15', sluttdato(FODSELSDATO))]

export const grunnlag = lagGrunnlag({
  fodselsdato: FODSELSDATO,
  dato66årsutgang: sluttdato(FODSELSDATO),
  pensjonspoeng: [
    ...lagPensjonspoengListe(1976, FNR, 61000, inntektIG),
    ...[1986, 1987, 1988, 1989, 1990, 1991, 1992, 1993].map((ar, i) => omsorgspoeng(61900 + i, FNR, ar)),
  ],
  barn: [barn('1986-04-18'), barn('1988-12-03'), barn('1991-07-27')],
  perioder: kap19Perioder,
  innflyttingsHistorikk: [],
  utflyttingsHistorikk: [],
  adressehistorikk: {
    bostedsadresser: [
      matrikkeladresse('Nordre Malmedal', '6440', 'Elnesvågen', '1960-03-15', '1979-08-14'),
      norskAdresse('Elgeseter gate 10, 7030 Trondheim', '1979-08-15', '1987-06-30'),
      norskAdresse('Kongens gate 5, 6002 Ålesund', '1987-07-01', null),
    ],
    oppholdsadresser: [],
    kontaktadresser: [postboksadresse('123', '6001', 'Ålesund', '2015-01-01', null)],
  },
  utenlandsopphold: [],
})

const vurdert = vurdering(kap19Perioder, {
  tidspunkt: '2026-11-03T10:15:00',
  ident: 'Z990000',
  navn: 'Test Testesen',
})

export const ferdigVurdering = {
  ...vurdert,
  begrunnelse: 'Bodd i Norge hele livet. Ingen avvik mellom kildene.',
  vurdering: vurdert.vurdering && {
    ...vurdert.vurdering,
    tekstIBrev: 'Du har bodd i Norge sammenhengende siden du fylte 16 år, og har full trygdetid.',
  },
}
