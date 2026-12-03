import styled from "@emotion/styled"
import { Positioned } from "@signal-app/ui"
import { type FC, memo, useMemo } from "react"
import { useTickScroll } from "../../../hooks/useTickScroll"
import { useProgramChangeEvents } from "../hooks/useEventView"
import { InstrumentMark } from "./InstrumentMark"

export interface InstrumentLaneProps {
  width: number
}

const Container = styled.div`
  position: absolute;
  top: 0.25rem;
  left: 0;
  height: 2.5rem;
  overflow: hidden;
  pointer-events: none;
`

export const InstrumentLane: FC<InstrumentLaneProps> = memo(({ width }) => {
  const { scrollLeft, transform } = useTickScroll()
  const programChangeEvents = useProgramChangeEvents()

  const style = useMemo(
    () => ({
      width,
    }),
    [width],
  )

  const translateStyle = useMemo(
    () => ({
      transform: `translateX(${-scrollLeft}px)`,
    }),
    [scrollLeft],
  )

  return (
    <Container style={style}>
      <Positioned style={translateStyle}>
        {programChangeEvents.map((e) => (
          <InstrumentMark key={e.id} event={e} transform={transform} />
        ))}
      </Positioned>
    </Container>
  )
})
