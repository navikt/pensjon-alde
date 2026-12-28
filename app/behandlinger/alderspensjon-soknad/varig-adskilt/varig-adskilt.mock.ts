import { type AktivitetMocks, MOCK_SAKSBEHANDLER, type MockAktivitet } from '~/mocks/aktivitet-mock'
import type { VarigAdskiltAktivitet } from './types'

export const aktivitet = { navn: 'Varig adskilt', type: 'FleksibelApSakVarigAdskiltAktivitet' } satisfies MockAktivitet

// Mockdata for aktiviteten. Behandlingen lages av mock-serveren (se app/mocks/aktivitet-mock.ts).
const mocks = {
  standard: {
    behandling: {
      person: { fornavn: 'GLAD', etternavn: 'DAME', fnr: '12345678901', fodselsdato: '1963-07-22' },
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

export default {
  ...mocks,
  ferdigVurdert: {
    beskrivelse: 'GLAD DAME, lever varig adskilt fra ektefellen: vurdert som enslig fra ønsket virkningsdato.',
    behandling: { ...mocks.standard.behandling, aktivitetStatus: 'FULLFORT' },
    grunnlag: mocks.standard.grunnlag,
    vurdering: {
      vurdering: { fom: '2025-07-01', vurdertSivilstand: 'LEVER_ADSKILT' },
      begrunnelse: 'Søker og ektefelle har hatt ulik bostedsadresse siden 2021 og har ikke felles økonomi.',
      validering: null,
      vurdertTidspunkt: '2026-11-03T09:20:00',
      ...MOCK_SAKSBEHANDLER,
    },
  },
} satisfies AktivitetMocks<VarigAdskiltAktivitet>
