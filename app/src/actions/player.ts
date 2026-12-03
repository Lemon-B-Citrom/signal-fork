import { Measure } from "@signal-app/core"
import { useCallback } from "react"
import { usePianoRollTickScroll } from "../features/piano-roll/hooks/usePianoRoll"
import { usePlayer } from "../hooks/usePlayer"
import { useSong } from "../hooks/useSong"

export const useStop = () => {
  const { setScrollLeftInTicks } = usePianoRollTickScroll()
  const { stop, setPosition } = usePlayer()

  return useCallback(() => {
    stop()
    setPosition(0)
    setScrollLeftInTicks(0)
  }, [stop, setPosition, setScrollLeftInTicks])
}

export const useRewindOneBar = () => {
  const { measures, timebase } = useSong()
  const { getScrollLeftTicks, setScrollLeftInTicks } = usePianoRollTickScroll()
  const { getPosition, setPosition } = usePlayer()

  const getPreviousMeasureTick = useCallback(
    (position: number) =>
      Measure.getPreviousMeasureTick(measures, position, timebase),
    [measures, timebase],
  )

  return useCallback(() => {
    const tick = getPreviousMeasureTick(getPosition())
    setPosition(tick)

    // make sure player doesn't move out of sight to the left
    if (tick < getScrollLeftTicks()) {
      setScrollLeftInTicks(tick)
    }
  }, [
    getPreviousMeasureTick,
    getPosition,
    getScrollLeftTicks,
    setPosition,
    setScrollLeftInTicks,
  ])
}

export const useFastForwardOneBar = () => {
  const {
    getTransform,
    getScrollLeft,
    getCanvasWidth,
    setScrollLeftInPixels,
  } = usePianoRollTickScroll()
  const { measures, timebase } = useSong()
  const { getPosition, setPosition } = usePlayer()

  const getNextMeasureTick = useCallback(
    (position: number) =>
      Measure.getNextMeasureTick(measures, position, timebase),
    [measures, timebase],
  )

  return useCallback(() => {
    const tick = getNextMeasureTick(getPosition())
    setPosition(tick)

    // make sure player doesn't move out of sight to the right
    const x = getTransform().getX(tick)
    const canvasWidth = getCanvasWidth()
    const screenX = x - getScrollLeft()
    if (screenX > canvasWidth * 0.7) {
      setScrollLeftInPixels(x - canvasWidth * 0.7)
    }
  }, [
    getNextMeasureTick,
    getPosition,
    getTransform,
    getScrollLeft,
    getCanvasWidth,
    setPosition,
    setScrollLeftInPixels,
  ])
}
