import { type AktivitetMocks, MOCK_SAKSBEHANDLER, type MockAktivitet } from '~/mocks/aktivitet-mock'
import type { LivsvarigAfpOffentligAktivitet } from '.'

export const aktivitet = {
  navn: 'Livsvarig AFP offentlig',
  type: 'FleksibelApSakAfpOffentligAktivitet',
} satisfies MockAktivitet

const mocks = {
  standard: {
    behandling: {
      person: { fornavn: 'GLAD', etternavn: 'DAME', fnr: '12345678901', fodselsdato: '1963-07-22' },
    },
    grunnlag: {
      afpOffentligStatus: [
        {
          status: 'soknad',
          tpInfo: {
            tpNummer: 3100,
            tpNavn: 'Statens pensjonskasse',
          },
          onsketVirkningsdato: '2025-08-01',
        },
      ],
      grunnbelop: [
        {
          fomDato: '2025-05-01',
          grunnbelop: 130000,
        },
        {
          fomDato: '2024-05-01',
          grunnbelop: 124028,
        },
      ],
    },
  },
} satisfies AktivitetMocks<LivsvarigAfpOffentligAktivitet>

export default {
  ...mocks,
  ferdigVurdert: {
    beskrivelse: 'GLAD DAME, livsvarig AFP fra Statens pensjonskasse er innvilget fra august 2025.',
    behandling: { ...mocks.standard.behandling, aktivitetStatus: 'FULLFORT' },
    grunnlag: mocks.standard.grunnlag,
    vurdering: {
      vurdering: {
        utfall: 'innvilget',
        tpNummer: 3100,
        belop: [{ fomDato: '2025-08-01', belop: 26400 }],
        virkFom: '2025-08-01',
        sistRegulert: 130000,
      },
      begrunnelse: null,
      validering: null,
      vurdertTidspunkt: '2026-11-03T09:30:00',
      ...MOCK_SAKSBEHANDLER,
    },
  },
} satisfies AktivitetMocks<LivsvarigAfpOffentligAktivitet>
