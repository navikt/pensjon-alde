import { Button, Detail, Heading, HStack, InlineMessage, Modal, Table, Tag, VStack } from '@navikt/ds-react'
import type { ReactNode } from 'react'
import type { Landnavn } from '../grunnlag/landnavn'
import { lagMedlTerm, type MedlKodeverk } from '../grunnlag/medl-kodeverk'
import type { ArMndDager } from '../types'
import {
  dato,
  formatAvvik,
  type Kildedato,
  type Opptjeningsstatus,
  type PeriodeBegrunnelse,
  type Rad,
  samletStatus,
} from './periode-begrunnelse'

const kroner = new Intl.NumberFormat('nb-NO', { maximumFractionDigits: 0 })
const tall = (verdi: number | null) => (verdi == null ? '–' : kroner.format(verdi))
const jaNei = (verdi: boolean | null) => (verdi == null ? '–' : verdi ? 'Ja' : 'Nei')

const ADRESSETYPE: Record<string, string> = {
  vegadresse: 'Vegadresse',
  matrikkeladresse: 'Matrikkel',
  ukjentBosted: 'Ukjent bosted',
  utenlandskAdresse: 'Utenlandsk',
  utenlandskAdresseIFrittFormat: 'Utenlandsk (fritt)',
  postadresseIFrittFormat: 'Postadresse (fritt)',
  postboksadresse: 'Postboks',
}

const OPPTJENING: Record<Opptjeningsstatus, { variant: 'success' | 'info' | 'warning' | 'neutral'; tekst: string }> = {
  INNTEKT: { variant: 'success', tekst: 'Inntekt' },
  OMSORG: { variant: 'info', tekst: 'Omsorg' },
  INGEN: { variant: 'warning', tekst: 'Ingen' },
  IKKE_FASTSATT: { variant: 'neutral', tekst: 'Ikke fastsatt' },
}

/* ---------- Knapp i tabellen ---------- */

/** «N avvik» eller «OK». Åpner dialogen med grunnlaget for perioden. */
export function BegrunnelseKnapp({ begrunnelse: b, onÅpne }: { begrunnelse: PeriodeBegrunnelse; onÅpne: () => void }) {
  const avvik = b.funn.filter(f => f.status === 'warning').length
  const status = samletStatus(b.funn)
  const fastsatt = b.opptjening.filter(a => a.status !== 'IKKE_FASTSATT')
  const sammendrag = [
    b.dekning && `Adresse ${Math.floor((b.dekning.dekket / b.dekning.dager) * 100)} %`,
    fastsatt.length > 0 &&
      `opptjening ${fastsatt.filter(a => a.status === 'INNTEKT' || a.status === 'OMSORG').length}/${fastsatt.length} år`,
    b.medlemskap.length > 0 && `MEDL ${b.medlemskap.length}`,
    b.utenlandsopphold.length > 0 && `søknad ${b.utenlandsopphold.length}`,
  ]
    .filter(Boolean)
    .join(', ')

  return (
    <Button
      type="button"
      size="xsmall"
      variant="secondary"
      data-color={avvik > 0 ? 'warning' : 'success'}
      data-begrunnelse-status={status}
      aria-haspopup="dialog"
      title={`Vis grunnlaget for perioden${sammendrag ? `: ${sammendrag}` : ''}`}
      onClick={onÅpne}
    >
      {avvik > 0 ? `${avvik} avvik` : 'OK'}
    </Button>
  )
}

/* ---------- Dialogen ---------- */

/** Rader utenfor perioden vises med grå bakgrunn for sammenhengen */
const UTENFOR_STIL = { background: 'var(--ax-bg-neutral-soft)', color: 'var(--ax-text-neutral-subtle)' }

const iPerioden = <T,>(rader: T[]): Rad<T>[] => rader.map(verdi => ({ verdi, plassering: 'I' }))

interface Kolonne<T> {
  tittel: string
  celle: (rad: T) => ReactNode
}

