import { ArrowDownIcon, ArrowUpIcon, DragVerticalIcon, PlusIcon, XMarkIcon } from '@navikt/aksel-icons'
import {
  Alert,
  BodyLong,
  BodyShort,
  Button,
  Detail,
  Heading,
  HStack,
  Link,
  Select,
  Table,
  Tag,
  VStack,
} from '@navikt/ds-react'
import clsx from 'clsx'
import { useEffect, useMemo, useState } from 'react'
import { Form, Link as RouterLink, useSearchParams } from 'react-router'
import { AktivitetSplitLayout } from '~/components/shared/AktivitetSplitLayout/AktivitetSplitLayout'
import type { MockScenarioerPerBehandling } from './forside.server'
import styles from './mock-scenarioer.module.css'

type MockBehandling = MockScenarioerPerBehandling[number]

interface ValgbartScenario {
  nøkkel: string
  scenario: string
  person: string
  behandling: string
  behandlingNavn: string
  aktivitetNavn: string
}

/**
 * Forsiden med listen fylt ut, til å dele: `/?valgt=<nøkkel>&valgt=…&til=<mål>`. `?scenario=` åpner behandlingen
 * med en gang, så listen bruker sin egen parameter. Oppdateres med `replaceState`, så hver endring ikke kjører
 * loaderen eller fyller historikken.
 */
function listeUrl(valgte: string[], til: string) {
  const parametre = new URLSearchParams()
  for (const nøkkel of valgte) parametre.append('valgt', nøkkel)
  if (valgte.length > 0 || til !== 'behandling') parametre.set('til', til)
  const søk = parametre.toString()
  return søk ? `/?${søk}` : '/'
}

function flytt<T>(liste: T[], fra: number, til: number) {
  const kopi = [...liste]
  const [element] = kopi.splice(fra, 1)
  kopi.splice(til, 0, element)
  return kopi
}

function ValgteScenarioer({
  valgte,
  setValgte,
  til,
  setTil,
  scenarioer,
  mål,
}: {
  valgte: string[]
  setValgte: (valgte: string[]) => void
  til: string
  setTil: (til: string) => void
  scenarioer: Map<string, ValgbartScenario>
  mål: Record<string, string>
}) {
  const behandlingNavn = valgte.length > 0 ? scenarioer.get(valgte[0])?.behandlingNavn : null

  const [drar, setDrar] = useState<number | null>(null)

  return (
    <VStack gap="space-12" className={styles.panel}>
      <VStack>
        <Heading size="small" level="2">
          Valgte scenarioer
        </Heading>
        <Detail textColor="subtle">
          {behandlingNavn ?? 'Legg til scenarioer med +. Rekkefølgen her blir rekkefølgen i behandlingen.'}
        </Detail>
      </VStack>
      {valgte.length > 0 && (
        <VStack as="ol" gap="space-4" aria-label="Valgte scenarioer" className={styles.liste}>
          {valgte.map((nøkkel, i) => {
            const scenario = scenarioer.get(nøkkel)
            return (
              <HStack
                as="li"
                key={nøkkel}
                gap="space-8"
                align="center"
                wrap={false}
                draggable
                className={clsx(styles.valgt, drar === i && styles.drar)}
                onDragStart={event => {
                  event.dataTransfer.effectAllowed = 'move'
                  setDrar(i)
                }}
                onDragOver={event => {
                  event.preventDefault()
                  if (drar === null || drar === i) return
                  setValgte(flytt(valgte, drar, i))
                  setDrar(i)
                }}
                onDrop={event => event.preventDefault()}
                onDragEnd={() => setDrar(null)}
              >
                <DragVerticalIcon aria-hidden />
                <BodyShort size="small" style={{ minWidth: '1.5rem' }}>
                  {i + 1}.
                </BodyShort>
                <VStack style={{ flex: 1 }}>
                  <BodyShort size="small" weight="semibold">
                    {scenario?.aktivitetNavn}
                  </BodyShort>
                  <HStack gap="space-8" align="baseline">
                    <BodyShort size="small">{scenario?.scenario ?? nøkkel}</BodyShort>
                    <Detail textColor="subtle">{scenario?.person}</Detail>
                  </HStack>
                </VStack>
                <Button
                  size="xsmall"
                  variant="tertiary"
                  icon={<ArrowUpIcon title={`Flytt ${scenario?.scenario} opp`} />}
                  disabled={i === 0}
                  onClick={() => setValgte(flytt(valgte, i, i - 1))}
                />
                <Button
                  size="xsmall"
                  variant="tertiary"
                  icon={<ArrowDownIcon title={`Flytt ${scenario?.scenario} ned`} />}
                  disabled={i === valgte.length - 1}
                  onClick={() => setValgte(flytt(valgte, i, i + 1))}
                />
                <Button
                  size="xsmall"
                  variant="tertiary"
                  icon={<XMarkIcon title={`Fjern ${scenario?.scenario}`} />}
                  onClick={() => setValgte(valgte.filter(n => n !== nøkkel))}
                />
              </HStack>
            )
          })}
        </VStack>
      )}
      <Form method="get">
        {valgte.map(nøkkel => (
          <input key={nøkkel} type="hidden" name="scenario" value={nøkkel} />
        ))}
        <HStack gap="space-8" align="end">
          <Select label="Åpne som" size="small" name="til" value={til} onChange={e => setTil(e.target.value)}>
            {Object.entries(mål).map(([verdi, tekst]) => (
              <option key={verdi} value={verdi}>
                {tekst}
              </option>
            ))}
          </Select>
          <Button type="submit" size="small" disabled={valgte.length === 0}>
            Åpne valgte
          </Button>
          {valgte.length > 0 && (
            <Button type="button" size="small" variant="tertiary" onClick={() => setValgte([])}>
              Tøm
            </Button>
          )}
        </HStack>
      </Form>
    </VStack>
  )
}

