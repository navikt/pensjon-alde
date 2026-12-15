import { BodyShort, Button, Heading, HStack, InlineMessage, Textarea, VStack } from '@navikt/ds-react'
import { type FormEvent, useEffect, useMemo, useRef, useState } from 'react'
import { data, Form, redirect, useFetcher, useOutletContext } from 'react-router'
import { createAktivitetApi } from '~/api/aktivitet-api'
import { createKodeverkApi, tilTermer } from '~/api/kodeverk-api'
import type { Kodetermer } from '~/api/kodeverk-api/kodeverk'
import AktivitetVurderingLayout from '~/components/shared/AktivitetVurderingLayout'
import BegrunnelseField from '~/components/shared/BegrunnelseField'
import { PopoutSeksjon } from '~/components/shared/popout/PopoutSeksjon'
import { userContext } from '~/context/user-context'
import { Features } from '~/features'
import { useIsSubmitting } from '~/hooks/use-is-submitting'
import type { AktivitetComponentProps } from '~/types/aktivitet-component'
import type { AktivitetOutletContext } from '~/types/aktivitetOutletContext'
import { formatDateToNorwegian } from '~/utils/date'
import { isFeatureEnabled } from '~/utils/unleash.server'
import type { Route } from './+types'
import { lagPeriodeBegrunnelse } from './begrunnelse/periode-begrunnelse'
import { AdresseTabell } from './grunnlag/AdresseTabell'
import { BarnTabell } from './grunnlag/BarnTabell'
import { InnOgUtvandringTabell } from './grunnlag/InnOgUtvandringTabell'
import { lagLandnavn } from './grunnlag/landnavn'
import { MedlemskapTabell } from './grunnlag/MedlemskapTabell'
import { MEDL_KODEVERK, type MedlKodeverk } from './grunnlag/medl-kodeverk'
import PensjonspoengTabell from './grunnlag/PensjonspoengTabell'
import UtenlandsoppholdTabell from './grunnlag/UtenlandsoppholdTabell'
import { finnOppholdINorge } from './opphold/opphold-i-norge'
import { PeriodeTabell } from './PeriodeTabell'
import {
  finnLagringsstatus,
  fjernPeriode,
  harFeil,
  nyPeriode,
  oppdaterPeriode,
  parseVurdering,
  signaturer,
  type TrygdetidPeriode,
  tilTekster,
  tilTrygdetidstabell,
  tilVurderingPayload,
} from './trygdetid-perioder'
import type { RegistrerTrygdetidAktivitet, RegistrerTrygdetidGrunnlag, RegistrerTrygdetidVurdering } from './types'

export function meta() {
  return [{ title: 'Registrer trygdetid' }, { name: 'description', content: 'Registrer trygdetid' }]
}

const LANDKODER = 'Landkoder'

export async function loader({ params, request, context }: Route.LoaderArgs) {
  const { behandlingId, aktivitetId } = params

  const api = createAktivitetApi<RegistrerTrygdetidAktivitet>({
    request,
    behandlingId,
    aktivitetId,
  })

  const kodeverk = createKodeverkApi({ request })

  const hentTermer = (kodeverksnavn: string) =>
    kodeverk
      .hentKodeverk(kodeverksnavn)
      .then(tilTermer)
      .catch((error: unknown) => {
        console.error(`Kunne ikke hente kodeverket ${kodeverksnavn}`, error)
        return null
      })

  const hentMedlKodeverk = async (): Promise<MedlKodeverk> => {
    const termer = await Promise.all(MEDL_KODEVERK.map(hentTermer))
    return Object.fromEntries(MEDL_KODEVERK.map((navn, i) => [navn, termer[i]]))
  }

  const [grunnlag, vurdering, landkoder, medlKodeverk] = await Promise.all([
    api.hentGrunnlagsdata(),
    api.hentVurdering<RegistrerTrygdetidVurdering>(),
    hentTermer(LANDKODER),
    hentMedlKodeverk(),
  ])

  const { enhet } = context.get(userContext)

  return {
    grunnlag,
    vurdering,
    landkoder,
    medlKodeverk,
    visNotat: isFeatureEnabled(Features.NOTAT, { enhet }),
  }
}