function Seksjon<T>({
  tittel,
  rader,
  kolonner,
  nøkkel,
  tom,
  ekstra,
}: {
  tittel: string
  rader: Rad<T>[]
  kolonner: Kolonne<T>[]
  nøkkel: (rad: T, indeks: number) => string
  tom: string
  ekstra?: ReactNode
}) {
  return (
    <VStack gap="space-4">
      <HStack gap="space-8" align="baseline">
        <Heading size="xsmall" level="3">
          {tittel}
        </Heading>
        {ekstra && <Detail textColor="subtle">{ekstra}</Detail>}
      </HStack>
      {!rader.some(r => r.plassering === 'I') && <Detail textColor="subtle">{tom}</Detail>}
      {rader.length > 0 && (
        <Table size="small">
          <Table.Header>
            <Table.Row>
              {kolonner.map(k => (
                <Table.HeaderCell key={k.tittel} scope="col">
                  {k.tittel}
                </Table.HeaderCell>
              ))}
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {rader.map(({ verdi, plassering }, i) => (
              <Table.Row
                key={nøkkel(verdi, i)}
                data-plassering={plassering}
                style={plassering === 'I' ? undefined : UTENFOR_STIL}
                title={plassering === 'FØR' ? 'Før perioden' : plassering === 'ETTER' ? 'Etter perioden' : undefined}
              >
                {kolonner.map(k => (
                  <Table.DataCell key={k.tittel}>{k.celle(verdi)}</Table.DataCell>
                ))}
              </Table.Row>
            ))}
          </Table.Body>
        </Table>
      )}
    </VStack>
  )
}

interface Datorad extends Kildedato {
  side: 'Fom' | 'Tom'
  avvikDager: number | null
}

function datorader(b: PeriodeBegrunnelse): Datorad[] {
  return (['fom', 'tom'] as const).flatMap(side => {
    const f = b[side]
    const navn = side === 'fom' ? 'Fom' : 'Tom'
    if (f.treff.length > 0) return f.treff.map(t => ({ ...t, side: navn, avvikDager: 0 }))
    if (f.nærmeste) return [{ ...f.nærmeste, side: navn }]
    return []
  })
}

