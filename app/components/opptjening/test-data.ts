import type { Beholdning, OpptjeningChangeStamp, Pensjonspoeng } from './types'

/** Testdata for opptjeningstabellene. */

export function stempel(createdDate: string, updatedDate: string | null = null): OpptjeningChangeStamp {
  return { createdBy: null, createdDate, updatedBy: null, updatedDate }
}

export function lagPensjonspoeng(overrides: Partial<Pensjonspoeng>): Pensjonspoeng {
  return {
    pensjonspoengId: null,
    fnr: null,
    fnrOmsorgFor: null,
    kilde: null,
    pensjonspoengType: 'PPI',
    inntekt: null,
    omsorg: null,
    ar: 2000,
    anvendtPi: null,
    poeng: null,
    maxUforegrad: null,
    changeStamp: null,
    ...overrides,
  }
}

export function lagBeholdning(overrides: Partial<Beholdning>): Beholdning {
  return {
    beholdningId: null,
    fnr: null,
    status: null,
    beholdningType: 'PEN_B',
    belop: null,
    vedtakId: null,
    fomDato: null,
    tomDato: null,
    beholdningGrunnlag: null,
    beholdningGrunnlagAvkortet: null,
    beholdningInnskudd: null,
    beholdningInnskuddUtenOmsorg: null,
    oppdateringArsak: null,
    lonnsvekstregulering: null,
    inntektOpptjeningBelop: null,
    omsorgOpptjeningBelop: null,
    dagpengerOpptjeningBelop: null,
    forstegangstjenesteOpptjeningBelop: null,
    uforeOpptjeningBelop: null,
    changeStamp: null,
    ...overrides,
  }
}

/** Vanlig forløp: ny opptjening 1. januar og regulering 1. mai. */
export const typiskBeholdningshistorikk = [
  lagBeholdning({
    beholdningId: 1,
    fomDato: '2020-01-01',
    tomDato: '2020-04-30',
    belop: 1000,
    oppdateringArsak: 'NY_OPPTJENING',
  }),
  lagBeholdning({
    beholdningId: 2,
    fomDato: '2020-05-01',
    tomDato: '2020-12-31',
    belop: 1050,
    oppdateringArsak: 'REGULERING',
  }),
  lagBeholdning({
    beholdningId: 3,
    fomDato: '2021-01-01',
    tomDato: '2021-04-30',
    belop: 1250,
    oppdateringArsak: 'NY_OPPTJENING',
  }),
  lagBeholdning({ beholdningId: 4, fomDato: '2021-05-01', tomDato: null, belop: 1300, oppdateringArsak: 'REGULERING' }),
]
