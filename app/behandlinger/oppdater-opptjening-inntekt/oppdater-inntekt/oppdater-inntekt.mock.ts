import type { AktivitetMocks, MockAktivitet, MockBehandling } from '~/mocks/aktivitet-mock'
import type { AktivitetTyper } from '~/types/aktivitet-typer'
import type { OppdaterInntektGrunnlag, OppdaterInntektVurdering } from './Inntekt/inntekt.types'

export const aktivitet = {
  navn: 'Oppdater opptjeningsgrunnlag inntekt',
  type: 'OppdaterOpptjeningsgrunnlagInntekt_oppdater',
} satisfies MockAktivitet

type OppdaterInntektAktivitet = AktivitetTyper<OppdaterInntektGrunnlag, OppdaterInntektVurdering>

const behandling = {
  person: { fornavn: 'Ola', etternavn: 'Nordmann', fnr: '12345678901', fodselsdato: '1962-03-15' },
} satisfies MockBehandling

const grunnlag: OppdaterInntektGrunnlag = {
  inntektsoversikt: {
    fnr: behandling.person.fnr,
    inntekterPerAr: [
      {
        inntektAr: 2019,
        inntekterFilformat: [{ inntektsType: 'Innenlandsinntekt', belopLoenn: 455000 }],
        inntekterPgi: [{ inntektsType: 'FastlandPgi', belopLoennsinntekt: 455000 }],
        inntekterAnnet: [],
      },
      {
        inntektAr: 2020,
        inntekterFilformat: [{ inntektsType: 'Innenlandsinntekt', belopLoenn: 480000, belopNaering: 25000 }],
        inntekterPgi: [
          { inntektsType: 'FastlandPgi', belopLoennsinntekt: 480000, belopNaeringsinntekt: 25000 },
          { inntektsType: 'SvalbardPgi', belopLoennsinntekt: 60000 },
        ],
        inntekterAnnet: [{ inntektsType: 'Dagpenger', belop: 32000 }],
      },
      {
        inntektAr: 2021,
        inntekterFilformat: [{ inntektsType: 'Innenlandsinntekt', belopLoenn: 512000, belopJsf: 15000 }],
        inntekterPgi: [
          {
            inntektsType: 'FastlandPgi',
            belopLoennsinntekt: 512000,
            belopNaeringsinntektFraFiskeFangstEllerFamiliebarnehage: 15000,
          },
        ],
        inntekterAnnet: [],
      },
    ],
  },
  inntektstyper: {
    pensjonsgivendeInntekt: [
      { type: 'FastlandPgi', beskrivelse: 'Pensjonsgivende inntekt, Fastland' },
      { type: 'SvalbardPgi', beskrivelse: 'Pensjonsgivende inntekt, Svalbard' },
      { type: 'KildeskattPaaLoennPgi', beskrivelse: 'Pensjonsgivende inntekt, kildeskatt på lønn' },
    ],
    inntektFraFil: [
      { type: 'Innenlandsinntekt', beskrivelse: 'Innenlandsinntekt' },
      { type: 'Utenlandsinntekt', beskrivelse: 'Utenlandsinntekt' },
    ],
    annenInntekt: [
      { type: 'Dagpenger', beskrivelse: 'Dagpenger' },
      { type: 'Forstegangstjeneste', beskrivelse: 'Førstegangstjeneste' },
    ],
  },
}

export default {
  standard: {
    beskrivelse: 'Inntekter for 2019, 2020 og 2021 uten lagret vurdering.',
    behandling,
    grunnlag,
  },
  ferdigVurdert: {
    beskrivelse: 'Endrede og slettede inntekter for 2020 og ny inntekt for 2022.',
    behandling: { ...behandling, aktivitetStatus: 'FULLFORT' },
    grunnlag,
    vurdering: {
      vurdertTidspunkt: '2025-04-02T08:30:00.000000',
      vurdertAvBrukerId: 'A123456',
      vurdertAvBrukerNavn: 'Siri Saksbehandler',
      begrunnelse: 'Lønn for 2020 var feilrapportert av arbeidsgiver.',
      vurdering: {
        inntekterPerAr: [
          {
            inntektAr: 2020,
            inntekterFilformat: [{ inntektsType: 'Innenlandsinntekt', belopLoenn: 495000, belopNaering: 25000 }],
            inntekterPgi: [{ inntektsType: 'FastlandPgi', belopLoennsinntekt: 495000, belopNaeringsinntekt: 25000 }],
          },
          {
            inntektAr: 2022,
            inntekterFilformat: [],
            inntekterPgi: [{ inntektsType: 'FastlandPgi', belopLoennsinntekt: 530000 }],
          },
        ],
      },
    },
  },
} satisfies AktivitetMocks<OppdaterInntektAktivitet>
