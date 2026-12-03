import styled from "@emotion/styled"
import React, { type FC, useCallback } from "react"
import { usePianoRoll } from "../../../piano-roll/hooks/usePianoRoll"
import { useChangeNotesVelocity } from "../../hooks/useChangeNotesVelocity"
import { GraphAxis } from "../LineGraph/GraphAxis"
import { VelocityControlCanvas } from "./VelocityControlCanvas"

export interface PianoVelocityControlProps {
  width: number
  height: number
  axisWidth: number
}

const AXIS_VALUES = [20, 40, 60, 80, 100, 120]
const AXIS_MARKERS = [1, 127]
const MAX_VELOCITY = 127

const Parent = styled.div`
  display: flex;
  position: absolute;
  top: 0;
  left: 0;
`

const PianoVelocityControl: FC<PianoVelocityControlProps> = ({
  width,
  height,
  axisWidth,
}: PianoVelocityControlProps) => {
  const { getSelectedNoteIds } = usePianoRoll()
  const changeNotesVelocity = useChangeNotesVelocity()

  const onClick = useCallback(
    (velocity: number) => {
      const selectedNoteIds = getSelectedNoteIds()
      if (selectedNoteIds.length === 0) {
        return
      }
      changeNotesVelocity(selectedNoteIds, velocity)
    },
    [changeNotesVelocity, getSelectedNoteIds],
  )

  return (
    <Parent>
      <GraphAxis
        width={axisWidth}
        height={height}
        values={AXIS_VALUES}
        markers={AXIS_MARKERS}
        maxValue={MAX_VELOCITY}
        onClick={onClick}
      />
      <VelocityControlCanvas width={width} height={height} />
    </Parent>
  )
}

export default React.memo(PianoVelocityControl)
