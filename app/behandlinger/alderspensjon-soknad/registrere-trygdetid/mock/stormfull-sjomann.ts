import type { MockPerson } from '~/mocks/aktivitet-mock'
import type { HistoriskAdresse, Innflytting, Kap19Periode, Utenlandsopphold, Utflytting } from '../types'
import {
  barn,
  innflytting,
  kap19,
  lagGrunnlag,
  lagPensjonspoengListe,
  medlemskapsunntak,
  norskAdresse,
  sluttdato,
  tilKap20,
  utenlandsopphold,
  utflytting,
  år,
} from './felles'

// Født 11.07.1958 i Stavanger. Sjømann og senere oljearbeider: ti opphold i utlandet, oppgitt i søknaden.
// Som i Folkeregisteret er bare opphold på minst 12 måneder registrert som utflytting, med opphør av norsk
// bostedsadresse. De korte oppholdene finnes bare i søknaden og MEDL. Bare noen utflyttinger har utflyttingsdato,
// og gyldighetstidspunktet er registreringsdatoen. Lange tabeller for å teste sortering og popout-vinduer.

const FNR = '11875822222'
const FODSELSDATO = '1958-07-11'

export const person: MockPerson = {
  fornavn: 'STORMFULL',
  etternavn: 'SJØMANN',
  fnr: FNR,
  fodselsdato: FODSELSDATO,
}

/** [land, ut, inn, by, gate] – ut og inn er første dag ute og første dag hjemme igjen */
const UTENLANDSOPPHOLD: [string, string, string, string, string][] = [
  ['NLD', '1978-03-01', '1979-02-01', 'Rotterdam', 'Wilhelminakade 1'],
  ['GBR', '1981-05-01', '1982-09-01', 'Aberdeen', 'Union Street 22'],
  ['SGP', '1984-01-15', '1985-06-01', 'Singapore', 'Orchard Road 300'],
  ['USA', '1987-02-01', '1988-03-01', 'New Orleans', 'Canal Street 500'],
  ['NGA', '1990-10-01', '1991-12-01', 'Lagos', 'Broad Street 14'],
  ['BRA', '1994-04-01', '1995-08-01', 'Rio de Janeiro', 'Avenida Atlântica 1702'],
  ['ARE', '1998-01-01', '1999-06-01', 'Abu Dhabi', 'Corniche Road 9'],
  ['GBR', '2002-02-01', '2003-02-01', 'Aberdeen', 'King Street 8'],
  ['AUS', '2006-09-01', '2008-01-15', 'Perth', 'St Georges Terrace 77'],
  ['CAN', '2011-03-01', '2012-04-01', 'St. John’s', 'Water Street 140'],
]

function dagenFør(dato: string) {
  return new Date(Date.parse(`${dato}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10)
}

function leggTilDager(dato: string, dager: number) {
  return new Date(Date.parse(`${dato}T00:00:00Z`) + dager * 86_400_000).toISOString().slice(0, 10)
}

/** Folkeregisteret registrerer bare utflytting når oppholdet er ment å vare minst 12 måneder */
const erMeldtFlytting = ([, ut, inn]: [string, string, string, string, string]) =>
  Date.parse(inn) - Date.parse(ut) >= 365 * 86_400_000

const MELDTE = UTENLANDSOPPHOLD.filter(erMeldtFlytting)

function inntektIG(ar: number): number {
  const ute = UTENLANDSOPPHOLD.some(([, ut, inn]) => ar > Number(ut.slice(0, 4)) && ar < Number(inn.slice(0, 4)))
  return ute ? 0 : 3.5 + (ar % 5) * 0.3
}

const hjemmeFra = ['1974-07-11', ...MELDTE.map(([, , inn]) => inn)]
const hjemmeTil = [...MELDTE.map(([, ut]) => dagenFør(ut)), sluttdato(FODSELSDATO)]

const kap19Perioder: Kap19Periode[] = hjemmeFra.map((fom, i) =>
  kap19(970001 + i, fom, hjemmeTil[i], { poengIInnAr: i > 0, poengIUtAr: i < hjemmeFra.length - 1 }),
)

const innflyttinger: Innflytting[] = MELDTE.map(([land, , inn], i) => innflytting(land, leggTilDager(inn, 3 + i * 4)))
const utflyttinger: Utflytting[] = MELDTE.map(([land, ut], i) =>
  i % 2 === 0 ? utflytting(land, null, leggTilDager(ut, 6 + i)) : utflytting(land, ut, leggTilDager(ut, -10)),
)
const opphold: Utenlandsopphold[] = UTENLANDSOPPHOLD.map(([land, ut, inn], i) =>
  utenlandsopphold(87001 + i, land, ut, dagenFør(inn), { arbeidet: true }),
)

const STAVANGER = [
  'Øvre Holmegate 3, 4006 Stavanger',
  'Pedersgata 45, 4013 Stavanger',
  'Madlaveien 12, 4009 Stavanger',
  'Hillevågsveien 88, 4016 Stavanger',
  'Tjensvollveien 6, 4021 Stavanger',
]

const bosteder: HistoriskAdresse[] = hjemmeFra.map((fom, i) =>
  norskAdresse(STAVANGER[i % STAVANGER.length], fom, i === hjemmeFra.length - 1 ? null : hjemmeTil[i]),
)

export const grunnlag = lagGrunnlag({
  fodselsdato: FODSELSDATO,
  dato66årsutgang: sluttdato(FODSELSDATO),
  pensjonspoeng: lagPensjonspoengListe(1976, FNR, 91000, inntektIG),
  // Ektefellen var hjemme med barna og fikk omsorgspoeng mens søker var til sjøs. Ett barn døde som spedbarn.
  barn: [barn('1983-02-14'), barn('1986-10-01', 'NOR', '1987-01-20'), barn('1990-06-30', 'GBR')],
  andreForeldresOmsorgspoengAar: år(1983, 1997),
  kapittel19: kap19Perioder,
  kapittel20: tilKap20(kap19Perioder),
  innflyttingsHistorikk: innflyttinger,
  utflyttingsHistorikk: utflyttinger,
  adressehistorikk: {
    bostedsadresser: bosteder,
    oppholdsadresser: [],
    kontaktadresser: [],
  },
  utenlandsopphold: opphold,
  // Medlem som sjømann på norskregistrert skip under de første oppholdene, deretter unntak for arbeid offshore.
  medlemskapsunntak: UTENLANDSOPPHOLD.map(([land, ut, inn], i) =>
    i < 3
      ? medlemskapsunntak(1870001 + i, 'NOR', ut, dagenFør(inn), {
          medlem: true,
          dekning: 'Full',
          grunnlag: 'FTL_2_6',
        })
      : medlemskapsunntak(1870001 + i, land, ut, dagenFør(inn), { kildesystem: i % 2 ? 'AVGSYS' : 'MEDL' }),
  ),
})
