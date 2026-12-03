/**
 * Typene en aktivitet får fra PEN: `GET .../grunnlagsdata` og `GET .../vurdering`.
 *
 * Definer én slik per aktivitet og bruk den både i loaderen (`createAktivitetApi<MinAktivitet>(...)`)
 * og i mockene (`{ ... } satisfies AktivitetMocks<MinAktivitet>`), slik at de ikke kan gli fra hverandre.
 */
export interface AktivitetTyper<G = unknown, V = unknown> {
  grunnlag: G
  vurdering: V
}
