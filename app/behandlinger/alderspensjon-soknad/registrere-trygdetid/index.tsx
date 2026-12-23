import { ExternalLinkIcon } from '@navikt/aksel-icons'
import {
  Bleed,
  BodyShort,
  Box,
  Button,
  Heading,
  HStack,
  InlineMessage,
  Link,
  Tabs,
  Textarea,
  VStack,
} from '@navikt/ds-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { data, Form, useFetcher, useOutletContext } from 'react-router'
import { createAktivitetApi } from '~/api/aktivitet-api'
import { createBehandlingApi } from '~/api/behandling-api'
import { createKodeverkApi, tilTermer } from '~/api/kodeverk-api'
import type { Kodetermer } from '~/api/kodeverk-api/kodeverk'
import { AktivitetSplitLayout } from '~/components/shared/AktivitetSplitLayout/AktivitetSplitLayout'
import BegrunnelseField from '~/components/shared/BegrunnelseField'
import { Feiloppsummering } from '~/components/shared/Feiloppsummering'
import { PopoutSeksjon } from '~/components/shared/popout/PopoutSeksjon'
import { userContext } from '~/context/user-context'
import { Features } from '~/features'
import { useIsSubmitting } from '~/hooks/use-is-submitting'
import type { AktivitetComponentProps } from '~/types/aktivitet-component'
import type { AktivitetOutletContext } from '~/types/aktivitetOutletContext'
import type { AktivitetHandle } from '~/types/route-handle'
import { gjelderFelt } from '~/types/vurdering'
import { buildUrl } from '~/utils/build-url'
import { formatDateToNorwegian } from '~/utils/date'
import { env } from '~/utils/env.server'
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
import styles from './registrere-trygdetid.module.css'
import {
  finnFeltstier,
  finnLagringsstatus,
  finnRadfeil,
  fjernPeriode,
  nyPeriode,
  oppdaterPeriode,
  parseVurdering,
  type RadFeil,
  signatur,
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

export const handle: AktivitetHandle = { fullBredde: true }

const LANDKODER = 'Landkoder'

export async function loader({ params, request, url, context }: Route.LoaderArgs) {
  const { behandlingId, aktivitetId } = params

  const api = createAktivitetApi<RegistrerTrygdetidAktivitet>({
    request,
    url,
    behandlingId,
    aktivitetId,
  })

  const behandlingApi = createBehandlingApi({ request, url, behandlingId })
  const kodeverk = createKodeverkApi({ request, url })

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

  const [grunnlag, vurdering, landkoder, medlKodeverk, toppbarinfo] = await Promise.all([
    api.hentGrunnlagsdata(),
    api.hentVurdering(),
    hentTermer(LANDKODER),
    hentMedlKodeverk(),
    behandlingApi.hentToppbarinfo(),
  ])

  const { enhet } = context.get(userContext)

  return {
    grunnlag,
    vurdering,
    landkoder,
    medlKodeverk,
    modiaUrl: buildUrl(env.modia, request, { fnr: toppbarinfo.fnr }),
    visNotat: isFeatureEnabled(Features.NOTAT, { enhet }),
  }
}

const FORELØPIG_INTENT = 'foreløpig'
const DEBOUNCE_MS = 250

export async function action({ params, request, url }: Route.ActionArgs) {
  const { behandlingId, aktivitetId } = params
  const api = createAktivitetApi<RegistrerTrygdetidAktivitet>({
    request,
    url,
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

  if (!vurdering) {
    return data({ feil: 'Ugyldig vurdering' }, { status: 400 })
  }

  try {
    // PEN validerer vurderingen i en kjøring. Avvises den, blir vi stående på aktiviteten og loaderen henter
    // valideringsfeilene sammen med vurderingen.
    return await api.lagreVurderingOgFortsett(vurdering)
  } catch {
    return data({ feil: 'Det oppstod en feil ved lagring av vurderingen' }, { status: 500 })
  }
}

export default function RegistrereTrygdetidRoute({ loaderData, actionData }: Route.ComponentProps) {
  const { grunnlag, vurdering, landkoder, medlKodeverk, modiaUrl, visNotat } = loaderData
  const { aktivitet, behandling, avbrytAktivitet, readOnly } = useOutletContext<AktivitetOutletContext>()

  return (
    <RegistrereTrygdetid
      readOnly={readOnly}
      grunnlag={grunnlag}
      vurdering={vurdering}
      landkoder={landkoder}
      medlKodeverk={medlKodeverk}
      modiaUrl={modiaUrl}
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
  modiaUrl?: string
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
  modiaUrl,
  visNotat,
}: RegistrereTrygdetidProps) {
  const isSubmitting = useIsSubmitting()
  const landnavn = useMemo(() => lagLandnavn(landkoder), [landkoder])

  // Uten foreløpig vurdering fra PEN starter vi fra periodene i grunnlaget
  const opprinnelig = useMemo(
    () => vurdering?.vurdering ?? { perioder: grunnlag.perioder },
    [vurdering, grunnlag.perioder],
  )
  const tabell = useMemo(() => tilTrygdetidstabell(opprinnelig.perioder), [opprinnelig])

  const [perioder, setPerioder] = useState<TrygdetidPeriode[]>(tabell)
  const [tekster, setTekster] = useState(() => tilTekster(vurdering))

  // Valideringsfeil fra PEN gjelder radene slik de var da vurderingen ble lagret. Når saksbehandler endrer en rad,
  // vet vi ikke lenger om feilen gjelder, så vi skjuler den til PEN har validert på nytt.
  const validering = vurdering?.validering
  const feltstier = useMemo(() => finnFeltstier(vurdering?.vurdering), [vurdering])
  const lastet = useMemo(() => signaturer(tabell), [tabell])
  const erEndret = (uuid: string) => {
    const periode = perioder.find(p => p.uuid === uuid)
    return !periode || signatur(periode) !== lastet.get(uuid)
  }
  const endredeStier = [...feltstier].filter(([uuid]) => lastet.has(uuid) && erEndret(uuid)).map(([, sti]) => sti)
  const gjeldendeFeil = (validering?.feil ?? []).filter(f => !endredeStier.some(sti => gjelderFelt(f.felt, sti)))
  const backendfeilFor = (periode: TrygdetidPeriode): RadFeil =>
    erEndret(periode.uuid) ? {} : finnRadfeil(validering, feltstier.get(periode.uuid))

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

  const onSubmit = () => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current)
  }

  const fullfør = (
    <Form method="post" className="decision-form" onSubmit={onSubmit}>
      <input type="hidden" name="vurdering" value={payload} />
      <VStack gap="space-24">
        {visNotat && (
          <BegrunnelseField
            readOnly={readOnly}
            defaultValue={tekster.begrunnelse}
            onChange={e => setTekster(t => ({ ...t, begrunnelse: e.target.value }))}
          />
        )}
        <Feiloppsummering feil={gjeldendeFeil} data-backendfeil />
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
          <HStack gap="space-16" align="center">
            <Button type="submit" variant="primary" size="small" loading={isSubmitting}>
              Fortsett behandling
            </Button>
            <Button type="button" variant="tertiary" size="small" onClick={avbrytAktivitet} disabled={isSubmitting}>
              Avbryt del-auto behandling
            </Button>
          </HStack>
        )}
      </VStack>
    </Form>
  )

  return (
    <>
      <Heading size="medium" level="1" visuallyHidden>
        {aktivitet.friendlyName}
      </Heading>
      <Bleed marginInline={{ xs: 'space-16 space-0', lg: 'space-48 space-0' }}>
        <AktivitetSplitLayout
          venstreLabel="Vurdering"
          hoyreLabel="Grunnlag"
          standardAndel={55}
          venstre={
            <Box paddingBlock="space-24" paddingInline={{ xs: 'space-16 space-24', lg: 'space-48 space-24' }}>
              <VStack gap="space-24">
                {!landkoder && (
                  <InlineMessage status="warning" size="small">
                    Kunne ikke hente landnavn fra Felles kodeverk. Landkodene vises i stedet.
                  </InlineMessage>
                )}
                <HStack justify="space-between" align="start" gap="space-32">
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
                  {modiaUrl && (
                    <Link href={modiaUrl} target="_blank">
                      Modia <ExternalLinkIcon aria-hidden />
                    </Link>
                  )}
                </HStack>
                <PeriodeTabell
                  tittel="Trygdetid i Norge"
                  perioder={perioder}
                  readOnly={readOnly}
                  backendfeil={backendfeilFor}
                  feltsti={p => feltstier.get(p.uuid)}
                  lagringsstatus={lagringsstatus}
                  begrunnelse={p => begrunnelser.get(p.uuid) ?? lagPeriodeBegrunnelse(p, grunnlag, opphold, landnavn)}
                  landnavn={landnavn}
                  medlKodeverk={medlKodeverk}
                  onOppdater={(uuid, endring) => setPerioder(perioder => oppdaterPeriode(perioder, uuid, endring))}
                  onFjern={uuid => setPerioder(perioder => fjernPeriode(perioder, uuid))}
                  onLeggTil={() => setPerioder(perioder => [...perioder, nyPeriode(crypto.randomUUID())])}
                />
                <Textarea
                  label="Begrunnelse til vedtaksbrev"
                  size="small"
                  minRows={4}
                  readOnly={readOnly}
                  value={tekster.tekstIBrev ?? ''}
                  onChange={e => setTekster(t => ({ ...t, tekstIBrev: e.target.value }))}
                />
                {fullfør}
              </VStack>
            </Box>
          }
          hoyre={
            <Box paddingBlock="space-24" paddingInline={{ xs: 'space-24 space-16', lg: 'space-24 space-48' }}>
              <Tabs defaultValue="pensjonspoeng" size="small">
                <Tabs.List className={styles.faneliste}>
                  <Tabs.Tab value="pensjonspoeng" label="Pensjonspoeng" />
                  <Tabs.Tab value="inn-og-utvandring" label="Inn- og utvandring" />
                  <Tabs.Tab value="medl" label="MEDL" />
                  <Tabs.Tab value="adressehistorikk" label="Adressehistorikk" />
                  <Tabs.Tab value="barn" label="Barn" />
                </Tabs.List>
                <Tabs.Panel value="pensjonspoeng" lazy={false} className={styles.fanepanel}>
                  <PopoutSeksjon tittel="Pensjonspoeng" bredde={1000}>
                    <PensjonspoengTabell
                      pensjonspoeng={grunnlag.pensjonspoeng}
                      epsOmsorgspoengAr={grunnlag.andreForeldresOmsorgspoengAar ?? []}
                    />
                  </PopoutSeksjon>
                </Tabs.Panel>
                <Tabs.Panel value="inn-og-utvandring" lazy={false} className={styles.fanepanel}>
                  <VStack gap="space-32">
                    <PopoutSeksjon tittel="Inn- og utvandring" bredde={600}>
                      <InnOgUtvandringTabell
                        landnavn={landnavn}
                        innflytting={grunnlag.innflyttingsHistorikk}
                        utflytting={grunnlag.utflyttingsHistorikk}
                      />
                    </PopoutSeksjon>
                    <PopoutSeksjon tittel="Opphold utenfor Norge i søknaden">
                      <UtenlandsoppholdTabell utenlandsopphold={grunnlag.utenlandsopphold} landnavn={landnavn} />
                    </PopoutSeksjon>
                  </VStack>
                </Tabs.Panel>
                <Tabs.Panel value="medl" lazy={false} className={styles.fanepanel}>
                  <PopoutSeksjon tittel="Medlemskap i folketrygden (MEDL)" bredde={1200}>
                    <MedlemskapTabell
                      medlemskapsunntak={grunnlag.medlemskapsunntak ?? []}
                      landnavn={landnavn}
                      medlKodeverk={medlKodeverk}
                    />
                  </PopoutSeksjon>
                </Tabs.Panel>
                <Tabs.Panel value="adressehistorikk" lazy={false} className={styles.fanepanel}>
                  <PopoutSeksjon tittel="Adressehistorikk" bredde={1200}>
                    <AdresseTabell adressehistorikk={grunnlag.adressehistorikk} landnavn={landnavn} />
                  </PopoutSeksjon>
                </Tabs.Panel>
                <Tabs.Panel value="barn" lazy={false} className={styles.fanepanel}>
                  <PopoutSeksjon tittel="Barn" bredde={600}>
                    <BarnTabell barn={grunnlag.barn ?? []} landnavn={landnavn} />
                  </PopoutSeksjon>
                </Tabs.Panel>
              </Tabs>
            </Box>
          }
        />
      </Bleed>
    </>
  )
}

export const Component = RegistrereTrygdetid
