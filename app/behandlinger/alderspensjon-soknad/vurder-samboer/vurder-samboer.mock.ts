import type { AktivitetMocks } from '~/mocks/aktivitet-mock'
import type { VurderSamboerAktivitet } from './samboer-types'

// Mockdata for aktiviteten. Behandlingen ligger i app/mocks/data/behandling-1000001.json (se app/mocks/aktivitet-mock.ts).
export default {
  standard: {
    behandlingId: 1000001,
    aktivitetId: 6020943,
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
          fornavn: 'Kari',
          mellomnavn: null,
          etternavn: 'Hansen',
          forkortetNavn: 'Hansen Kari',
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
