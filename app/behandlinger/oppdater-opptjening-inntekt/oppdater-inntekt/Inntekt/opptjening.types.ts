export type OpptjeningTypeKode = {
  type: string
  beskrivelse: string
}

export type OpptjeningstyperKategori = {
  typer: OpptjeningTypeKode[]
  subTyper: OpptjeningTypeKode[]
}

export type OpptjeningstyperResponse = {
  omsorg: OpptjeningstyperKategori
}

export type VurderingResponse = {
  vurdering: string | null
  vurdertTidspunkt?: string | null
  vurdertAvBrukerId?: string | null
  vurdertAvBrukerNavn?: string | null
}

export type ActionErrors = { _form?: string; _server?: string[] }

export type Endringstype = 'OPPRETT' | 'OPPDATER' | 'SLETT'
