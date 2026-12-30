import { describe, expect, it } from 'vitest'
import { tilBarnRader } from './BarnTabell'
import { lagLandnavn } from './landnavn'

describe('tilBarnRader', () => {
  it('viser fødeland med landnavn og beholder tomme verdier', () => {
    const landnavn = lagLandnavn({ SYR: 'SYRIA' })
    expect(
      tilBarnRader(
        [
          { foedselsdato: '1988-09-12', doedsdato: null, foedeland: 'SYR' },
          { foedselsdato: null, doedsdato: '1987-01-20', foedeland: null },
        ],
        landnavn,
      ),
    ).toEqual([
      { id: '0', foedselsdato: '1988-09-12', doedsdato: null, foedeland: 'Syria' },
      { id: '1', foedselsdato: null, doedsdato: '1987-01-20', foedeland: null },
    ])
  })
})
