import type { AktivitetMocks } from '~/mocks/aktivitet-mock'
import type { VarigAdskiltAktivitet } from './types'

// Mockdata for aktiviteten. Behandlingen lages av mock-serveren (se app/mocks/aktivitet-mock.ts).
export default {
  standard: {
    behandlingId: 1000003,
    aktivitetId: 9030001,
    behandling: {
      person: { fornavn: 'GLAD', etternavn: 'DAME', fnr: '12345678901', fodselsdato: '1963-07-22' },
      aktivitetNavn: 'Varig adskilt',
      aktivitetType: 'FleksibelApSakVarigAdskiltAktivitet',
    },
    grunnlag: {
      soker: {
        fnr: '12345678901',
        navn: {
          fornavn: 'GLAD',
          mellomnavn: null,
          etternavn: 'DAME',
          forkortetNavn: 'DAME GLAD',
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
          fornavn: 'TRIVELIG',
          mellomnavn: null,
          etternavn: 'EKTEMANN',
          forkortetNavn: 'EKTEMANN TRIVELIG',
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
