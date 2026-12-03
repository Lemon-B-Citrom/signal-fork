import { useCallback } from "react"
import { useDerivedValue } from "../../../hooks/useDerivedValue"
import { useTickScroll } from "../../../hooks/useTickScroll"
import { useVelocityEditor } from "./useVelocityEditor"

export function useVelocityItems() {
  const { bufferedTickRange } = useTickScroll()
  const velocityEditor = useVelocityEditor()

  return useDerivedValue(
    velocityEditor.observeItems,
    useCallback(
      () => velocityEditor.getNotesStartingInRange(bufferedTickRange),
      [velocityEditor, bufferedTickRange],
    ),
  )
}
