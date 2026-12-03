import { useTheme } from "@emotion/react"
import { GLCanvas, Transform } from "@ryohey/webgl-react"
import {
  type CSSProperties,
  type FC,
  type MouseEventHandler,
  useCallback,
  useMemo,
} from "react"
import { Beats } from "../../../../components/GLNodes/Beats"
import { Cursor } from "../../../../components/GLNodes/Cursor"
import { matrixFromTranslation } from "../../../../helpers/matrix"
import { useBeats } from "../../../../hooks/useBeats"
import { useTickScroll } from "../../../../hooks/useTickScroll"
import { usePianoRoll } from "../../../piano-roll/hooks/usePianoRoll"
import { VelocityTransform } from "../../entities/VelocityTransform"
import { curveEasings } from "../../gestures/useCurveGesture"
import { useDragVelocityGesture } from "../../gestures/useDragVelocityGesture"
import { useVelocityCurveGesture } from "../../gestures/useVelocityCurveGesture"
import { useVelocityPaintGesture } from "../../gestures/useVelocityPaintGesture"
import { useControlPane } from "../../hooks/useControlPane"
import { DragPreview } from "../LineGraph/DragPreview"
import { VelocityItems } from "./VelocityItems"

export const VelocityControlCanvas: FC<{ width: number; height: number }> = ({
  width,
  height,
}) => {
  const beats = useBeats()
  const { cursorX, scrollLeft } = useTickScroll()
  const { mouseMode } = usePianoRoll()
  const { controlPencilMode, controlCurveType } = useControlPane()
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
      if (isCurveMode) {
        curveGesture(e.nativeEvent, {
          x: e.nativeEvent.offsetX + scrollLeft,
          y: e.nativeEvent.offsetY,
        })
      } else {
        velocityPaintGesture(e)
      }
    },
    [curveGesture, isCurveMode, scrollLeft, velocityPaintGesture],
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
  const cursorNode = useMemo(
    () => <Cursor x={cursorX} height={height} zIndex={4} />,
    [cursorX, height],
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
        <Transform matrix={scrollXMatrix}>
          <VelocityItems
            onMouseDown={dragVelocityGesture}
            velocityTransform={velocityTransform}
            enableHitAreas={!isCurveMode}
            zIndex={1}
          />
          {beatsNode}
          {cursorNode}
        </Transform>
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
