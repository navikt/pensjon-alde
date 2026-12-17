import { Box } from '@navikt/ds-react'
import clsx from 'clsx'
import { type CSSProperties, type PointerEvent, type ReactNode, useLayoutEffect, useRef, useState } from 'react'
import styles from './aktivitet-split-layout.module.css'
import { type AndelGrenser, andelFraPeker, hoydeTilBunnen } from './split-andel'

interface AktivitetSplitLayoutProps {
  venstre: ReactNode
  hoyre: ReactNode
  venstreLabel: string
  hoyreLabel: string
  standardAndel?: number
  minAndel?: number
  maxAndel?: number
  minHoyde?: number
  className?: string
}

function useHoydeTilBunnen(ref: React.RefObject<HTMLElement | null>, minHoyde: number) {
  const [hoyde, setHoyde] = useState<number | null>(null)

  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return

    const oppdater = () => {
      const topp = element.getBoundingClientRect().top + window.scrollY
      setHoyde(hoydeTilBunnen(topp, window.innerHeight, minHoyde))
    }

    oppdater()
    const observer = new ResizeObserver(oppdater)
    observer.observe(document.body)
    window.addEventListener('resize', oppdater)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', oppdater)
    }
  }, [ref, minHoyde])

  return hoyde
}

export function AktivitetSplitLayout({
  venstre,
  hoyre,
  venstreLabel,
  hoyreLabel,
  standardAndel = 50,
  minAndel = 25,
  maxAndel = 75,
  minHoyde = 400,
  className,
}: AktivitetSplitLayoutProps) {
  const grenser: AndelGrenser = { min: minAndel, max: maxAndel }

  const splitRef = useRef<HTMLDivElement>(null)
  const [andel, setAndel] = useState(standardAndel)
  const [drar, setDrar] = useState(false)
  const hoyde = useHoydeTilBunnen(splitRef, minHoyde)

  const flyttTil = (klientX: number) => {
    const beholder = splitRef.current?.getBoundingClientRect()
    if (beholder) setAndel(andelFraPeker(klientX, beholder, grenser))
  }

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    setDrar(true)
  }

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (drar) flyttTil(event.clientX)
  }

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    setDrar(false)
  }

  const style = {
    gridTemplateColumns: `minmax(0, ${andel}fr) auto minmax(0, ${100 - andel}fr)`,
    ...(hoyde !== null && { '--split-hoyde': `${hoyde}px` }),
  } as CSSProperties

  return (
    <div className={clsx(styles.beholder, className)}>
      <div ref={splitRef} className={clsx(styles.split, drar && styles.drar)} style={style}>
        <Box as="section" className={styles.panel} aria-label={venstreLabel} tabIndex={0}>
          {venstre}
        </Box>
        {/* biome-ignore lint/a11y/useSemanticElements: <hr> kan ikke flyttes, og Aksel har ingen skillelinje som kan dras */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label={`Endre bredden på ${venstreLabel.toLowerCase()} og ${hoyreLabel.toLowerCase()}`}
          className={styles.skillelinje}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onDoubleClick={() => setAndel(standardAndel)}
        />
        <Box as="section" className={styles.panel} aria-label={hoyreLabel} tabIndex={0}>
          {hoyre}
        </Box>
      </div>
    </div>
  )
}

export default AktivitetSplitLayout