function MockBehandlingScenarioer({
  behandling,
  navn,
  aktiviteter,
  valgte,
  leggTil,
  kanLeggeTil,
}: MockBehandling & { valgte: string[]; leggTil: (nøkkel: string) => void; kanLeggeTil: boolean }) {
  return (
    <VStack gap="space-16">
      <VStack>
        <Heading size="medium" level="2">
          {navn}
        </Heading>
        <Detail textColor="subtle">{behandling}</Detail>
      </VStack>
      {aktiviteter.map(({ aktivitet, navn: aktivitetsnavn, scenarioer }) => (
        <VStack key={aktivitet} gap="space-8">
          <VStack>
            <Heading size="small" level="3">
              {aktivitetsnavn}
            </Heading>
            <Detail textColor="subtle">{aktivitet}</Detail>
          </VStack>
          {scenarioer.length === 0 ? (
            <BodyShort size="small" textColor="subtle">
              Ingen scenarioer ennå. Legg til <code>{aktivitet}.mock.ts</code> i aktivitetsmappen.
            </BodyShort>
          ) : (
            <Table size="small" zebraStripes>
              <Table.Header>
                <Table.Row>
                  <Table.HeaderCell scope="col">Scenario</Table.HeaderCell>
                  <Table.HeaderCell scope="col">Person</Table.HeaderCell>
                  <Table.HeaderCell scope="col">Beskrivelse</Table.HeaderCell>
                  <Table.HeaderCell scope="col">Vurdering</Table.HeaderCell>
                  <Table.HeaderCell scope="col">
                    <span className="aksel-sr-only">Legg til</span>
                  </Table.HeaderCell>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {scenarioer.map(scenario => (
                  <Table.Row key={scenario.nøkkel}>
                    <Table.HeaderCell scope="row">
                      <Link as={RouterLink} to={scenario.url}>
                        {scenario.scenario}
                      </Link>
                    </Table.HeaderCell>
                    <Table.DataCell>{scenario.person}</Table.DataCell>
                    <Table.DataCell>
                      <BodyShort size="small">{scenario.beskrivelse ?? '–'}</BodyShort>
                    </Table.DataCell>
                    <Table.DataCell>
                      {scenario.ferdigVurdert ? (
                        <Tag size="xsmall" data-color="success">
                          Ferdig vurdert
                        </Tag>
                      ) : (
                        '–'
                      )}
                    </Table.DataCell>
                    <Table.DataCell>
                      <Button
                        size="xsmall"
                        variant="secondary"
                        icon={<PlusIcon title={`Legg til ${aktivitetsnavn} – ${scenario.scenario}`} />}
                        disabled={!kanLeggeTil || valgte.includes(scenario.nøkkel)}
                        onClick={() => leggTil(scenario.nøkkel)}
                      />
                    </Table.DataCell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table>
          )}
        </VStack>
      ))}
    </VStack>
  )
}

export default function MockScenarioer({
  behandlinger,
  mål,
  feil,
}: {
  behandlinger: MockBehandling[]
  mål: Record<string, string>
  feil: string | null
}) {
  const [searchParams] = useSearchParams()
  const [valgte, setValgte] = useState(() => {
    const valgt = searchParams.getAll('valgt')
    return valgt.length > 0 ? valgt : searchParams.getAll('scenario')
  })
  const [til, setTil] = useState(() => searchParams.get('til') ?? 'behandling')

  useEffect(() => {
    window.history.replaceState(window.history.state, '', listeUrl(valgte, til))
  }, [valgte, til])

  const scenarioer = useMemo(
    () =>
      new Map(
        behandlinger.flatMap(({ behandling, navn: behandlingNavn, aktiviteter }) =>
          aktiviteter.flatMap(({ navn: aktivitetNavn, scenarioer }) =>
            scenarioer.map(s => [
              s.nøkkel,
              { nøkkel: s.nøkkel, scenario: s.scenario, person: s.person, behandling, behandlingNavn, aktivitetNavn },
            ]),
          ),
        ),
      ),
    [behandlinger],
  )
  const valgtBehandling = valgte.length > 0 ? scenarioer.get(valgte[0])?.behandling : null

  return (
    <VStack gap="space-16">
      <VStack gap="space-8">
        <Heading size="large" level="1">
          Mock-scenarioer
        </Heading>
        <BodyLong>
          Testdata fra <code>*.mock.ts</code> i hver aktivitet, gruppert per behandling. Legg scenarioer fra én
          behandling til i listen, sorter dem og åpne dem som én behandling. Ferdig vurderte aktiviteter blir fullført,
          og den første av de andre blir aktiv.
        </BodyLong>
        {feil && <Alert variant="error">{feil}</Alert>}
      </VStack>
      <AktivitetSplitLayout
        venstreLabel="Scenarioer"
        hoyreLabel="Valgte scenarioer"
        standardAndel={65}
        minAndel={40}
        maxAndel={80}
        venstre={
          <VStack gap="space-32" className={styles.panel}>
            {behandlinger.map(behandling => (
              <MockBehandlingScenarioer
                key={behandling.behandling}
                {...behandling}
                valgte={valgte}
                leggTil={nøkkel => setValgte([...valgte, nøkkel])}
                kanLeggeTil={!valgtBehandling || valgtBehandling === behandling.behandling}
              />
            ))}
          </VStack>
        }
        hoyre={
          <ValgteScenarioer
            valgte={valgte}
            setValgte={setValgte}
            til={til}
            setTil={setTil}
            scenarioer={scenarioer}
            mål={mål}
          />
        }
      />
    </VStack>
  )
}
