import { describe, expect, it } from 'vitest'
import { sorterRader } from '~/utils/sorter-rader'
import { medlemskapsunntak } from '../mock/felles'
import { lagLandnavn } from './landnavn'
import { tilMedlemskapRader } from './MedlemskapTabell'

const landnavn = lagLandnavn({ SWE: 'Sverige' })

describe('tilMedlemskapRader', () => {
  it('mapper MEDL-perioder til rader med landnavn og tekst for kodene', () => {
    expect(
      tilMedlemskapRader(
        [
          medlemskapsunntak(1, 'SWE', '2001-04-01', '2003-08-31', {
            status: 'AVST',
            statusaarsak: 'Feilregistrert',
            lovvalgstype: 'FORL',
            kildesystem: 'AVGSYS',
          }),
        ],
        landnavn,
      ),
    ).toEqual([
      {
        id: '1',
        fom: '2001-04-01',
        tom: '2003-08-31',
        medlem: 'Nei',
        lovvalgsland: 'Sverige',
        dekning: 'Unntatt',
        lovvalgstype: 'Foreløpig',
        status: 'Avvist',
        statusaarsak: 'Feilregistrert',
        grunnlag: 'FO_13_1_a',
        kildesystem: 'AVGSYS',
      },
    ])
  })

  it('viser ukjente koder som de er og manglende opplysninger som null', () => {
    const [rad] = tilMedlemskapRader(
      [
        medlemskapsunntak(2, 'XYZ', '1998-02-01', null, {
          medlem: null,
          status: 'NY_STATUS',
          lovvalgstype: null,
          dekning: null,
        }),
      ],
      landnavn,
    )

    expect(rad).toMatchObject({
      medlem: '–',
      lovvalgsland: 'XYZ',
      status: 'NY_STATUS',
      lovvalgstype: null,
      dekning: null,
    })
  })

  it('sorterer på fom med nyeste først', () => {
    const rader = tilMedlemskapRader(
      [
        medlemskapsunntak(1, 'SWE', '2001-01-01', null),
        medlemskapsunntak(2, 'SWE', '2010-06-01', null),
        medlemskapsunntak(3, 'SWE', '1990-01-01', null),
      ],
      landnavn,
    )

    expect(sorterRader(rader, [{ columnId: 'fom', direction: 'desc' }]).map(it => it.id)).toEqual(['2', '1', '3'])
  })
})
