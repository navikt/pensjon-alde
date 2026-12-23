import { renderToStaticMarkup } from 'react-dom/server'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import { scenarioIder } from '~/mocks/scenario'
import type { AktivitetDTO, BehandlingDTO } from '~/types/behandling'
import type { MedlKodeverk } from './grunnlag/medl-kodeverk'
import { Component as RegistrereTrygdetid } from './index'
import mocks from './registrere-trygdetid.mock'

const landkoder = {
  TUR: 'TYRKIA',
  NOR: 'NORGE',
  SYR: 'SYRIA',
  POL: 'POLEN',
  USA: 'USA',
  SWE: 'SVERIGE',
  DEU: 'TYSKLAND',
}

const medlKodeverk: MedlKodeverk = {
  GrunnlagMedl: { FO_883_2004_ART11_3A: 'Forordning 883/2004 art. 11.3 a' },
  KildesystemMedl: { srvmelosys: 'Melosys' },
}

function render(
  scenario: keyof typeof mocks,
  valg: {
    readOnly?: boolean
    visNotat?: boolean
    landkoder?: typeof landkoder | null
    medlKodeverk?: MedlKodeverk
    modiaUrl?: string
  } = {},
) {
  const { grunnlag, vurdering } = mocks[scenario]
  const router = createMemoryRouter([
    {
      path: '*',
      element: (
        <RegistrereTrygdetid
          readOnly={valg.readOnly ?? false}
          visNotat={valg.visNotat ?? false}
          grunnlag={grunnlag}
          vurdering={vurdering ?? null}
          landkoder={valg.landkoder === undefined ? landkoder : valg.landkoder}
          medlKodeverk={valg.medlKodeverk ?? medlKodeverk}
          modiaUrl={valg.modiaUrl}
          aktivitet={
            {
              aktivitetId: scenarioIder(`alderspensjon-soknad/registrere-trygdetid/${scenario}`).aktivitetId,
              friendlyName: 'Registrer trygdetid',
            } as AktivitetDTO
          }
          behandling={{} as BehandlingDTO}
        />
      ),
    },
  ])
  return renderToStaticMarkup(<RouterProvider router={router} />)
}

