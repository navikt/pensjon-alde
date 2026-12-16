import { BugIcon, CheckmarkHeavyIcon, ChevronLeftIcon, RobotSmileIcon } from '@navikt/aksel-icons'
import {
  BodyLong,
  BodyShort,
  Box,
  Button,
  HStack,
  Link,
  Modal,
  Process,
  Show,
  Textarea,
  Tooltip,
  VStack,
} from '@navikt/ds-react'
import clsx from 'clsx'
import React, { useEffect, useRef, useState } from 'react'
import {
  Form,
  Outlet,
  Link as RouterLink,
  redirect,
  useFetcher,
  useLocation,
  useNavigate,
  useParams,
  useRevalidator,
  useSearchParams,
} from 'react-router'
import { createBehandlingApi } from '~/api/behandling-api'
import {
  aktiviteterForVisning,
  finnAktivitetUnderBehandling,
  nesteSideFraEvent,
} from '~/behandling-events/event-handling'
import FeilendeBehandling from '~/components/FeilendeBehandling'
import AldeLoader from '~/components/Loader'
import { settingsContext } from '~/context/settings-context'
import { BehandlingEventsContext, useBehandlingEvents } from '~/hooks/use-behandling-events'
import { useIsSubmitting } from '~/hooks/use-is-submitting'
import { useSamletRevalidering } from '~/hooks/use-samlet-revalidering'
import {
  AktivitetGruppe,
  AktivitetStatus,
  AldeBehandlingStatus,
  type BehandlingDTO,
  BehandlingStatus,
} from '~/types/behandling'
import { finnAapneAktiviteterForSaksbehandler } from '~/utils/aapne-aktiviteter'
import { grupperAktiviteter } from '~/utils/aktivitet-grupper'
import {
  aktivitetSomVenterPaSaksbehandler,
  kanGaTilbakeTilSaksbehandler,
  venterSaksbehandlerPaAktivitet,
} from '~/utils/aktivitet-navigering'
import { FORRIGE_KJORING_PARAM, utenForrigeKjoring, venterPaNyKjoring } from '~/utils/fortsett-behandling'
import type { Route } from './+types/$behandlingId'
import behandlingStyles from './$behandlingId.module.css'

export { skalRevalidereBehandling as shouldRevalidate } from '~/utils/fortsett-behandling'

const POLL_INTERVAL_MS = 1500
const POLL_MAX_MS = 120_000

export function skalViseFeilende(behandling: BehandlingDTO): boolean {
  return behandling.status === BehandlingStatus.FEILENDE
}

export function getRedirectPath({
  pathname,
  behandlingId,
  behandling,
  venterPaKjoring = false,
}: {
  pathname: string
  behandlingId: string
  behandling: BehandlingDTO
  venterPaKjoring?: boolean
}): string | null {
  const exactBehandlingRoute = pathname === `/behandling/${behandlingId}`

  if (!exactBehandlingRoute) {
    return null
  }

  if (behandling.aldeBehandlingStatus === AldeBehandlingStatus.FULLFORT) {
    return `/behandling/${behandlingId}/oppsummering`
  }

  if (behandling.aldeBehandlingStatus === AldeBehandlingStatus.RETURNERT_TIL_SAKSBEHANDLER) {
    return `/behandling/${behandlingId}/attestering-returnert-til-saksbehandler`
  }

  if (behandling.aldeBehandlingStatus === AldeBehandlingStatus.AUTOMATISK_TIL_MANUELL) {
    return `/behandling/${behandlingId}/avbrutt-automatisk`
  }

  if (behandling.aldeBehandlingStatus === AldeBehandlingStatus.AVBRUTT_AV_BRUKER) {
    return `/behandling/${behandlingId}/avbrutt-manuelt`
  }

  if (behandling.aldeBehandlingStatus === AldeBehandlingStatus.VENTER_ATTESTERING) {
    return `/behandling/${behandlingId}/attestering`
  }

  const aktivitet = aktivitetSomVenterPaSaksbehandler(behandling)
  if (aktivitet && !venterPaKjoring) {
    return `/behandling/${behandlingId}/aktivitet/${aktivitet.aktivitetId}`
  }
  return null
}

