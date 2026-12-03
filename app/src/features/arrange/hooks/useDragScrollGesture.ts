import { Point } from "@signal-app/geometry"
import { useCallback } from "react"
import type { MouseDownHandler } from "../../../gesture/MouseGesture"
import { observeDrag } from "../../../helpers/observeDrag"
import { useTickScroll } from "../../../hooks/useTickScroll"
import { useTrackScroll } from "./useTrackScroll"

export const useDragScrollGesture = (): MouseDownHandler<
  [],
  React.MouseEvent
> => {
  const { getScrollTop, setScrollTop } = useTrackScroll()
  const { getScrollLeft, setScrollLeftInPixels, setAutoScroll } =
    useTickScroll()

  const setScrollLeft = useCallback(
    (v: number) => {
      setScrollLeftInPixels(v)
      setAutoScroll(false)
    },
    [setScrollLeftInPixels, setAutoScroll],
  )

  return useCallback(
    (e) => {
      function createPoint(e: MouseEvent) {
        return { x: e.clientX, y: e.clientY }
      }
      const startPos = createPoint(e.nativeEvent)
      const startScrollLeft = getScrollLeft()
      const startScrollTop = getScrollTop()

      observeDrag({
        onMouseMove(e) {
          const pos = createPoint(e)
          const delta = Point.sub(pos, startPos)
          if (delta.x !== 0) {
            setScrollLeft(Math.max(0, startScrollLeft - delta.x))
          }
          if (delta.y !== 0) {
            setScrollTop(Math.max(0, startScrollTop - delta.y))
          }
        },
      })
    },
    [getScrollLeft, getScrollTop, setScrollLeft, setScrollTop],
  )
}
