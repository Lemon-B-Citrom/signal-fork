import { useCallback } from "react"
import type { MouseDownHandler } from "../../../gesture/MouseGesture"
import { observeDrag } from "../../../helpers/observeDrag"
import { useHistory } from "../../../hooks/useHistory"
import type { VelocityTransform } from "../entities/VelocityTransform"
import { useSetNotesVelocity } from "../hooks/useChangeNotesVelocity"
import { useVelocityEditor } from "../hooks/useVelocityEditor"

export const useDragVelocityGesture = (
  velocityTransform: VelocityTransform,
): MouseDownHandler<[number]> => {
  const setNotesVelocity = useSetNotesVelocity()
  const { pushHistory } = useHistory()
  const velocityEditor = useVelocityEditor()

  return useCallback(
    (e: MouseEvent, noteId: number) => {
      const startY = e.clientY - e.offsetY
      const calcValue = (e: MouseEvent) => {
        const offsetY = e.clientY - startY
        return velocityTransform.getVelocity(offsetY)
      }

      let historyPushed = false
      const applyValue = (value: number) => {
        if (!historyPushed) {
          const current = velocityEditor.getNotesByIds([noteId])[0]?.velocity
          if (current === value) {
            // Keep the default in sync with the bar, but do not create a
            // history entry for an unchanged click.
            setNotesVelocity([noteId], value)
            return
          }
          pushHistory()
          historyPushed = true
        }
        setNotesVelocity([noteId], value)
      }

      e.stopPropagation()
      applyValue(calcValue(e))

      observeDrag({
        onMouseMove: (e) => applyValue(calcValue(e)),
      })
    },
    [pushHistory, setNotesVelocity, velocityEditor, velocityTransform],
  )
}
