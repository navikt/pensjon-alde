import type { AktivitetMocks } from '~/mocks/aktivitet-mock'
import type { VarigAdskiltAktivitet } from './types'

// Mockdata for aktiviteten. Behandlingen ligger i app/mocks/data/behandling-1000003.json (se app/mocks/aktivitet-mock.ts).
export default {
  standard: {
    behandlingId: 1000003,
    aktivitetId: 9030001,
    grunnlag: {
      soker: {
        fnr: '12345678901',
        navn: {
          fornavn: 'Kari',
          mellomnavn: null,
          etternavn: 'Hansen',
          forkortetNavn: 'Hansen Kari',
        },
      },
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
      sokerSivilstand: {
        sokerSivilstand: 'GIFT',
        gyldigFraOgMed: '1990-06-15',
        bekreftelsesdato: null,
      },
      ektefellePartner: {
        fnr: '98765432100',
        navn: {
          fornavn: 'Ola',
          mellomnavn: null,
          etternavn: 'Hansen',
          forkortetNavn: 'Hansen Ola',
        },
        bostedsadresser: [
          {
            adressenavn: 'Lillegata',
            husnummer: '5',
            husbokstav: null,
            postnummer: '0182',
            poststed: 'Oslo',
            tilleggsnavn: null,
            kommunenummer: '0301',
            bruksenhetsnummer: null,
            bydelsnummer: null,
            koordinater: null,
            matrikkelId: null,
            adresseString: 'Lillegata 5, 0182 Oslo',
            adresselinjer: ['Lillegata 5', '0182 Oslo'],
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
        sivilstand: {
          sokerSivilstand: 'GIFT',
          gyldigFraOgMed: '1990-06-15',
          bekreftelsesdato: null,
        },
        sivilstandISak: {
          utfall: 'INGEN_LOPENDE_YTELSE',
        },
      },
      kravOnsketVirkningsdato: '2025-07-01',
    },
  },
} satisfies AktivitetMocks<VarigAdskiltAktivitet>
