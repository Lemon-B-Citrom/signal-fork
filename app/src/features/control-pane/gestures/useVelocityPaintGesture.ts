import { interpolate } from "@signal-app/core"
import { Point } from "@signal-app/geometry"
import { clampVelocity } from "@signal-app/velocity-editor"
import { useCallback } from "react"
import { usePianoRoll } from "../../../features/piano-roll/hooks/usePianoRoll"
import type { MouseDownHandler } from "../../../gesture/MouseGesture"
import { observeDrag2 } from "../../../helpers/observeDrag"
import { useHistory } from "../../../hooks/useHistory"
import { useTickScroll } from "../../../hooks/useTickScroll"
import { getNotesInTickRange } from "../entities/getNotesInTickRange"
import type { VelocityTransform } from "../entities/VelocityTransform"
import { useVelocityEditor } from "../hooks/useVelocityEditor"

export const useVelocityPaintGesture = (
  velocityTransform: VelocityTransform,
): MouseDownHandler<[], React.MouseEvent> => {
  const { transform, getScrollLeft } = useTickScroll()
  const { getSelectedNoteIds, setNewNoteVelocity } = usePianoRoll()
  const velocityEditor = useVelocityEditor()
  const { pushHistory } = useHistory()

  return useCallback(
    (ev: React.MouseEvent) => {
      const e = ev.nativeEvent
      const selectedNoteIds = getSelectedNoteIds()
      const selectedNoteIdSet = new Set(selectedNoteIds)
      const startPoint = {
        x: e.offsetX + getScrollLeft(),
        y: e.offsetY,
      }
      const startY = e.clientY - e.offsetY

      const calcValue = (e: MouseEvent) => {
        const offsetY = e.clientY - startY
        return velocityTransform.getVelocity(offsetY)
      }

      let lastTick = transform.getTick(startPoint.x)
      let lastValue = calcValue(e)
      let changed = false
      let historyPushed = false

      observeDrag2(e, {
        onMouseMove: (e, delta) => {
          const local = Point.add(startPoint, delta)
          const tick = transform.getTick(local.x)
          const value = calcValue(e)

          const minTick = Math.min(lastTick, tick)
          const maxTick = Math.max(lastTick, tick)
          const targets = getNotesInTickRange(
            velocityEditor,
            minTick,
            maxTick,
            selectedNoteIdSet,
          )
          const getValue = interpolate(
            { tick: lastTick, value: lastValue },
            { tick, value },
          )
          const willChange = targets.some(
            (note) => clampVelocity(getValue(note.tick)) !== note.velocity,
          )

          if (!willChange) {
            lastTick = tick
            lastValue = value
            return
          }

          if (!historyPushed) {
            pushHistory()
            historyPushed = true
          }

          const count = velocityEditor.updateVelocityInRange(
            targets.map((note) => note.id),
            { tick: lastTick, value: lastValue },
            { tick, value },
          )
          if (count > 0) {
            changed = true
          }

          lastTick = tick
          lastValue = value
        },
        onMouseUp: () => {
          if (changed) {
            setNewNoteVelocity(lastValue)
          }
        },
      })
    },
    [
      getScrollLeft,
      velocityEditor,
      getSelectedNoteIds,
      setNewNoteVelocity,
      transform,
      velocityTransform,
      pushHistory,
    ],
  )
}
