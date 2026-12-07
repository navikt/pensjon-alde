import type { AktivitetMocks } from '~/mocks/aktivitet-mock'
import * as amir from './mock/amir-haddad'
import { foreløpigVurdering } from './mock/felles'
import type { RegistrerTrygdetidAktivitet } from './types'

const { adressehistorikk: _adressehistorikk, ...utenAdressehistorikk } = amir.grunnlag

// Mockdata for aktiviteten. Personene ligger i ./mock, behandlingene i app/mocks/data/behandling-<behandlingId>.json.
export default {
  standard: {
    behandlingId: 1000004,
    aktivitetId: 9040001,
    beskrivelse: 'Innvandret fra Syria 1990, tilbake til Syria 2008–2013. Datoavvik ved begge innreiser.',
    grunnlag: amir.grunnlag,
    vurdering: foreløpigVurdering(amir.grunnlag),
  },
  utenAdressehistorikk: {
    behandlingId: 1000005,
    aktivitetId: 9050001,
    beskrivelse: 'Som standard, men uten adressehistorikk (PEN utelater feltet når det er null).',
    grunnlag: utenAdressehistorikk,
    vurdering: foreløpigVurdering(amir.grunnlag),
  },
} satisfies AktivitetMocks<RegistrerTrygdetidAktivitet>
