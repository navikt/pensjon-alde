import { describe, expect, it, vi } from 'vitest'
import { tilRadValg } from './rad-valg'

describe('tilRadValg', () => {
  it('skrur av radvalg når det ikke finnes noen endringshåndterer', () => {
    expect(tilRadValg({ valgteRader: ['2020'] })).toBeUndefined()
  })

  it('gir kontrollert flervalg med de valgte radene', () => {
    const onValgteRaderChange = vi.fn()

    const valg = tilRadValg({ valgteRader: ['2020', '2021'], onValgteRaderChange })

    expect(valg).toEqual({
      mode: 'multiple',
      selectedRowIds: ['2020', '2021'],
      onSelectedRowIdsChange: onValgteRaderChange,
    })
  })

  it('bruker tom liste når ingen rader er valgt', () => {
    expect(tilRadValg({ onValgteRaderChange: vi.fn() })?.selectedRowIds).toEqual([])
  })
})
