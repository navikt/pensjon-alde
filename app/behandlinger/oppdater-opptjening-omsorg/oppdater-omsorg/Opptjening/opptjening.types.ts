import type {
  OmsorgGrunnlagDTO,
  OmsorgTilSlettingDTO,
} from '~/behandlinger/oppdater-opptjening-omsorg/oppdater-omsorg/Omsorg/omsorg.types'
import type { AktivitetTyper } from '~/types/aktivitet-typer'

export type {
  OmsorgGrunnlagDTO,
  OmsorgTilSlettingDTO,
} from '~/behandlinger/oppdater-opptjening-omsorg/oppdater-omsorg/Omsorg/omsorg.types'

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

export type OppdaterPgiSakValg = {
  sakId: number
  sakType?: string | null
  sakStatus?: string | null
}

export type OppdaterOpptjeningGrunnlag = {
  saker?: OppdaterPgiSakValg[]
  opptjeningsGrunnlagDto?: {
    fnr: string | null
    omsorgListe?: OmsorgGrunnlagDTO[]
  }
  opptjeningstyper?: { type?: string | null; beskrivelse?: string | null }[] | null
}

export type OppdaterOpptjeningVurdering = {
  sakId?: number
  fnr?: string
  omsorgTilSletting?: OmsorgTilSlettingDTO[]
}

export type OppdaterOmsorgAktivitet = AktivitetTyper<OppdaterOpptjeningGrunnlag, OppdaterOpptjeningVurdering>

export type ActionErrors = { _form?: string; _server?: string[] }

export type Endringstype = 'OPPRETT' | 'OPPDATER' | 'SLETT'
