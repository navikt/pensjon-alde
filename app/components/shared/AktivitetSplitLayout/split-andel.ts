export interface AndelGrenser {
  min: number
  max: number
}

export function begrensAndel(andel: number, { min, max }: AndelGrenser): number {
  return Math.min(max, Math.max(min, Math.round(andel * 10) / 10))
}

export function andelFraPeker(
  klientX: number,
  beholder: { left: number; width: number },
  grenser: AndelGrenser,
): number {
  if (beholder.width <= 0) return grenser.min
  return begrensAndel(((klientX - beholder.left) / beholder.width) * 100, grenser)
}

export function hoydeTilBunnen(toppIDokumentet: number, vindushoyde: number, minHoyde: number): number {
  return Math.max(minHoyde, Math.floor(vindushoyde - toppIDokumentet))
}
