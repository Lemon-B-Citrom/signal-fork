import { type InterpolationPoint, interpolate } from "@signal-app/core"
import { Point } from "@signal-app/geometry"
import { clampVelocity } from "@signal-app/velocity-editor"
import { useCallback, useState } from "react"
import type { MouseDownHandler } from "../../../gesture/MouseGesture"
import { getClientPos } from "../../../helpers/mouseEvent"
import { observeDrag } from "../../../helpers/observeDrag"
import { useHistory } from "../../../hooks/useHistory"
import { useTickScroll } from "../../../hooks/useTickScroll"
import { usePianoRoll } from "../../piano-roll/hooks/usePianoRoll"
import { getNotesInTickRange } from "../entities/getNotesInTickRange"
import {
  CLICK_SNAP_MAX_DRAG_PX,
  VELOCITY_BAR_WIDTH,
} from "../entities/VelocityConstants"
import type { VelocityTransform } from "../entities/VelocityTransform"
import { useVelocityEditor } from "../hooks/useVelocityEditor"
import {
  type CurveDragState,
  type CurveType,
  curveEasings,
} from "./useCurveGesture"

export const useVelocityCurveGesture = (
  velocityTransform: VelocityTransform,
  curveType: CurveType,
) => {
  const { transform, tickRange: visibleTickRange } = useTickScroll()
  const { getSelectedNoteIds, setNewNoteVelocity } = usePianoRoll()
  const velocityEditor = useVelocityEditor()
  const { pushHistory } = useHistory()
  const [curveDragState, setCurveDragState] = useState<CurveDragState | null>(
    null,
  )
  const easing = curveEasings[curveType]

  const gesture: MouseDownHandler<[Point]> = useCallback(
    (e, startPoint) => {
      const selectedNoteIds = getSelectedNoteIds()
      const selectedNoteIdSet = new Set(selectedNoteIds)
      const startClientPos = getClientPos(e)
      setCurveDragState({ start: startPoint, end: startPoint })

      observeDrag({
        onMouseMove(e) {
          const deltaPx = Point.sub(getClientPos(e), startClientPos)
          const endPoint = Point.add(startPoint, deltaPx)
          setCurveDragState({ start: startPoint, end: endPoint })
        },
        onMouseUp(e) {
          const deltaPx = Point.sub(getClientPos(e), startClientPos)
          const endPoint = Point.add(startPoint, deltaPx)

          const from: InterpolationPoint = {
            tick: transform.getTick(startPoint.x),
            value: velocityTransform.getVelocity(startPoint.y),
          }
          const to: InterpolationPoint = {
            tick: transform.getTick(endPoint.x),
            value: velocityTransform.getVelocity(endPoint.y),
          }

          // A click (no meaningful horizontal drag) should hit the bar under
          // the cursor, not only the exact tick at its left edge. Snap to the
          // nearest visible bar within one bar width.
          const affected = (() => {
            if (Math.abs(deltaPx.x) <= CLICK_SNAP_MAX_DRAG_PX) {
              const minClickTick = transform.getTick(
                startPoint.x - VELOCITY_BAR_WIDTH,
              )
              const maxClickTick = transform.getTick(
                startPoint.x + VELOCITY_BAR_WIDTH,
              )
              // Match the bars actually rendered by useVelocityItems: only
              // notes starting inside the visible half-open tick range.
              const clickCandidatesAll = getNotesInTickRange(
                velocityEditor,
                minClickTick,
                maxClickTick,
                new Set<number>(),
              ).filter(
                (n) =>
                  n.tick >= visibleTickRange[0] && n.tick < visibleTickRange[1],
              )
              const clickCandidates =
                selectedNoteIdSet.size === 0
                  ? clickCandidatesAll
                  : clickCandidatesAll.filter((n) =>
                      selectedNoteIdSet.has(n.id),
                    )

              // A rendered bar spans [x, x + VELOCITY_BAR_WIDTH); resolve the
              // bar containing the click before falling back to proximity.
              const containingBar = clickCandidatesAll.find((n) => {
                const x = transform.getX(n.tick)
                return (
                  startPoint.x >= x && startPoint.x < x + VELOCITY_BAR_WIDTH
                )
              })
              const nearest = containingBar
                ? { tick: containingBar.tick }
                : clickCandidates.reduce<{
                    tick: number
                    distance: number
                  } | null>((best, n) => {
                    const distance = Math.abs(
                      transform.getX(n.tick) - startPoint.x,
                    )
                    return best === null || distance < best.distance
                      ? { tick: n.tick, distance }
                      : best
                  }, null)

              if (!nearest) {
                return []
              }

              from.tick = nearest.tick
              to.tick = nearest.tick
              return clickCandidates.filter((n) => n.tick === nearest.tick)
            }

            const minTick = Math.min(from.tick, to.tick)
            const maxTick = Math.max(from.tick, to.tick)
            return getNotesInTickRange(
              velocityEditor,
              minTick,
              maxTick,
              selectedNoteIdSet,
            )
          })()

          if (affected.length === 0) {
            setCurveDragState(null)
            return
          }

          const getValue = interpolate(from, to, easing)
          const willChange = affected.some(
            (note) => clampVelocity(getValue(note.tick)) !== note.velocity,
          )
          if (!willChange) {
            setCurveDragState(null)
            return
          }

          pushHistory()
          const count = velocityEditor.updateVelocityInRangeWithEasing(
            affected.map((note) => note.id),
            from,
            to,
            easing,
          )
          if (count > 0) {
            setNewNoteVelocity(to.value)
          }
          setCurveDragState(null)
        },
      })
    },
    [
      easing,
      pushHistory,
      getSelectedNoteIds,
      setNewNoteVelocity,
      transform,
      velocityEditor,
      velocityTransform,
      visibleTickRange,
    ],
  )

  return { gesture, curveDragState }
}
