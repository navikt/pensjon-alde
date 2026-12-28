// TODO: Fjern når PEN sender objekter
export function fraJson(verdi: unknown): unknown {
  if (typeof verdi !== 'string') return verdi ?? null
  return verdi === '' ? null : JSON.parse(verdi)
}