const FORELØPIG_INTENT = 'foreløpig'
const DEBOUNCE_MS = 250

export async function action({ params, request }: Route.ActionArgs) {
  const { behandlingId, aktivitetId } = params
  const api = createAktivitetApi({
    request,
    behandlingId,
    aktivitetId,
  })
  const formData = await request.formData()
  const vurdering = parseVurdering(formData.get('vurdering'))

  if (formData.get('intent') === FORELØPIG_INTENT) {
    if (!vurdering) {
      return data({ feil: 'Ugyldig vurdering' }, { status: 400 })
    }
    try {
      await api.lagreForeløpigVurdering(vurdering)
      return { lagret: true }
    } catch (e) {
      console.log(e)
      return data({ feil: 'Det oppstod en feil ved mellomlagring av vurderingen' }, { status: 500 })
    }
  }

  if (!vurdering || harFeil(vurdering.perioder.perioder)) {
    return data({ feil: 'Trygdetidsperiodene er ikke gyldige' }, { status: 400 })
  }

  try {
    await api.lagreVurdering(vurdering)
    return redirect(`/behandling/${behandlingId}?justCompleted=${aktivitetId}`)
  } catch {
    return data({ feil: 'Det oppstod en feil ved lagring av vurderingen' }, { status: 500 })
  }
}

export default function RegistrereTrygdetidRoute({ loaderData, actionData }: Route.ComponentProps) {
  const { grunnlag, vurdering, landkoder, medlKodeverk, visNotat } = loaderData
  const { aktivitet, behandling, avbrytAktivitet, readOnly } = useOutletContext<AktivitetOutletContext>()

  return (
    <RegistrereTrygdetid
      readOnly={readOnly}
      grunnlag={grunnlag}
      vurdering={vurdering}
      landkoder={landkoder}
      medlKodeverk={medlKodeverk}
      visNotat={visNotat}
      aktivitet={aktivitet}
      behandling={behandling}
      avbrytAktivitet={avbrytAktivitet}
      serverFeil={actionData && 'feil' in actionData ? actionData.feil : undefined}
    />
  )
}

type RegistrereTrygdetidProps = AktivitetComponentProps<RegistrerTrygdetidGrunnlag, RegistrerTrygdetidVurdering> & {
  serverFeil?: string
  landkoder: Kodetermer | null
  medlKodeverk: MedlKodeverk
}

