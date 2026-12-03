import { useTheme } from "@emotion/react"
import { GLCanvas } from "@ryohey/webgl-react"
import {
  type CSSProperties,
  type FC,
  type MouseEventHandler,
  useCallback,
  useMemo,
} from "react"
import { Beats } from "../../../../components/GLNodes/Beats"
import { PlayheadCursor } from "../../../../components/GLNodes/Cursor"
import { MemoTransform } from "../../../../components/GLNodes/MemoTransform"
import { matrixFromTranslation } from "../../../../helpers/matrix"
import { useBeats } from "../../../../hooks/useBeats"
import { useTickScroll } from "../../../../hooks/useTickScroll"
import { usePianoRoll } from "../../../piano-roll/hooks/usePianoRoll"
import { VELOCITY_BAR_WIDTH } from "../../entities/VelocityConstants"
import { VelocityTransform } from "../../entities/VelocityTransform"
import { curveEasings } from "../../gestures/useCurveGesture"
import { useDragVelocityGesture } from "../../gestures/useDragVelocityGesture"
import { useVelocityCurveGesture } from "../../gestures/useVelocityCurveGesture"
import { useVelocityPaintGesture } from "../../gestures/useVelocityPaintGesture"
import { useControlPane } from "../../hooks/useControlPane"
import { useVelocityEditor } from "../../hooks/useVelocityEditor"
import { DragPreview } from "../LineGraph/DragPreview"
import { VelocityItems } from "./VelocityItems"

export const VelocityControlCanvas: FC<{ width: number; height: number }> = ({
  width,
  height,
}) => {
  const beats = useBeats()
  const { scrollLeft, getScrollLeft, transform } = useTickScroll()
  const { mouseMode } = usePianoRoll()
  const { controlPencilMode, controlCurveType } = useControlPane()
  const velocityEditor = useVelocityEditor()
  const theme = useTheme()
  const velocityTransform = useMemo(
    () => new VelocityTransform(height),
    [height],
  )
  const velocityPaintGesture = useVelocityPaintGesture(velocityTransform)
  const dragVelocityGesture = useDragVelocityGesture(velocityTransform)
  const effectiveCurveType =
    controlPencilMode === "line" ? "linear" : controlCurveType
  const { gesture: curveGesture, curveDragState } = useVelocityCurveGesture(
    velocityTransform,
    effectiveCurveType,
  )
  const isCurveMode = mouseMode === "pencil" && controlPencilMode !== "pencil"

  const onMouseDown: MouseEventHandler = useCallback(
    (e) => {
      const localX = e.nativeEvent.offsetX + getScrollLeft()
      if (isCurveMode) {
        curveGesture(e.nativeEvent, {
          x: localX,
          y: e.nativeEvent.offsetY,
        })
      } else {
        const candidates = velocityEditor.getNotesStartingInRange([
          transform.getTick(localX - VELOCITY_BAR_WIDTH) - 1,
          transform.getTick(localX) + 1,
        ])
        const hit = candidates.find((item) => {
          const x = transform.getX(item.tick)
          return localX >= x && localX < x + VELOCITY_BAR_WIDTH
        })
        if (hit !== undefined) {
          e.stopPropagation()
          dragVelocityGesture(e.nativeEvent, hit.id)
          return
        }
        velocityPaintGesture(e)
      }
    },
    [
      curveGesture,
      dragVelocityGesture,
      getScrollLeft,
      isCurveMode,
      transform,
      velocityEditor,
      velocityPaintGesture,
    ],
  )

  const scrollXMatrix = useMemo(
    () => matrixFromTranslation(-scrollLeft, 0),
    [scrollLeft],
  )
  const style = useMemo(
    () => ({
      backgroundColor: theme.editorBackgroundColor,
    }),
    [theme],
  )
  const wrapperStyle = useMemo<CSSProperties>(
    () => ({
      position: "relative",
      width,
      height,
    }),
    [width, height],
  )
  const beatsNode = useMemo(
    () => <Beats height={height} beats={beats} zIndex={2} />,
    [beats, height],
  )

  return (
    <div style={wrapperStyle}>
      <GLCanvas
        width={width}
        height={height}
        style={style}
        cursor={isCurveMode ? "crosshair" : "auto"}
        onMouseDown={onMouseDown}
      >
        <MemoTransform matrix={scrollXMatrix}>
          <VelocityItems velocityTransform={velocityTransform} zIndex={1} />
          {beatsNode}
          <PlayheadCursor height={height} zIndex={4} />
        </MemoTransform>
      </GLCanvas>
      {isCurveMode && curveDragState !== null && (
        <DragPreview
          start={curveDragState.start}
          end={curveDragState.end}
          scrollLeft={scrollLeft}
          width={width}
          height={height}
          color={theme.themeColor}
          easing={curveEasings[effectiveCurveType]}
        />
      )}
    </div>
  )
}
