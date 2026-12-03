import { useCallback } from "react"
import { useDerivedValue } from "../../../hooks/useDerivedValue"
import { useTickScroll } from "../../../hooks/useTickScroll"
import { useControlEditor } from "./useControlEditor"

export function useControlValueEvents() {
  const { bufferedTickRange } = useTickScroll()
  const controlEditor = useControlEditor()

  return useDerivedValue(
    controlEditor.observeItems,
    useCallback(
      () => controlEditor.getItemsInRangeWithPrevious(bufferedTickRange),
      [controlEditor, bufferedTickRange],
    ),
  )
}
