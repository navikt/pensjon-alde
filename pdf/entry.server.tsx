import { BodyShort, Box, Detail, Heading, HStack, Label, VStack } from '@navikt/ds-react'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createMemoryRouter, RouterProvider } from 'react-router'
import type { ToppbarInfo } from '~/api/behandling-api/types'
import { BeskyttelseTags } from '~/components/Beskyttelse'
import type { AktivitetDTO, BehandlingDTO } from '~/types/behandling'
import { getServerComponent } from '~/utils/component-discovery'
import { formatDateToNorwegian } from '~/utils/date'

export interface PdfAktivitet {
  handlerName: string
  aktivitet: AktivitetDTO
  grunnlag: unknown
  vurdering: unknown
  begrunnelse?: string
  vurdertAvBrukerNavn: string
  vurdertAvBrukerId: string
  vurdertTidspunkt: string
}

export interface PdfInput {
  behandling: BehandlingDTO
  aktiviteter: PdfAktivitet[]
  toppbarInfo: ToppbarInfo
}

function HeaderField({ label, value }: { label: string; value: string | null }) {
  return (
    <VStack>
      <Detail textColor="subtle">{label}</Detail>
      <BodyShort weight="semibold">{value ?? '—'}</BodyShort>
    </VStack>
  )
}

function PdfHeader({ toppbarInfo: t }: { toppbarInfo: ToppbarInfo }) {
  const fullName = [t.fornavn, t.mellomnavn, t.etternavn].filter(Boolean).join(' ')
  return (
    <Box borderColor="neutral-subtleA" borderWidth="0 0 2 0" paddingBlock="space-16">
      <VStack gap="space-12">
        <HStack justify="space-between">
          <Heading level="1" size="medium">
            {fullName || '—'}
          </Heading>
          <Heading size="medium">Internt notat</Heading>
        </HStack>
        <HStack gap="space-40">
          <HeaderField label="Fødselsnummer" value={t.fnr} />
          <HeaderField label="Fødselsdato" value={t.fodselsdato ? formatDateToNorwegian(t.fodselsdato) : null} />
          <HeaderField label="Sak" value={t.sakId != null ? String(t.sakId) : null} />
          <HeaderField label="Saken gjelder" value={t.sakType} />
        </HStack>
        <BeskyttelseTags toppbarInfo={t} />
      </VStack>
    </Box>
  )
}

function LockedAttesteringView({ behandling, aktiviteter, toppbarInfo }: PdfInput) {
  return (
    <VStack gap="space-40">
      <PdfHeader toppbarInfo={toppbarInfo} />
      <VStack gap="space-56">
        {aktiviteter.map((a, index) => {
          const Component = getServerComponent(a.handlerName)
          if (!Component) {
            throw new MissingComponentError([a.handlerName])
          }
          return (
            <React.Fragment key={a.aktivitet.aktivitetId}>
              {index > 0 && <hr className="pdf-divider" />}
              <VStack>
                <div className="component-area">
                  <div className="component">
                    <Component
                      readOnly={true}
                      grunnlag={a.grunnlag}
                      vurdering={a.vurdering}
                      aktivitet={a.aktivitet}
                      behandling={behandling}
                      begrunnelse={a.begrunnelse}
                      visNotat={true}
                    />
                  </div>
                </div>

                <Box background="neutral-softA" borderWidth="1 1 1 1" marginBlock="space-16" padding="space-16">
                  <VStack gap="space-8">
                    <div>
                      <Label>Saksbehandler</Label>
                      <div>
                        {a.vurdertAvBrukerNavn} ({a.vurdertAvBrukerId})
                      </div>
                      <BodyShort textColor="subtle" size="small">
                        {formatDateToNorwegian(a.vurdertTidspunkt, { showTime: true })}
                      </BodyShort>
                    </div>
                  </VStack>
                </Box>
              </VStack>
            </React.Fragment>
          )
        })}
      </VStack>
    </VStack>
  )
}

export class MissingComponentError extends Error {
  readonly handlerNames: string[]
  constructor(handlerNames: string[]) {
    super(`Ingen komponent funnet for handlerName: ${handlerNames.join(', ')}`)
    this.name = 'MissingComponentError'
    this.handlerNames = handlerNames
  }
}

export function renderAttestering(input: PdfInput, css: string): string {
  const missing = input.aktiviteter.filter(a => !getServerComponent(a.handlerName)).map(a => a.handlerName)
  if (missing.length > 0) {
    throw new MissingComponentError([...new Set(missing)])
  }

  const behandlingHeaderData = {
    toppbarinfo: input.toppbarInfo,
    psakOppgaveoversiktUrl: '',
    psakPensjonsoversiktUrl: '',
  }
  const router = createMemoryRouter(
    [
      {
        id: 'BehandlingHeaderLayout',
        path: '*',
        element: <LockedAttesteringView {...input} />,
      },
    ],
    { hydrationData: { loaderData: { BehandlingHeaderLayout: behandlingHeaderData } } },
  )
  const body = renderToStaticMarkup(<RouterProvider router={router} />)
  return `<!doctype html>
<html lang="nb">
<head>
<meta charset="utf-8" />
<style>${css}</style>
<style>html{font-size:13px}body{margin:0;background:#fff}.pdf-root{margin:0 auto;padding:24px}.pdf-divider{border:none;border-top:1px solid var(--ax-border-neutral,#c9c2bc);margin:0}.attestering textarea{field-sizing:content;overflow:hidden;resize:none}</style>
</head>
<body class="attestering">
<div class="pdf-root">${body}</div>
</body>
</html>`
}
