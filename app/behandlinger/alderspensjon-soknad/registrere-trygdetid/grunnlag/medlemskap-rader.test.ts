import { describe, expect, it } from 'vitest'
import { sorterRader } from '~/utils/sorter-rader'
import { medlemskapsunntak } from '../mock/felles'
import { lagLandnavn } from './landnavn'
import { tilMedlemskapRader } from './MedlemskapTabell'
import type { MedlKodeverk } from './medl-kodeverk'

const landnavn = lagLandnavn({ SWE: 'Sverige' })
const medlKodeverk: MedlKodeverk = {
  GrunnlagMedl: { FO_13_1_a: 'Forordning 883/2004 art. 13.1 a' },
  DekningMedl: { Unntatt: 'Unntatt fra medlemskap' },
  KildesystemMedl: { AVGSYS: 'Avgiftssystemet' },
  LovvalgMedl: { FORL: 'Foreløpig' },
  PeriodestatusMedl: { AVST: 'Avvist' },
  StatusaarsakMedl: { Feilregistrert: 'Feilregistrert periode' },
}

describe('tilMedlemskapRader', () => {
  it('mapper MEDL-perioder til rader med landnavn og termer fra kodeverkene', () => {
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
        medlKodeverk,
      ),
    ).toEqual([
      {
        id: '1',
        fom: '2001-04-01',
        tom: '2003-08-31',
        medlem: 'Nei',
        lovvalgsland: 'Sverige',
        dekning: 'Unntatt fra medlemskap',
        lovvalgstype: 'Foreløpig',
        status: 'Avvist',
        statusaarsak: 'Feilregistrert periode',
        grunnlag: 'Forordning 883/2004 art. 13.1 a',
        kildesystem: 'Avgiftssystemet',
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
          grunnlag: 'NY_GRUNNLAG',
        }),
      ],
      landnavn,
      medlKodeverk,
    )

    expect(rad).toMatchObject({
      medlem: '–',
      lovvalgsland: 'XYZ',
      status: 'NY_STATUS',
      grunnlag: 'NY_GRUNNLAG',
      lovvalgstype: null,
      dekning: null,
    })
  })

  it('viser kodene som de er når kodeverkene ikke kunne hentes', () => {
    const [rad] = tilMedlemskapRader(
      [medlemskapsunntak(1, 'SWE', '2001-04-01', null, { status: 'AVST', kildesystem: 'AVGSYS' })],
      landnavn,
      { GrunnlagMedl: null, PeriodestatusMedl: null },
    )

    expect(rad).toMatchObject({
      status: 'AVST',
      grunnlag: 'FO_13_1_a',
      kildesystem: 'AVGSYS',
      dekning: 'Unntatt',
      lovvalgstype: 'ENDL',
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
      medlKodeverk,
    )

    expect(sorterRader(rader, [{ columnId: 'fom', direction: 'desc' }]).map(it => it.id)).toEqual(['2', '1', '3'])
  })
})
