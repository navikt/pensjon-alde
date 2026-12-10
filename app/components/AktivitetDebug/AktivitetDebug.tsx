import { ArrowDownIcon, ArrowUpIcon, ClockDashedIcon, InboxDownIcon, TestFlaskIcon } from '@navikt/aksel-icons'
import { BodyShort, Box, Detail, Link, Tabs, Tag, VStack } from '@navikt/ds-react'
import clsx from 'clsx'
import { useEffect, useState } from 'react'
import { Link as RouterLink, useFetcher } from 'react-router'
import type { loader } from '~/routes/api/aktivitet-debug'
import style from './aktivitet-debug.module.css'

interface IAktivitetDebugProps {
  behandlingId: string | number
  aktivitetId: string | number
}

export const AktivitetDebug: React.FC<IAktivitetDebugProps> = ({ behandlingId, aktivitetId }) => {
  const [isOpen, setIsOpen] = useState(false)
  const fetcher = useFetcher<typeof loader>()
  const input = fetcher.data?.grunnlag
  const vurdering = fetcher.data?.vurdering
  const scenarioer = fetcher.data?.scenarioer

  const toggle = () => {
    if (!isOpen) fetcher.load(`/api/behandling/${behandlingId}/aktivitet/${aktivitetId}/debug`)
    setIsOpen(!isOpen)
  }

  // Close debug panel on escape key
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isOpen) {
        setIsOpen(false)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen])

  const formatData = (data: unknown) => {
    if (fetcher.state !== 'idle') {
      return 'Laster...'
    }
    if (data === null || data === undefined) {
      return 'Ingen data'
    }

    try {
      return JSON.stringify(data, null, 2)
    } catch (error) {
      return `Error formatting data: ${String(error)}`
    }
  }

  return (
    <div className={style.debugPanel}>
      <div className={clsx(style.container, { [style.open]: isOpen, [style.closed]: !isOpen })}>
        <button
          type="button"
          className={style.button}
          onClick={toggle}
          aria-label={isOpen ? 'Close debug panel' : 'Open debug panel'}
          aria-expanded={isOpen}
        >
          {isOpen ? <ArrowDownIcon aria-hidden /> : <ArrowUpIcon aria-hidden />}
          Debug
        </button>

        {isOpen && (
          <Box background="danger-soft" borderWidth="4 0" borderColor="danger" className={style.tabsContainer}>
            <Tabs defaultValue="grunnlag">
              <Tabs.List>
                <Tabs.Tab value="grunnlag" label="Aktivitet grunnlag" icon={<ClockDashedIcon aria-hidden />} />
                <Tabs.Tab value="vurdering" label="Aktivitet vurdering" icon={<InboxDownIcon aria-hidden />} />
                {scenarioer && (
                  <Tabs.Tab value="scenarioer" label="Mock-scenarioer" icon={<TestFlaskIcon aria-hidden />} />
                )}
              </Tabs.List>
              <Tabs.Panel value="grunnlag" className={style.tabPanel}>
                <Box padding="space-16">
                  <pre>{formatData(input)}</pre>
                </Box>
              </Tabs.Panel>
              <Tabs.Panel value="vurdering" className={style.tabPanel}>
                <Box padding="space-16">
                  <pre>{formatData(vurdering)}</pre>
                </Box>
              </Tabs.Panel>
              {scenarioer && (
                <Tabs.Panel value="scenarioer" className={style.tabPanel}>
                  <Box padding="space-16">
                    {scenarioer.length === 0 ? (
                      <BodyShort>Ingen mock-scenarioer for denne aktiviteten.</BodyShort>
                    ) : (
                      <VStack gap="space-12" as="ul">
                        {scenarioer.map(scenario => (
                          <VStack as="li" key={scenario.scenario} gap="space-2">
                            <BodyShort>
                              <Link as={RouterLink} to={scenario.url} onClick={() => setIsOpen(false)}>
                                {scenario.scenario}
                              </Link>{' '}
                              {String(scenario.aktivitetId) === String(aktivitetId) && (
                                <Tag size="xsmall" variant="info">
                                  Aktiv
                                </Tag>
                              )}
                            </BodyShort>
                            {scenario.beskrivelse && <Detail>{scenario.beskrivelse}</Detail>}
                            <Detail textColor="subtle">{scenario.url}</Detail>
                          </VStack>
                        ))}
                      </VStack>
                    )}
                  </Box>
                </Tabs.Panel>
              )}
            </Tabs>
          </Box>
        )}
      </div>
    </div>
  )
}
