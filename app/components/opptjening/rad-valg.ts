import type { DataGrid } from '@navikt/ds-react/PREVIEW'

/**
 * Valgfri, kontrollert radvalg (avkrysning) for opptjeningstabellene.
 *
 * Tilstanden eies av forelderen, slik at flere visninger av samme tabell
 * (f.eks. i hovedvinduet og i et popup-vindu) viser de samme valgte radene.
 */
export interface RadValgProps {
  valgteRader?: string[]
  onValgteRaderChange?: (radIder: string[]) => void
}

/** Lager `selection`-props til DataGrid. Uten `onValgteRaderChange` er radvalg skrudd av. */
export function tilRadValg<T>({ valgteRader, onValgteRaderChange }: RadValgProps): DataGrid.Selection<T> | undefined {
  if (!onValgteRaderChange) return undefined
  return {
    mode: 'multiple',
    selectedRowIds: valgteRader ?? [],
    onSelectedRowIdsChange: onValgteRaderChange,
  }
}
