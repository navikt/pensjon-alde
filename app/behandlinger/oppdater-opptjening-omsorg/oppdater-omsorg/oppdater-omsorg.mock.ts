import type { AktivitetMocks, MockAktivitet, MockBehandling } from '~/mocks/aktivitet-mock'
import type { AktivitetTyper } from '~/types/aktivitet-typer'
import type { OppdaterOpptjeningGrunnlag, OppdaterOpptjeningVurdering } from './Opptjening/opptjening.types'

export const aktivitet = {
  navn: 'Oppdater opptjeningsgrunnlag omsorg',
  type: 'A100OppdaterOpptjeningOmsorgAktivitet',
} satisfies MockAktivitet

type OppdaterOmsorgAktivitet = AktivitetTyper<OppdaterOpptjeningGrunnlag, OppdaterOpptjeningVurdering>

const behandling: MockBehandling = {
  person: { fornavn: 'Ola', etternavn: 'Nordmann', fnr: '12345678901', fodselsdato: '1962-03-15' },
}

export default {
  standard: {
    beskrivelse: 'Ola Nordmann, omsorg for tre barn i 2010–2011, to saker å velge mellom.',
    behandling,
    grunnlag: {
      saker: [
        {
          sakId: 23077283,
          sakType: 'ALDER',
          sakStatus: 'LOPENDE',
        },
        {
          sakId: 23077284,
          sakType: 'UFOREP',
          sakStatus: 'OPPRETTET',
        },
      ],
      opptjeningsGrunnlagDto: {
        fnr: '12345678901',
        omsorgListe: [
          {
            omsorgId: 502059001,
            kilde: 'PEN',
            ar: 2010,
            omsorgType: 'OBU6',
            fnrOmsorgFor: '01011012345',
          },
          {
            omsorgId: 502059002,
            kilde: 'PEN',
            ar: 2011,
            omsorgType: 'OBU6',
            fnrOmsorgFor: '01011012345',
          },
          {
            omsorgId: 502059003,
            kilde: 'PEN',
            ar: 2010,
            omsorgType: 'OBO6H',
            fnrOmsorgFor: '01010254321',
          },
          {
            omsorgId: 502059004,
            kilde: 'PEN',
            ar: 2011,
            omsorgType: 'OBO6H',
            fnrOmsorgFor: '01010254321',
          },
          {
            omsorgId: 502059005,
            kilde: 'PEN',
            ar: 2010,
            omsorgType: 'OSFE',
            fnrOmsorgFor: '01014067890',
          },
          {
            omsorgId: 502059006,
            kilde: 'PEN',
            ar: 2011,
            omsorgType: 'OSFE',
            fnrOmsorgFor: '01014067890',
          },
        ],
      },
      opptjeningstyper: [
        {
          type: 'OSFE',
          beskrivelse: 'Omsorg for syke/funksjonshemmede/eldre',
        },
        {
          type: 'OBO7H',
          beskrivelse: 'Omsorg for barn over 7 år med hjelpestønad sats 3 eller 4',
        },
        {
          type: 'OBU7',
          beskrivelse: 'Omsorg for barn under 7 år - eget vedtak',
        },
        {
          type: 'OBO6H',
          beskrivelse: 'Omsorg for barn over 6 år med hjelpestønad sats 3 eller 4',
        },
        {
          type: 'OBU6',
          beskrivelse: 'Omsorg for barn under 6 år - eget vedtak',
        },
      ],
    },
  },
  ferdigVurdert: {
    beskrivelse: 'Ola Nordmann, omsorgen for 01011012345 i 2010 er slettet: registrert på feil forelder.',
    behandling: { ...behandling, aktivitetStatus: 'FULLFORT' },
    grunnlag: {
      saker: [
        {
          sakId: 23077283,
          sakType: 'ALDER',
          sakStatus: 'LOPENDE',
        },
      ],
      opptjeningsGrunnlagDto: {
        fnr: '12345678901',
        omsorgListe: [
          {
            omsorgId: 502059001,
            kilde: 'PEN',
            ar: 2010,
            omsorgType: 'OBU6',
            fnrOmsorgFor: '01011012345',
          },
          {
            omsorgId: 502059002,
            kilde: 'PEN',
            ar: 2011,
            omsorgType: 'OBU6',
            fnrOmsorgFor: '01011012345',
          },
          {
            omsorgId: 502059003,
            kilde: 'PEN',
            ar: 2010,
            omsorgType: 'OBO6H',
            fnrOmsorgFor: '01010254321',
          },
          {
            omsorgId: 502059004,
            kilde: 'PEN',
            ar: 2011,
            omsorgType: 'OBO6H',
            fnrOmsorgFor: '01010254321',
          },
        ],
      },
      opptjeningstyper: [
        {
          type: 'OSFE',
          beskrivelse: 'Omsorg for syke/funksjonshemmede/eldre',
        },
        {
          type: 'OBO7H',
          beskrivelse: 'Omsorg for barn over 7 år med hjelpestønad sats 3 eller 4',
        },
        {
          type: 'OBU7',
          beskrivelse: 'Omsorg for barn under 7 år - eget vedtak',
        },
        {
          type: 'OBO6H',
          beskrivelse: 'Omsorg for barn over 6 år med hjelpestønad sats 3 eller 4',
        },
        {
          type: 'OBU6',
          beskrivelse: 'Omsorg for barn under 6 år - eget vedtak',
        },
      ],
    },
    vurdering: {
      vurdering: {
        sakId: 23077283,
        fnr: '12345678901',
        omsorgTilSletting: [
          {
            ar: 2010,
            omsorgType: 'OBU6',
          },
        ],
      },
      begrunnelse: 'Omsorgsopptjeningen er registrert på feil forelder.',
      validering: null,
      vurdertTidspunkt: '2025-04-02T08:30:00.000000',
      vurdertAvBrukerId: 'A123456',
      vurdertAvBrukerNavn: 'Siri Saksbehandler',
    },
  },
} satisfies AktivitetMocks<OppdaterOmsorgAktivitet>
