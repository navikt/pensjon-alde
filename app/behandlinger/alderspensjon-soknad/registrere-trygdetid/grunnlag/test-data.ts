import type { OpptjeningChangeStamp, Pensjonspoeng } from '../types'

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
