import { Alert, Button, Heading, VStack } from '@navikt/ds-react'
import { useState } from 'react'
import { data, Form, redirect, useOutletContext } from 'react-router'
import { createAktivitetApi } from '~/api/aktivitet-api'
import PensjonsbeholdningTabell from '~/components/opptjening/PensjonsbeholdningTabell'
import PensjonspoengTabell from '~/components/opptjening/PensjonspoengTabell'
import AktivitetVurderingLayout from '~/components/shared/AktivitetVurderingLayout'
import { PopoutSeksjon } from '~/components/shared/popout/PopoutSeksjon'
import { useIsSubmitting } from '~/hooks/use-is-submitting'
import type { AktivitetComponentProps } from '~/types/aktivitet-component'
import type { AktivitetOutletContext } from '~/types/aktivitetOutletContext'
import type { Route } from './+types'
import type { SendEosSkjemaTilSokerGrunnlag, SendEosSkjemaTilSokerVurdering } from './types'

export function meta() {
  return [{ title: 'Send EØS-skjema til søker' }, { name: 'description', content: 'Send EØS-skjema til søker' }]
}

export async function loader({ params, request }: Route.LoaderArgs) {
  const { behandlingId, aktivitetId } = params

  const api = createAktivitetApi({
    request,
    behandlingId,
    aktivitetId,
  })

  const [grunnlag, vurdering] = await Promise.all([
    api.hentGrunnlagsdata<SendEosSkjemaTilSokerGrunnlag>(),
    api.hentVurdering<SendEosSkjemaTilSokerVurdering>(),
  ])

  return {
    grunnlag,
    vurdering,
  }
}

export async function action({ params, request }: Route.ActionArgs) {
  const { behandlingId, aktivitetId } = params
  const api = createAktivitetApi({
    request,
    behandlingId,
    aktivitetId,
  })

  const vurdering: SendEosSkjemaTilSokerVurdering = {}

  try {
    await api.lagreVurdering(vurdering)
    return redirect(`/behandling/${behandlingId}?justCompleted=${aktivitetId}`)
  } catch {
    return data({ feil: 'Det oppstod en feil ved lagring av vurderingen' }, { status: 500 })
  }
}

export default function SendEosSkjemaTilSokerRoute({ loaderData, actionData }: Route.ComponentProps) {
  const { grunnlag, vurdering } = loaderData
  const { aktivitet, behandling, avbrytAktivitet, readOnly } = useOutletContext<AktivitetOutletContext>()

  return (
    <SendEosSkjemaTilSoker
      readOnly={readOnly}
      grunnlag={grunnlag}
      vurdering={vurdering}
      aktivitet={aktivitet}
      behandling={behandling}
      avbrytAktivitet={avbrytAktivitet}
      serverFeil={actionData?.feil}
    />
  )
}

type SendEosSkjemaTilSokerProps = AktivitetComponentProps<
  SendEosSkjemaTilSokerGrunnlag,
  SendEosSkjemaTilSokerVurdering
> & {
  serverFeil?: string
}

function SendEosSkjemaTilSoker({
  grunnlag,
  aktivitet,
  readOnly,
  avbrytAktivitet,
  serverFeil,
}: SendEosSkjemaTilSokerProps) {
  const isSubmitting = useIsSubmitting()
  const [valgtePensjonspoeng, setValgtePensjonspoeng] = useState<string[]>([])
  const [valgteBeholdninger, setValgteBeholdninger] = useState<string[]>([])

  const sidebar = (
    <Form method="post">
      <VStack gap="space-24">
        <Heading level="2" size="small">
          Send EØS-skjema til søker
        </Heading>

        {serverFeil && (
          <Alert variant="error" size="small">
            {serverFeil}
          </Alert>
        )}

        {!readOnly && (
          <VStack gap="space-12">
            <Button type="submit" variant="primary" size="small" loading={isSubmitting}>
              Fortsett behandling
            </Button>
            <Button type="button" variant="tertiary" size="small" onClick={avbrytAktivitet} disabled={isSubmitting}>
              Avbryt del-auto behandling
            </Button>
          </VStack>
        )}
      </VStack>
    </Form>
  )

  return (
    <AktivitetVurderingLayout aktivitet={aktivitet} sidebar={sidebar}>
      <PopoutSeksjon tittel="Pensjonspoeng" headingSize="small">
        <PensjonspoengTabell
          pensjonspoeng={grunnlag?.pensjonspoeng ?? []}
          valgteRader={valgtePensjonspoeng}
          onValgteRaderChange={setValgtePensjonspoeng}
        />
      </PopoutSeksjon>
      <PopoutSeksjon tittel="Pensjonsbeholdning" headingSize="small">
        <PensjonsbeholdningTabell
          beholdninger={grunnlag?.beholdning ?? []}
          valgteRader={valgteBeholdninger}
          onValgteRaderChange={setValgteBeholdninger}
        />
      </PopoutSeksjon>
    </AktivitetVurderingLayout>
  )
}

export const Component = SendEosSkjemaTilSoker