function RegistrereTrygdetid({
  grunnlag,
  vurdering,
  aktivitet,
  readOnly,
  avbrytAktivitet,
  serverFeil,
  landkoder,
  medlKodeverk,
  visNotat,
}: RegistrereTrygdetidProps) {
  const isSubmitting = useIsSubmitting()
  const landnavn = useMemo(() => lagLandnavn(landkoder), [landkoder])

  // Uten foreløpig vurdering fra PEN starter vi fra periodene i grunnlaget
  const opprinnelig = useMemo(() => vurdering ?? { perioder: grunnlag.perioder }, [vurdering, grunnlag.perioder])
  const tabell = useMemo(() => tilTrygdetidstabell(opprinnelig.perioder), [opprinnelig])

  const [perioder, setPerioder] = useState<TrygdetidPeriode[]>(tabell)
  const [tekster, setTekster] = useState(() => tilTekster(vurdering))
  const [visValideringsfeil, setVisValideringsfeil] = useState(false)
  const [valgteOpptjeningsar, setValgteOpptjeningsar] = useState<string[]>([])

  const harValideringsfeil = harFeil(perioder)

  const opphold = useMemo(() => finnOppholdINorge(grunnlag), [grunnlag])
  const begrunnelser = useMemo(
    () => new Map(perioder.map(p => [p.uuid, lagPeriodeBegrunnelse(p, grunnlag, opphold, landnavn)])),
    [perioder, grunnlag, opphold, landnavn],
  )

  const payload = useMemo(
    () => JSON.stringify(tilVurderingPayload(perioder, opprinnelig, tekster)),
    [perioder, opprinnelig, tekster],
  )
  const radSignaturer = useMemo(() => signaturer(perioder), [perioder])

  const foreløpigFetcher = useFetcher<typeof action>()
  const { submit: submitForeløpig } = foreløpigFetcher
  const sistLagretPayload = useRef(payload)
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Radene slik de var i siste lagring som gikk gjennom, og i lagringen som er sendt.
  const [lagret, setLagret] = useState(() => signaturer(tabell))
  const [sendt, setSendt] = useState<Map<string, string> | null>(null)
  const sendtRef = useRef(sendt)

  useEffect(() => {
    if (readOnly || payload === sistLagretPayload.current) return

    debounceTimer.current = setTimeout(() => {
      sistLagretPayload.current = payload
      sendtRef.current = radSignaturer
      setSendt(radSignaturer)
      submitForeløpig(
        { intent: FORELØPIG_INTENT, vurdering: payload },
        { method: 'post', defaultShouldRevalidate: false },
      )
    }, DEBOUNCE_MS)

    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current)
    }
  }, [payload, radSignaturer, readOnly, submitForeløpig])

  useEffect(() => {
    if (foreløpigFetcher.data && 'lagret' in foreløpigFetcher.data && sendtRef.current) {
      setLagret(sendtRef.current)
    }
  }, [foreløpigFetcher.data])

  const foreløpigFeil =
    foreløpigFetcher.state === 'idle' && foreløpigFetcher.data && 'feil' in foreløpigFetcher.data
      ? foreløpigFetcher.data.feil
      : undefined

  const lagringsstatus = (periode: TrygdetidPeriode) =>
    finnLagringsstatus(periode, {
      lagret,
      sendt,
      lagrer: foreløpigFetcher.state !== 'idle',
      feilet: !!foreløpigFeil,
    })

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (harValideringsfeil) {
      event.preventDefault()
      setVisValideringsfeil(true)
      return
    }
    if (debounceTimer.current) clearTimeout(debounceTimer.current)
  }

  const sidebar = (
    <Form method="post" className="decision-form" onSubmit={onSubmit}>
      <input type="hidden" name="vurdering" value={payload} />
      <VStack gap="space-24">
        <Heading level="2" size="small">
          Registrer trygdetid
        </Heading>
        {visNotat && (
          <BegrunnelseField
            readOnly={readOnly}
            defaultValue={tekster.begrunnelse}
            onChange={e => setTekster(t => ({ ...t, begrunnelse: e.target.value }))}
          />
        )}
        {visValideringsfeil && harValideringsfeil && (
          <InlineMessage status="error" size="small">
            Rett opp feilene i trygdetidsperiodene før du fortsetter.
          </InlineMessage>
        )}
        {foreløpigFeil && (
          <InlineMessage status="warning" size="small">
            {foreløpigFeil}
          </InlineMessage>
        )}
        {serverFeil && (
          <InlineMessage status="error" size="small">
            {serverFeil}
          </InlineMessage>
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
      {!landkoder && (
        <AktivitetVurderingLayout.Section>
          <InlineMessage status="warning" size="small">
            Kunne ikke hente landnavn fra Felles kodeverk. Landkodene vises i stedet.
          </InlineMessage>
        </AktivitetVurderingLayout.Section>
      )}
      <AktivitetVurderingLayout.Section>
        <HStack gap="space-32">
          <VStack>
            <Heading size="xsmall" level="2">
              Dato fylte 16 år
            </Heading>
            <BodyShort>{formatDateToNorwegian(grunnlag.dato16år)}</BodyShort>
          </VStack>
          <VStack>
            <Heading size="xsmall" level="2">
              Sluttdato
            </Heading>
            <BodyShort>{formatDateToNorwegian(grunnlag.dato66årsutgang)}</BodyShort>
          </VStack>
        </HStack>
      </AktivitetVurderingLayout.Section>
      <AktivitetVurderingLayout.Section>
        <PeriodeTabell
          tittel="Trygdetid i Norge"
          perioder={perioder}
          readOnly={readOnly}
          visValideringsfeil={visValideringsfeil}
          lagringsstatus={lagringsstatus}
          begrunnelse={p => begrunnelser.get(p.uuid) ?? lagPeriodeBegrunnelse(p, grunnlag, opphold, landnavn)}
          landnavn={landnavn}
          medlKodeverk={medlKodeverk}
          onOppdater={(uuid, endring) => setPerioder(perioder => oppdaterPeriode(perioder, uuid, endring))}
          onFjern={uuid => setPerioder(perioder => fjernPeriode(perioder, uuid))}
          onLeggTil={() => setPerioder(perioder => [...perioder, nyPeriode(crypto.randomUUID())])}
        />
      </AktivitetVurderingLayout.Section>
      <AktivitetVurderingLayout.Section>
        <Textarea
          label="Tekst i brev"
          description={!readOnly && 'Teksten tas med i vedtaksbrevet.'}
          size="small"
          minRows={4}
          readOnly={readOnly}
          value={tekster.tekstIBrev ?? ''}
          onChange={e => setTekster(t => ({ ...t, tekstIBrev: e.target.value }))}
        />
      </AktivitetVurderingLayout.Section>
      <AktivitetVurderingLayout.Section>
        <PopoutSeksjon tittel="Opphold utenfor Norge i søknaden">
          <UtenlandsoppholdTabell utenlandsopphold={grunnlag.utenlandsopphold} landnavn={landnavn} />
        </PopoutSeksjon>
      </AktivitetVurderingLayout.Section>
      <AktivitetVurderingLayout.Section>
        <PopoutSeksjon tittel="Inn- og utvandring" bredde={600}>
          <InnOgUtvandringTabell
            landnavn={landnavn}
            innflytting={grunnlag.innflyttingsHistorikk}
            utflytting={grunnlag.utflyttingsHistorikk}
          />
        </PopoutSeksjon>
      </AktivitetVurderingLayout.Section>
      <AktivitetVurderingLayout.Section>
        <PopoutSeksjon tittel="Medlemskap i folketrygden (MEDL)" bredde={1200}>
          <MedlemskapTabell
            medlemskapsunntak={grunnlag.medlemskapsunntak ?? []}
            landnavn={landnavn}
            medlKodeverk={medlKodeverk}
          />
        </PopoutSeksjon>
      </AktivitetVurderingLayout.Section>
      <AktivitetVurderingLayout.Section>
        <PopoutSeksjon tittel="Adressehistorikk" bredde={1200}>
          <AdresseTabell adressehistorikk={grunnlag.adressehistorikk} landnavn={landnavn} />
        </PopoutSeksjon>
      </AktivitetVurderingLayout.Section>
      <AktivitetVurderingLayout.Section>
        <PopoutSeksjon tittel="Barn" bredde={600}>
          <BarnTabell barn={grunnlag.barn ?? []} landnavn={landnavn} />
        </PopoutSeksjon>
      </AktivitetVurderingLayout.Section>
      <AktivitetVurderingLayout.Section>
        <PopoutSeksjon tittel="Pensjonspoeng" bredde={1000}>
          <PensjonspoengTabell
            pensjonspoeng={grunnlag.pensjonspoeng}
            epsOmsorgspoengAr={grunnlag.andreForeldresOmsorgspoengAar ?? []}
            valgteRader={valgteOpptjeningsar}
            onValgteRaderChange={setValgteOpptjeningsar}
          />
        </PopoutSeksjon>
      </AktivitetVurderingLayout.Section>
    </AktivitetVurderingLayout>
  )
}

export const Component = RegistrereTrygdetid
