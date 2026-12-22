import { type AktivitetMocks, MOCK_SAKSBEHANDLER, type MockAktivitet } from '~/mocks/aktivitet-mock'
import type { VurderSamboerAktivitet } from './samboer-types'

export const aktivitet = {
  navn: 'Vurder samboer',
  type: 'FleksibelApSakA200VurderSamboerAktivitet',
} satisfies MockAktivitet

const mocks = {
  standard: {
    behandling: {
      person: { fornavn: 'SNILL', etternavn: 'MANN', fnr: '12345678901', fodselsdato: '1962-03-15' },
    },
    grunnlag: {
      sokersBostedsadresser: [
        {
          adressenavn: 'Storgata',
          husnummer: '1',
          husbokstav: null,
          postnummer: '0182',
          poststed: 'Oslo',
          tilleggsnavn: null,
          kommunenummer: '0301',
          bruksenhetsnummer: null,
          bydelsnummer: null,
          koordinater: null,
          matrikkelId: null,
          adresseString: 'Storgata 1, 0182 Oslo',
          adresselinjer: ['Storgata 1', '0182 Oslo'],
          adresseTilleggsdata: {
            angittFlyttedato: '2020-06-01',
            gyldigFraOgMed: '2020-06-01',
            gyldigTilOgMed: null,
            coAdressenavn: null,
            oppholdAnnetSted: null,
            type: null,
          },
          id: null,
          type: 'VegadresseModel',
        },
      ],
      samboer: {
        fnr: '98765432100',
        navn: {
          fornavn: 'GLAD',
          mellomnavn: null,
          etternavn: 'DAME',
          forkortetNavn: 'DAME GLAD',
        },
        gjeldendeSak: {
          saktype: 'Alderspensjon',
          samboerFra: '2021-06-01',
        },
        bostedsadresser: [
          {
            adressenavn: 'Storgata',
            husnummer: '1',
            husbokstav: null,
            postnummer: '0182',
            poststed: 'Oslo',
            tilleggsnavn: null,
            kommunenummer: '0301',
            bruksenhetsnummer: null,
            bydelsnummer: null,
            koordinater: null,
            matrikkelId: null,
            adresseString: 'Storgata 1, 0182 Oslo',
            adresselinjer: ['Storgata 1', '0182 Oslo'],
            adresseTilleggsdata: {
              angittFlyttedato: '2020-06-01',
              gyldigFraOgMed: '2020-06-01',
              gyldigTilOgMed: null,
              coAdressenavn: null,
              oppholdAnnetSted: null,
              type: null,
            },
            id: null,
            type: 'VegadresseModel',
          },
        ],
        fodselsdatoEldsteBarn: '2018-05-12',
        harEllerHarHattFellesBarn: true,
        tidligereEktefelle: false,
      },
      soknad: {
        datoForSamboerskap: '2019-01-15',
        harEllerHarHattFellesBarn: true,
        tidligereEktefelle: false,
      },
      kravOnsketVirkningsdato: '2025-04-01',
      sokerSivilstand: 'UGIFT',
    },
  },
} satisfies AktivitetMocks<VurderSamboerAktivitet>

export default {
  ...mocks,
  ferdigVurdert: {
    beskrivelse: 'SNILL MANN, samboer med GLAD DAME siden 2019 med felles barn: vurdert som § 1-5 samboer.',
    behandling: { ...mocks.standard.behandling, aktivitetStatus: 'FULLFORT' },
    grunnlag: mocks.standard.grunnlag,
    vurdering: {
      vurdering: { samboerFnr: '98765432100', samboerFra: '2019-01-15', samboerType: 'SAMBOER_1_5' },
      begrunnelse: 'Søker og samboer har felles barn og samme bostedsadresse siden 2019.',
      validering: null,
      vurdertTidspunkt: '2026-11-03T09:10:00',
      ...MOCK_SAKSBEHANDLER,
    },
  },
} satisfies AktivitetMocks<VurderSamboerAktivitet>
