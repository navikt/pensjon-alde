import type { AktivitetMocks, MockBehandling, MockPerson } from '~/mocks/aktivitet-mock'
import { foreløpigVurdering } from './mock/felles'
import * as flittigSnekker from './mock/flittig-snekker'
import * as modigReisende from './mock/modig-reisende'
import * as roligBonde from './mock/rolig-bonde'
import * as rufseteArkiv from './mock/rufsete-arkiv'
import * as stoltIngenior from './mock/stolt-ingenior'
import * as stormfullSjomann from './mock/stormfull-sjomann'
import type { RegistrerTrygdetidAktivitet } from './types'

const { adressehistorikk: _adressehistorikk, ...modigReisendeUtenAdressehistorikk } = modigReisende.grunnlag

function behandling(person: MockPerson, aktivitetStatus?: MockBehandling['aktivitetStatus']): MockBehandling {
  return { person, aktivitetStatus, aktivitetNavn: 'Registrer trygdetid', aktivitetType: 'Alde_RegistrerTrygdetid' }
}

// Mockdata for aktiviteten. Personene og grunnlagene ligger i ./mock. Behandlingene lages av mock-serveren.
export default {
  standard: {
    behandlingId: 1000004,
    aktivitetId: 9040001,
    behandling: behandling(modigReisende.person),
    beskrivelse: 'MODIG REISENDE (1962): innvandret fra Syria 1990, tilbake i Syria 2008–2013. Begge kapitler.',
    grunnlag: modigReisende.grunnlag,
    vurdering: foreløpigVurdering(modigReisende.grunnlag),
  },
  utenAdressehistorikk: {
    behandlingId: 1000005,
    aktivitetId: 9050001,
    behandling: behandling(modigReisende.person),
    beskrivelse: 'MODIG REISENDE uten adressehistorikk (PEN utelater feltet når det er null).',
    grunnlag: modigReisendeUtenAdressehistorikk,
    vurdering: foreløpigVurdering(modigReisende.grunnlag),
  },
  bosattHeleLivet: {
    behandlingId: 1000006,
    aktivitetId: 9060001,
    behandling: behandling(roligBonde.person),
    beskrivelse:
      'ROLIG BONDE (1960): bodd i Norge hele livet. Én periode, ingen flytting, omsorgspoeng, matrikkel- og postboksadresse.',
    grunnlag: roligBonde.grunnlag,
    vurdering: foreløpigVurdering(roligBonde.grunnlag),
  },
  eosArbeidstaker: {
    behandlingId: 1000007,
    aktivitetId: 9070001,
    behandling: behandling(flittigSnekker.person),
    beskrivelse:
      'FLITTIG SNEKKER (1965): EØS-arbeidstaker fra Polen, i Tyskland 2009–2011. Kun kapittel 20. Utflytting uten utflyttingsdato.',
    grunnlag: flittigSnekker.grunnlag,
    vurdering: foreløpigVurdering(flittigSnekker.grunnlag),
  },
  utvandretOgReturnert: {
    behandlingId: 1000008,
    aktivitetId: 9080001,
    behandling: behandling(stoltIngenior.person),
    beskrivelse: 'STOLT INGENIØR (1952): i USA 1978–1994 og Sverige 2001–2003. Kun kapittel 19, poeng i inn- og utår.',
    grunnlag: stoltIngenior.grunnlag,
    vurdering: foreløpigVurdering(stoltIngenior.grunnlag),
  },
  kanttilfeller: {
    behandlingId: 1000009,
    aktivitetId: 9090001,
    behandling: behandling(rufseteArkiv.person),
    beskrivelse:
      'RUFSETE ARKIV (1961): YUG/XUK/ATF_V1/ukjent landkode, tomme felt, åpne perioder uten lengde, ingen pensjonspoeng.',
    grunnlag: rufseteArkiv.grunnlag,
    vurdering: foreløpigVurdering(rufseteArkiv.grunnlag),
  },
  påbegyntVurdering: {
    behandlingId: 1000010,
    aktivitetId: 9100001,
    behandling: behandling(modigReisende.person),
    beskrivelse:
      'MODIG REISENDE, påbegynt: siste periode i kap. 19 er fjernet og delt i to nye rundt oppholdet i Tyrkia 2016.',
    grunnlag: modigReisende.grunnlag,
    vurdering: modigReisende.påbegyntVurdering,
  },
  ferdigVurdert: {
    behandlingId: 1000011,
    aktivitetId: 9110001,
    behandling: behandling(roligBonde.person, 'FULLFORT'),
    beskrivelse: 'ROLIG BONDE, aktiviteten er fullført: skrivebeskyttet visning.',
    grunnlag: roligBonde.grunnlag,
    vurdering: roligBonde.ferdigVurdering,
  },
  mangeFlyttinger: {
    behandlingId: 1000012,
    aktivitetId: 9120001,
    behandling: behandling(stormfullSjomann.person),
    beskrivelse:
      'STORMFULL SJØMANN (1958): sjømann med ti utenlandsopphold, 11 perioder per kapittel og lange tabeller.',
    grunnlag: stormfullSjomann.grunnlag,
    vurdering: foreløpigVurdering(stormfullSjomann.grunnlag),
  },
} satisfies AktivitetMocks<RegistrerTrygdetidAktivitet>
