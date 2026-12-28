import { type AktivitetMocks, MOCK_SAKSBEHANDLER, type MockAktivitet } from '~/mocks/aktivitet-mock'
import { EpsType, type KontrollerInntektsopplysningerForEpsAktivitet } from './types'

export const aktivitet = {
  navn: 'Kontroller inntektsopplysninger for EPS',
  type: 'FleksibelApSakA203VurderInntektForEpsAktivitet',
} satisfies MockAktivitet

const mocks = {
  standard: {
    behandling: {
      person: { fornavn: 'SNILL', etternavn: 'MANN', fnr: '12345678901', fodselsdato: '1962-03-15' },
    },
    grunnlag: {
      oppgittInntekt: '450000',
      grunnbelop: '124028',
      sokerKontaktinfo: {
        reservertMotDigitalVarsling: false,
        aktivDigitalt: true,
      },
      epsInformasjon: {
        fnr: '98765432100',
        fornavn: 'GLAD',
        etternavn: 'DAME',
        forkortetNavn: 'DAME GLAD',
      },
      estimertInntektOver2gOgOppgittInntektUnder2g: true,
      oppgittInntektUnder2g: true,
      estimertInntektOver2g: true,
      onsketVirkningsdato: '2025-04-01',
      epsType: EpsType.SAMBOER,
    },
  },
} satisfies AktivitetMocks<KontrollerInntektsopplysningerForEpsAktivitet>

export default {
  ...mocks,
  ferdigVurdert: {
    beskrivelse: 'SNILL MANN, samboerens inntekt er kontrollert: over 2G selv om oppgitt inntekt er under.',
    behandling: { ...mocks.standard.behandling, aktivitetStatus: 'FULLFORT' },
    grunnlag: mocks.standard.grunnlag,
    vurdering: {
      vurdering: { epsInntektOver2G: true },
      begrunnelse: 'Inntekten i A-ordningen for de siste tolv månedene er over 2G.',
      validering: null,
      vurdertTidspunkt: '2026-11-03T09:00:00',
      ...MOCK_SAKSBEHANDLER,
    },
  },
} satisfies AktivitetMocks<KontrollerInntektsopplysningerForEpsAktivitet>