export function meta({ params }: Route.MetaArgs) {
  return [{ title: `Behandling ${params.behandlingId}` }, { name: 'description', content: 'Behandling detaljer' }]
}

export async function loader({ params, request, url, context }: Route.LoaderArgs) {
  const { aktivitetId, behandlingId } = params
  const { showStepper } = context.get(settingsContext)

  const api = createBehandlingApi({ request, behandlingId })
  const behandling = await api.hentBehandling()
  // TODO: fjern debug-logging
  console.log(
    `[behandling ${behandlingId}] aktiviteter:`,
    behandling.aktiviteter.map(
      ({ aktivitetId, handlerName, friendlyName, gruppe, status, behandletFerdigMaskinelt }) => ({
        aktivitetId,
        handlerName,
        friendlyName,
        gruppe,
        status,
        behandletFerdigMaskinelt,
      }),
    ),
  )

  const isOppsummering = url.pathname.includes('/oppsummering')
  const isAttestering = url.pathname.includes('/attestering')

  const behandlingJobber =
    behandling.aldeBehandlingStatus === AldeBehandlingStatus.VENTER_MASKINELL &&
    (!behandling.utsattTil || new Date(behandling.utsattTil) < new Date())

  const behandlingFeiler = skalViseFeilende(behandling)
  const forrigeKjoring = url.searchParams.get(FORRIGE_KJORING_PARAM)
  const venter = venterPaNyKjoring(behandling, forrigeKjoring)

  let valideringFerdig = false
  if (aktivitetId && forrigeKjoring !== null) {
    const nesteSide = getRedirectPath({ pathname: `/behandling/${behandlingId}`, behandlingId, behandling })
    if (!kanGaTilbakeTilSaksbehandler(behandling, aktivitetId)) {
      return redirect(nesteSide ?? `/behandling/${behandlingId}`)
    }
    if (!venter && venterSaksbehandlerPaAktivitet(behandling, aktivitetId)) {
      // Vurderingen ble avvist: bli stående og vis valideringsfeilene. Klienten fjerner forrigeKjoring fra URL-en.
      valideringFerdig = true
    } else if (!venter && !behandlingJobber) {
      return redirect(nesteSide ?? `/behandling/${behandlingId}`)
    }
  }

  const venterPaValidering = Boolean(aktivitetId) && forrigeKjoring !== null && !valideringFerdig

  const redirectPath = getRedirectPath({
    pathname: url.pathname,
    behandlingId,
    behandling,
    venterPaKjoring: venter,
  })
  if (redirectPath) {
    return redirect(redirectPath)
  }

  if (aktivitetId && behandlingJobber && !behandlingFeiler && !venterPaValidering) {
    return redirect(`/behandling/${behandlingId}${url.search}`)
  }

  return {
    aktivitetId: aktivitetId,
    behandling,
    behandlingId,
    behandlingJobber: !behandlingFeiler && !venterPaValidering && (Boolean(behandlingJobber) || venter),
    venterPaValidering,
    behandlingFeiler,
    isAttestering,
    showStepper: showStepper && !isOppsummering,
  }
}

export async function action({ params, request }: Route.ActionArgs) {
  const { behandlingId } = params
  const formData = await request.formData()

  const api = createBehandlingApi({ request, behandlingId })

  if (formData.get('intent') === 'retry') {
    await api.fortsett()
    return redirect(`/behandling/${behandlingId}`)
  }

  const formAktivitetId = formData.get('aktivitetId')

  let aktivitetId: number | undefined
  if (typeof formAktivitetId === 'string') {
    aktivitetId = +formAktivitetId
  }

  await api.avbrytBehandling({
    vistAktivitetId: aktivitetId,
    begrunnelse: formData.get('begrunnelse')?.toString(),
  })

  return redirect(`/behandling/${behandlingId}`)
}