describe('registrere-trygdetid med mockscenarioene', () => {
  it.each(Object.keys(mocks) as (keyof typeof mocks)[])('%s rendres uten feil', scenario => {
    const html = render(scenario, { readOnly: scenario === 'ferdigVurdert' })
    expect(html).toContain('Trygdetid i Norge')
    expect(html).not.toContain('kapittel 19')
    expect(html).toContain('Inn- og utvandring')
    expect(html).toContain('Adressehistorikk')
    expect(html).toContain('Pensjonspoeng')
    expect(html).toContain('Medlemskap i folketrygden (MEDL)')
    expect(html).toContain('Barn')
  })

  it('viser barn med fødeland og markerer år der EPS har fått omsorgspoeng', () => {
    const html = render('standard')
    expect(html).toContain('12.09.1988')
    expect(html).toContain('Syria')
    expect(html).toContain('EPS omsorgspoeng')
    expect(html).toContain('>Ja<')
  })

  it('viser perioder fra MEDL med termer fra kodeverkene', () => {
    const html = render('eosArbeidstaker')
    expect(html).toContain('Forordning 883/2004 art. 11.3 a')
    expect(html).not.toContain('FO_883_2004_ART11_3A')
    expect(html).toContain('Melosys')
  })

  it('viser kodene fra MEDL når kodeverkene ikke kunne hentes', () => {
    const html = render('eosArbeidstaker', { medlKodeverk: { GrunnlagMedl: null, KildesystemMedl: null } })
    expect(html).toContain('FO_883_2004_ART11_3A')
    expect(html).toContain('srvmelosys')
  })

  it('viser tom MEDL-tabell når det ikke finnes perioder', () => {
    expect(render('bosattHeleLivet')).toContain('Ingen perioder registrert i MEDL.')
  })

  it('viser landnavn fra kodeverket med riktige store og små bokstaver', () => {
    const html = render('eosArbeidstaker')
    expect(html).toContain('Polen')
    expect(html).toContain('Tyskland')
    expect(html).not.toContain('POLEN')
  })

  it('viser landkodene og en advarsel når kodeverket ikke kunne hentes', () => {
    const html = render('eosArbeidstaker', { landkoder: null })
    expect(html).toContain('Kunne ikke hente landnavn fra Felles kodeverk')
    expect(html).toContain('POL')
  })

  it('viser påbegynt vurdering som én tabell uten fjernede perioder', () => {
    const html = render('påbegyntVurdering')
    expect(html).toContain('value="20.01.2013"')
    expect(html).not.toContain('Angre')
    expect(html).not.toContain('Poeng i inn-år')
    expect(html.match(/data-lagringsstatus="LAGRET"/g)).toHaveLength(3)
  })

  it('viser én rad per periode fra PEN', () => {
    const html = render('mangeFlyttinger')
    const perioder = mocks.mangeFlyttinger.vurdering.vurdering.perioder ?? []
    expect(perioder.length).toBeGreaterThan(1)
    expect(html.match(/data-lagringsstatus=/g)).toHaveLength(perioder.length)
  })

  it('skjuler knappene når aktiviteten er fullført', () => {
    const html = render('ferdigVurdert', { readOnly: true })
    expect(html).not.toContain('Fortsett behandling')
    expect(html).not.toContain('Legg til periode')
    expect(html).not.toContain('data-lagringsstatus')
  })

  it('viser lagringsstatus og avvik eller OK i samme kolonne, og åpner grunnlaget for perioden', () => {
    const html = render('standard')
    expect(html).toContain('>Status<')
    expect(html.match(/aria-haspopup="dialog"/g)).toHaveLength(2)
    expect(html).toMatch(/>1 avvik</)
    expect(html).toContain('data-begrunnelse-status="warning"')
    expect(render('bosattHeleLivet')).toMatch(/>OK</)
  })

  it('viser knappen for grunnlaget også når aktiviteten er fullført', () => {
    const html = render('ferdigVurdert', { readOnly: true })
    expect(html).toContain('aria-haspopup="dialog"')
    expect(html).not.toContain('>Fjern<')
  })

  it('viser begrunnelse til vedtaksbrev rett under Trygdetid i Norge', () => {
    const html = render('standard')
    const tabell = html.indexOf('Trygdetid i Norge')
    const tekstIBrev = html.indexOf('Begrunnelse til vedtaksbrev')
    expect(tabell).toBeGreaterThan(-1)
    expect(tekstIBrev).toBeGreaterThan(tabell)
    expect(tekstIBrev).toBeLessThan(html.indexOf('Opphold utenfor Norge i søknaden'))
  })

  it('viser intern begrunnelse under vurderingen bare når notat-togglen er på', () => {
    expect(render('standard')).not.toContain('Begrunnelse</label>')
    const html = render('standard', { visNotat: true })
    const begrunnelse = html.indexOf('Begrunnelse</label>')
    expect(begrunnelse).toBeGreaterThan(html.indexOf('Begrunnelse til vedtaksbrev'))
    expect(begrunnelse).toBeLessThan(html.indexOf('Fortsett behandling'))
  })

  it('viser vurderingen og knappene i venstre panel og grunnlaget i høyre', () => {
    const html = render('standard')
    const venstre = html.indexOf('aria-label="Vurdering"')
    const hoyre = html.indexOf('aria-label="Grunnlag"')
    expect(venstre).toBeGreaterThan(-1)
    expect(hoyre).toBeGreaterThan(venstre)
    for (const tekst of [
      'Trygdetid i Norge',
      'Begrunnelse til vedtaksbrev',
      'Fortsett behandling',
      'Avbryt del-auto behandling',
    ]) {
      expect(html.indexOf(tekst), tekst).toBeGreaterThan(venstre)
      expect(html.indexOf(tekst), tekst).toBeLessThan(hoyre)
    }
    expect(html.indexOf('Opphold utenfor Norge i søknaden')).toBeGreaterThan(hoyre)
    expect(html.indexOf('Pensjonspoeng')).toBeGreaterThan(hoyre)
  })

  it('viser datoene øverst i venstre panel og aktivitetsnavnet bare for skjermlesere', () => {
    const html = render('standard')
    const venstre = html.indexOf('aria-label="Vurdering"')
    for (const tekst of ['Dato fylte 16 år', 'Sluttdato']) {
      expect(html.indexOf(tekst), tekst).toBeGreaterThan(venstre)
      expect(html.indexOf(tekst), tekst).toBeLessThan(html.indexOf('Trygdetid i Norge'))
    }
    expect(html).toMatch(/<h1[^>]*class="[^"]*visually-hidden[^"]*"/)
  })

  it('viser lagret begrunnelse til vedtaksbrev og intern begrunnelse skrivebeskyttet når aktiviteten er fullført', () => {
    const html = render('ferdigVurdert', { readOnly: true, visNotat: true })
    expect(html).toContain('Du har bodd i Norge sammenhengende siden du fylte 16 år')
    expect(html).toContain('Bodd i Norge hele livet. Ingen avvik mellom kildene.')
    expect(html).toMatch(/<textarea[^>]*readonly/i)
  })

  it('viser lenke til Modia i venstre panel når URL-en finnes', () => {
    const html = render('standard', { modiaUrl: 'https://modia.example/person/12345678901' })
    const lenke = html.indexOf('href="https://modia.example/person/12345678901"')
    expect(lenke).toBeGreaterThan(html.indexOf('aria-label="Vurdering"'))
    expect(lenke).toBeLessThan(html.indexOf('aria-label="Grunnlag"'))
    expect(html).toMatch(/href="https:\/\/modia\.example\/person\/12345678901"[^>]*target="_blank"/)
  })

  it('viser ikke lenke til Modia uten URL, slik som i PDF-en', () => {
    expect(render('standard')).not.toContain('Modia')
  })

  it('viser grunnlaget i faner i høyre panel', () => {
    const html = render('standard')
    const faner = [...html.matchAll(/role="tab"[^>]*>(?:<[^>]+>)*([^<]+)</g)].map(m => m[1])
    expect(faner).toEqual(['Pensjonspoeng', 'Inn- og utvandring', 'MEDL', 'Adressehistorikk', 'Barn'])
    expect(html.indexOf('role="tablist"')).toBeGreaterThan(html.indexOf('aria-label="Grunnlag"'))
  })

  it('har innholdet i alle fanene i HTML-en, slik at alt kommer med i PDF-en', () => {
    const html = render('standard')
    const paneler = html.split('role="tabpanel"').slice(1)
    expect(paneler).toHaveLength(5)
    expect(paneler[0]).toContain('Pensjonspoeng')
    expect(paneler[1]).toContain('Inn- og utvandring')
    expect(paneler[1]).toContain('Opphold utenfor Norge i søknaden')
    expect(paneler[2]).toContain('Medlemskap i folketrygden (MEDL)')
    expect(paneler[3]).toContain('Adressehistorikk')
    expect(paneler[4]).toContain('12.09.1988')
  })
})

