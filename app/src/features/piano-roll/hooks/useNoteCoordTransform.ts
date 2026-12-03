import type { Point } from "@signal-app/geometry"
import { useCallback, useMemo } from "react"
import { NoteCoordTransform } from "../entities/NoteCoordTransform"
import { useKeyScroll } from "./useKeyScroll"
import { usePianoRollTickScroll } from "./usePianoRoll"

export function useNoteCoordTransform() {
  return {
    get transform() {
      const { transform: tickTransform } = usePianoRollTickScroll()
      const { transform: keyTransform } = useKeyScroll()
      return useMemo(
        () => new NoteCoordTransform(tickTransform, keyTransform),
        [tickTransform, keyTransform],
      )
    },
    get scrollBy() {
      const { setScrollLeftInPixels } = usePianoRollTickScroll()
      const { setScrollTopInPixels } = useKeyScroll()
      return useCallback(
        (dx: number, dy: number) => {
          if (dx !== 0) {
            setScrollLeftInPixels((prev) => prev - dx)
          }
          if (dy !== 0) {
            setScrollTopInPixels((prev) => prev - dy)
          }
        },
        [setScrollLeftInPixels, setScrollTopInPixels],
      )
    },
    // convert mouse position to the local coordinate on the canvas
    get getLocal() {
      const { getScrollLeft } = usePianoRollTickScroll()
      const { getScrollTop } = useKeyScroll()
      return useCallback(
        (e: { offsetX: number; offsetY: number }): Point => ({
          x: e.offsetX + getScrollLeft(),
          y: e.offsetY + getScrollTop(),
        }),
        [getScrollLeft, getScrollTop],
      )
    },
  }
}
