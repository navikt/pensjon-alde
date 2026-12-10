import type { Kodetermer } from '~/api/kodeverk-api/kodeverk'
import { tilEgennavn } from '~/utils/tekst'

export type Landnavn = (landkode: string | null | undefined) => string | null

const FORKORTELSER = ['USA', 'DDR', 'SSSR']

export function lagLandnavn(landkoder: Kodetermer | null): Landnavn {
  const navn = new Map(
    Object.entries(landkoder ?? {}).map(([kode, term]) => [kode, tilEgennavn(term, { forkortelser: FORKORTELSER })]),
  )

  return landkode => {
    if (!landkode) return null
    return navn.get(landkode) ?? navn.get(landkode.replace(/_V\d+$/, '')) ?? landkode
  }
}
