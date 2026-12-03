import type { AktivitetMocks } from '~/mocks/aktivitet-mock'
import { EpsType, type KontrollerInntektsopplysningerForEpsAktivitet } from './types'

export default {
  standard: {
    behandlingId: 1000002,
    aktivitetId: 7020942,
    grunnlag: {
      oppgittInntekt: '450000',
      grunnbelop: '124028',
      sokerKontaktinfo: {
        reservertMotDigitalVarsling: false,
        aktivDigitalt: true,
      },
      epsInformasjon: {
        fnr: '98765432100',
        fornavn: 'Kari',
        etternavn: 'Hansen',
        forkortetNavn: 'Hansen Kari',
      },
      estimertInntektOver2gOgOppgittInntektUnder2g: true,
      oppgittInntektUnder2g: true,
      estimertInntektOver2g: true,
      onsketVirkningsdato: '2025-04-01',
      epsType: EpsType.SAMBOER,
    },
  },
} satisfies AktivitetMocks<KontrollerInntektsopplysningerForEpsAktivitet>