export function PeriodeBegrunnelseModal({
  begrunnelse: b,
  lengde,
  landnavn,
  medlKodeverk,
  onClose,
}: {
  begrunnelse: PeriodeBegrunnelse | null
  lengde: ArMndDager | null
  landnavn: Landnavn
  medlKodeverk: MedlKodeverk
  onClose: () => void
}) {
  const medlTerm = lagMedlTerm(medlKodeverk)

  return (
    <Modal
      open={!!b}
      onClose={onClose}
      width={1000}
      closeOnBackdropClick
      header={{ heading: b ? `${dato(b.fom.dato)} – ${dato(b.tom.dato)}` : 'Trygdetid i Norge' }}
    >
      {b && (
        <Modal.Body>
          <VStack gap="space-20">
            <Detail textColor="subtle">
              {[
                b.opphold ? `Opphold i Norge ${b.opphold.nummer}` : 'Utenfor opphold i Norge',
                lengde && `${lengde.ar} år ${lengde.mnd} mnd ${lengde.dager} d`,
                'Grå rader: utenfor perioden',
              ]
                .filter(Boolean)
                .join(' · ')}
            </Detail>

            <VStack gap="space-4">
              {b.funn.map(f => (
                <InlineMessage key={f.tekst} status={f.status} size="small">
                  {f.tekst}
                </InlineMessage>
              ))}
            </VStack>

            <Seksjon
              tittel="Datoer"
              rader={iPerioden(datorader(b))}
              nøkkel={(r, i) => `${r.side}-${r.kilde}-${i}`}
              tom="Ingen kilder"
              kolonner={[
                { tittel: '', celle: r => r.side },
                { tittel: 'Dato', celle: r => dato(r.side === 'Fom' ? b.fom.dato : b.tom.dato) },
                {
                  tittel: 'Kilde',
                  celle: r => (
                    <HStack gap="space-4" align="center" wrap={false}>
                      {r.kilde}
                      {r.anbefalt && (
                        <Tag size="xsmall" variant="info">
                          Anbefalt
                        </Tag>
                      )}
                    </HStack>
                  ),
                },
                { tittel: 'Detalj', celle: r => r.detalj ?? '–' },
                { tittel: 'Kildedato', celle: r => dato(r.kildedato ?? r.dato) },
                {
                  tittel: 'Avvik',
                  celle: r =>
                    r.avvikDager ? (
                      <Tag size="xsmall" variant="warning">
                        {formatAvvik(r.avvikDager)}
                      </Tag>
                    ) : (
                      '='
                    ),
                },
              ]}
            />

            <Seksjon
              tittel="Bostedsadresser"
              ekstra={
                b.dekning &&
                `${b.dekning.dekket}/${b.dekning.dager} d norsk${b.dekning.hull.length ? ` · hull ${b.dekning.hull.map(h => `${dato(h.fom)}–${dato(h.tom)}`).join(', ')}` : ''}`
              }
              rader={b.kontekst.adresser}
              nøkkel={a => a.id}
              tom={b.harAdressehistorikk ? 'Ingen i perioden' : 'Ingen adressehistorikk'}
              kolonner={[
                { tittel: 'Adresse', celle: a => a.adresse },
                { tittel: 'Type', celle: a => ADRESSETYPE[a.type] ?? a.type },
                {
                  tittel: 'Land',
                  celle: a =>
                    a.norsk ? (
                      landnavn('NOR')
                    ) : (
                      <Tag size="xsmall" variant="warning">
                        {landnavn(a.landkode) ?? '?'}
                      </Tag>
                    ),
                },
                { tittel: 'Flyttedato', celle: a => dato(a.angittFlyttedato) },
                { tittel: 'Gyldig fra', celle: a => dato(a.gyldigFraOgMed) },
                { tittel: 'Gyldig til', celle: a => dato(a.gyldigTilOgMed) },
              ]}
            />

            <Seksjon
              tittel="Inn- og utflytting"
              rader={b.kontekst.flyttinger}
              nøkkel={(f, i) => `${f.type}-${f.dato}-${i}`}
              tom="Ingen i perioden"
              kolonner={[
                { tittel: 'Type', celle: f => (f.type === 'INN' ? 'Inn' : 'Ut') },
                { tittel: 'Land', celle: f => landnavn(f.land) ?? '–' },
                { tittel: 'Utflyttingsdato', celle: f => dato(f.utflyttingsdato) },
                { tittel: 'Gyldighetstidspunkt', celle: f => dato(f.gyldighetstidspunkt) },
                { tittel: 'Ajourhold', celle: f => dato(f.ajourholdstidspunkt) },
              ]}
            />

            <Seksjon
              tittel="MEDL"
              rader={b.kontekst.medlemskap}
              nøkkel={m => String(m.periodeId)}
              tom="Ingen i perioden"
              kolonner={[
                { tittel: 'Fom', celle: m => dato(m.fom) },
                { tittel: 'Tom', celle: m => dato(m.tom) },
                { tittel: 'Medlem', celle: m => jaNei(m.medlem) },
                { tittel: 'Dekning', celle: m => medlTerm('DekningMedl', m.dekning) ?? '–' },
                { tittel: 'Lovvalg', celle: m => landnavn(m.lovvalgsland) ?? '–' },
                { tittel: 'Grunnlag', celle: m => medlTerm('GrunnlagMedl', m.grunnlag) ?? '–' },
                { tittel: 'Status', celle: m => medlTerm('PeriodestatusMedl', m.status) ?? '–' },
                { tittel: 'Kilde', celle: m => medlTerm('KildesystemMedl', m.kildesystem) ?? '–' },
              ]}
            />

            <Seksjon
              tittel="Utenlandsopphold i søknaden"
              rader={b.kontekst.utenlandsopphold}
              nøkkel={(o, i) => String(o.utenlandsoppholdId ?? i)}
              tom="Ingen i perioden"
              kolonner={[
                { tittel: 'Land', celle: o => landnavn(o.land) ?? '–' },
                { tittel: 'Fom', celle: o => dato(o.fom) },
                { tittel: 'Tom', celle: o => dato(o.tom) },
                { tittel: 'Bodd', celle: o => jaNei(o.bodd) },
                { tittel: 'Arbeidet', celle: o => jaNei(o.arbeidet) },
                { tittel: 'Pensjonsordning', celle: o => o.pensjonsordning ?? '–' },
              ]}
            />

            <Seksjon
              tittel="Opptjening"
              rader={b.kontekst.opptjening}
              nøkkel={a => String(a.ar)}
              tom="Ingen år i perioden"
              kolonner={[
                { tittel: 'År', celle: a => a.ar },
                { tittel: 'Inntekt', celle: a => tall(a.pensjonsgivendeInntekt) },
                { tittel: 'Poeng', celle: a => a.pensjonspoeng ?? '–' },
                { tittel: 'Omsorg', celle: a => a.omsorgspoeng ?? '–' },
                { tittel: 'EPS omsorg', celle: a => (a.epsOmsorgspoeng ? 'Ja' : '–') },
                {
                  tittel: 'Status',
                  celle: a => (
                    <Tag size="xsmall" variant={OPPTJENING[a.status].variant} data-opptjening={a.status}>
                      {OPPTJENING[a.status].tekst}
                    </Tag>
                  ),
                },
              ]}
            />
          </VStack>
        </Modal.Body>
      )}
      <Modal.Footer>
        <Button type="button" size="small" onClick={onClose}>
          Lukk
        </Button>
      </Modal.Footer>
    </Modal>
  )
}