describe('valideringsfeil fra PEN', () => {
  it('viser feilene på radene de gjelder, og en feiloppsummering over knappene som lenker til feltene', () => {
    const html = render('avvistAvPen')
    expect(html).toContain('data-backendfeil')
    expect(html).toContain('Vurderingen ble avvist')
    // Feiloppsummeringen står under tabellen, over knappene
    expect(html.indexOf('data-backendfeil')).toBeGreaterThan(html.indexOf('Trygdetid i Norge'))
    // Hver lenke peker på et felt i tabellen, eller på en periode som har datofelt (`perioder[2]` → `perioder[2].fomDato`)
    const mål = [
      ...html.matchAll(
        /class="aksel-error-summary__item[^"]*" href="#([^"]+)"|href="#([^"]+)"[^>]*class="aksel-error-summary__item/g,
      ),
    ].map(m => m[1] ?? m[2])
    expect(mål.length).toBeGreaterThan(0)
    for (const id of mål) expect(html.includes(`id="${id}"`) || html.includes(`id="${id}.`)).toBe(true)
    expect(html.match(/data-periodefeil/g)).toHaveLength(2)
    // Én gang i raden og én gang i feiloppsummeringen, for hver av de to periodene
    expect(html.match(/Perioden overlapper med annen periode/g)).toHaveLength(4)
    // Periodefeilene vises i en egen, åpen rad over hele tabellbredden under perioden
    const feilrader = html.match(/<tr class="aksel-data-table__details-panel-row">.*?<\/tr>/g) ?? []
    expect(feilrader).toHaveLength(2)
    for (const rad of feilrader) {
      expect(rad).toMatch(/<td[^>]*colSpan="\d+"|<td[^>]*colspan="\d+"/)
      expect(rad).toContain('Perioden overlapper med annen periode')
    }
    expect(html).toContain('Dato er påkrevd')
    expect(html.indexOf('data-backendfeil')).toBeLessThan(html.indexOf('Fortsett behandling'))
  })

  it('viser ingen feil fra PEN når vurderingen ikke er avvist', () => {
    const html = render('påbegyntVurdering')
    expect(html).not.toContain('data-backendfeil')
    expect(html).not.toContain('data-periodefeil')
    expect(html).not.toContain('details-panel-row')
    expect(html).not.toContain('Vis detaljer')
  })
})