export default function Behandling({ loaderData }: Route.ComponentProps) {
  const {
    aktivitetId,
    behandling,
    behandlingJobber,
    venterPaValidering,
    behandlingFeiler,
    showStepper,
    isAttestering,
  } = loaderData
  const retryFetcher = useFetcher()
  const [venterPaRetry, setVenterPaRetry] = useState(false)
  const isLoading = behandlingJobber || venterPaRetry
  const kjoringUuid = behandling.sisteKjoring?.uuid ?? null
  const ventetPaKjoringRef = useRef<string | null>(null)
  const params = useParams()
  const currentAktivitetId = params.aktivitetId
  const navigate = useNavigate()
  const stepperContainerRef = useRef<HTMLDivElement>(null)
  const revalidator = useRevalidator()
  const revalidatorRef = useRef(revalidator)
  revalidatorRef.current = revalidator

  const [searchParams] = useSearchParams()
  const forrigeKjoring = searchParams.get(FORRIGE_KJORING_PARAM)
  const location = useLocation()

  const venterPaSvar = useIsSubmitting()

  const valideringFerdig = forrigeKjoring !== null && currentAktivitetId !== undefined && !venterPaValidering
  const { revalider, forkastUtsatt } = useSamletRevalidering(valideringFerdig)

  useEffect(() => {
    if (!valideringFerdig) return
    forkastUtsatt()
    navigate(
      { pathname: location.pathname, search: utenForrigeKjoring(location.search), hash: location.hash },
      { replace: true, preventScrollReset: true, defaultShouldRevalidate: false },
    )
  }, [valideringFerdig, forkastUtsatt, navigate, location.pathname, location.search, location.hash])

  const navigeringRef = useRef<{ til: string; fra: string }>(undefined)

  const { live: sseLive, lastEvent } = useBehandlingEvents(behandling.behandlingId, {
    onEvent: event => {
      const nesteSide = nesteSideFraEvent({
        event,
        behandling,
        aktivitetId: currentAktivitetId,
        forrigeKjoring,
        isLoading,
        venterPaSvar,
      })
      if (nesteSide && nesteSide !== location.pathname) {
        if (navigeringRef.current?.til === nesteSide && navigeringRef.current.fra === location.key) return
        navigeringRef.current = { til: nesteSide, fra: location.key }
        forkastUtsatt()
        navigate(nesteSide, { replace: true })
        return
      }
      // PEN sender en hendelse per aktivitet mens maskinen jobber. Lasteskjermen viser dem fra hendelsen selv.
      if (
        event.status === BehandlingStatus.FEILENDE ||
        event.aldeBehandlingStatus !== AldeBehandlingStatus.VENTER_MASKINELL
      ) {
        revalider()
      }
    },
    onOpen: revalider,
  })

  const sisteAktiviteter = aktiviteterForVisning({ behandling, lastEvent, isLoading, forrigeKjoring })
  const aktivitetUnderBehandling = finnAktivitetUnderBehandling(sisteAktiviteter)

  function retry() {
    ventetPaKjoringRef.current = kjoringUuid
    setVenterPaRetry(true)
    retryFetcher.submit({ intent: 'retry' }, { method: 'POST' })
  }

  useEffect(() => {
    if (!venterPaRetry) return

    if (!behandlingFeiler || kjoringUuid !== ventetPaKjoringRef.current) {
      setVenterPaRetry(false)
    }
  }, [venterPaRetry, behandlingFeiler, kjoringUuid])
  const ref = useRef<HTMLDialogElement>(null)

  const avbrytAktivitet = () => ref.current?.showModal()
  const [stepperSkjult, setStepperSkjult] = useState(false)
  const stepperId = React.useId()
  const stepperKnappTekst = stepperSkjult ? 'Åpne aktiviteter' : 'Lukk aktiviteter'
  const stepperKnapp = (
    <Tooltip content={stepperKnappTekst}>
      <button
        type="button"
        className={behandlingStyles.stepperKnapp}
        aria-label={stepperKnappTekst}
        aria-expanded={!stepperSkjult}
        aria-controls={stepperId}
        onClick={() => setStepperSkjult(skjult => !skjult)}
      >
        <ChevronLeftIcon aria-hidden fontSize="1.5rem" className={behandlingStyles.stepperKnappIkon} />
      </button>
    </Tooltip>
  )

  // Rekkefølgen kommer fra backend (sortert på gruppe og orden)
  const visibleAktiviteter = React.useMemo(
    () => sisteAktiviteter.filter(aktivitet => aktivitet.friendlyName),
    [sisteAktiviteter],
  )

  const aapneAktiviteter = React.useMemo(
    () => finnAapneAktiviteterForSaksbehandler(behandling.aktiviteter),
    [behandling.aktiviteter],
  )

  const allSteps = React.useMemo(() => {
    const aktivitetSteps = visibleAktiviteter.map(aktivitet => ({
      ...aktivitet,
      redirectUrl: `aktivitet/${aktivitet.aktivitetId}`,
    }))

    if (behandlingJobber) {
      return [
        ...aktivitetSteps,
        {
          aktivitetId: 'jobber',
          friendlyName: 'Jobber...',
          status: null,
          redirectUrl: null,
          behandletFerdigMaskinelt: undefined,
          handlerName: undefined,
          gruppe: aktivitetSteps.at(-1)?.gruppe,
        },
      ]
    }
    return aktivitetSteps
  }, [visibleAktiviteter, behandlingJobber])

  const stepGrupper = React.useMemo(
    () => grupperAktiviteter(allSteps.filter(it => showStepper || it.handlerName)),
    [allSteps, showStepper],
  )

  function finnLenke(step: (typeof allSteps)[0]): string | null {
    if (!step.redirectUrl) return null
    if (currentAktivitetId === step.aktivitetId.toString()) return null
    if (step.status === AktivitetStatus.FULLFORT && step.handlerName) return step.redirectUrl
    if (!showStepper && !aapneAktiviteter.some(it => it.aktivitetId === step.aktivitetId)) return null
    return step.redirectUrl
  }

  function finnProcessIcon(step: (typeof allSteps)[0]) {
    if (step.status === AktivitetStatus.FULLFORT) {
      return <CheckmarkHeavyIcon />
    } else if (!step.handlerName) {
      return <BugIcon />
    } else if (step.behandletFerdigMaskinelt) {
      return <RobotSmileIcon />
    }
  }

  function finnStatus(step: (typeof allSteps)[0]) {
    if (isAttestering && step.handlerName === 'attestering') {
      return 'active'
    } else if (currentAktivitetId === step.aktivitetId.toString()) {
      return 'active'
    } else if (step.status === AktivitetStatus.FULLFORT) {
      return 'completed'
    } else {
      return 'uncompleted'
    }
  }

  const activeStepIndex = behandlingJobber
    ? allSteps.length - 1
    : currentAktivitetId
      ? allSteps.findIndex(a => a.aktivitetId?.toString() === currentAktivitetId)
      : allSteps.length - 1

  const skalVente = isLoading || venterPaValidering

  useEffect(() => {
    if (!skalVente) return

    const startedAt = Date.now()
    const intervalId = setInterval(() => {
      if (Date.now() - startedAt > POLL_MAX_MS) {
        clearInterval(intervalId)
        setVenterPaRetry(false)
        return
      }

      if (!sseLive && revalidatorRef.current.state === 'idle') {
        revalidatorRef.current.revalidate()
      }
    }, POLL_INTERVAL_MS)

    return () => clearInterval(intervalId)
  }, [skalVente, sseLive])

  useEffect(() => {
    if (stepperContainerRef.current && activeStepIndex >= 0) {
      const container = stepperContainerRef.current
      const activeStep = container.querySelector(`[data-step-index="${activeStepIndex}"]`) as HTMLElement

      if (activeStep) {
        const containerRect = container.getBoundingClientRect()
        const stepRect = activeStep.getBoundingClientRect()
        const scrollLeft = container.scrollLeft

        // Calculate if step is out of view
        const stepLeft = stepRect.left - containerRect.left + scrollLeft
        const stepRight = stepLeft + stepRect.width
        const containerWidth = containerRect.width

        if (stepLeft < scrollLeft) {
          container.scrollTo({ left: stepLeft - 20, behavior: 'smooth' })
        } else if (stepRight > scrollLeft + containerWidth) {
          container.scrollTo({
            left: stepRight - containerWidth + 20,
            behavior: 'smooth',
          })
        }
      }
    }
  }, [activeStepIndex])

  return (
    <>
      <HStack justify="start" wrap={false} style={{ flex: 1 }}>
        <Show asChild above="2xl">
          <Box
            borderWidth={stepperSkjult ? '0' : '0 1 0 0'}
            borderColor="neutral-subtle"
            className={clsx(
              behandlingStyles.stepper,
              stepperSkjult ? behandlingStyles.stepperSkjult : behandlingStyles.pennyVenstremenyBredde,
            )}
          >
            {stepperKnapp}
            <Box id={stepperId} hidden={stepperSkjult}>
              <Box paddingBlock="space-24" paddingInline="space-44" borderWidth="0 0 1 0" borderColor="neutral-subtle">
                <BodyShort as="h2" size="small" weight="semibold">
                  {behandling.processName}
                </BodyShort>
              </Box>

              <Box paddingBlock="space-24" paddingInline="space-44" as="nav" aria-label="Aktiviteter">
                <VStack gap="space-24">
                  {stepGrupper.map(gruppe => {
                    const headingId = `aktivitet-gruppe-${gruppe.gruppe}`
                    const visHeading = stepGrupper.length > 1 || gruppe.gruppe !== AktivitetGruppe.USORTET
                    return (
                      <VStack gap="space-16" key={gruppe.gruppe}>
                        {visHeading && (
                          <BodyShort as="h3" id={headingId} size="small" weight="semibold" textColor="subtle">
                            {gruppe.navn}
                          </BodyShort>
                        )}
                        <Process hideStatusText={true} aria-labelledby={visHeading ? headingId : undefined}>
                          {gruppe.aktiviteter.map(step => {
                            const lenke = finnLenke(step)
                            return (
                              <Process.Event
                                className={behandlingStyles.xsmall}
                                key={step.aktivitetId}
                                status={finnStatus(step)}
                                title={lenke ? undefined : step.friendlyName}
                                bullet={finnProcessIcon(step)}
                              >
                                {lenke && (
                                  <Link as={RouterLink} to={lenke} className={behandlingStyles.stepLenke}>
                                    {step.friendlyName}
                                  </Link>
                                )}
                              </Process.Event>
                            )
                          })}
                        </Process>
                      </VStack>
                    )
                  })}
                </VStack>
              </Box>
            </Box>
          </Box>
        </Show>

        <main className={behandlingStyles.mainContent}>
          {isLoading ? (
            <AldeLoader aktivitetNavn={aktivitetUnderBehandling} />
          ) : behandlingFeiler ? (
            <FeilendeBehandling behandling={behandling} retry={retry} avbrytAktivitet={avbrytAktivitet} />
          ) : (
            <BehandlingEventsContext value={sseLive}>
              <Outlet context={{ behandling, avbrytAktivitet }} />
            </BehandlingEventsContext>
          )}
        </main>
      </HStack>

      <Modal ref={ref} header={{ heading: 'Vil du avbryte del-automatisk behandling?' }}>
        <Form method="post">
          {aktivitetId && <input type="hidden" name="aktivitetId" value={aktivitetId} />}
          <Modal.Body>
            <VStack gap="space-16">
              <BodyLong>Saksbehandlingen vil fortsettes som manuell kravbehandling.</BodyLong>
              <BodyLong>
                Beklager at du ikke kunne fullføre denne behandlingen her. Vi vil gjerne lære så vi kan gjøre dette
                bedre. Ikke skriv personopplysninger.
              </BodyLong>

              <Textarea label="Tilbakemelding (frivillig, ikke anonymt)" name="begrunnelse" />
            </VStack>
          </Modal.Body>
          <Modal.Footer>
            <Button type="submit" variant="primary" onClick={() => ref.current?.close()}>
              Avbryt behandling{' '}
            </Button>
            <Button type="button" variant="secondary" onClick={() => ref.current?.close()}>
              Fortsett del-auto behandling
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </>
  )
}
