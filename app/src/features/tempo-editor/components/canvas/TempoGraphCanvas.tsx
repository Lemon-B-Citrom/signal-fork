import { GLCanvas } from "@ryohey/webgl-react"
import { type CSSProperties, type FC, memo, useCallback, useMemo } from "react"
import { Beats } from "../../../../components/GLNodes/Beats"
import { PlayheadCursor } from "../../../../components/GLNodes/Cursor"
import { MemoTransform } from "../../../../components/GLNodes/MemoTransform"
import { matrixFromTranslation } from "../../../../helpers/matrix"
import { useBeats } from "../../../../hooks/useBeats"
import { useTickScroll } from "../../../../hooks/useTickScroll"
import { hitTestLineGraphPoint } from "../../../control-pane/components/LineGraph/LineGraphItems"
import { transformEvents } from "../../helpers/transformEvents"
import { useChangeTempo } from "../../hooks/useChangeTempo"
import { useCreateSelectionGesture } from "../../hooks/useCreateSelectionGesture"
import { useDragSelectionGesture } from "../../hooks/useDragSelectionGesture"
import { usePencilGesture } from "../../hooks/usePencilGesture"
import { useTempoEditor } from "../../hooks/useTempoEditor"
import { useTempoItems } from "../../hooks/useTempoItems"
import { useTempoTransform } from "../../hooks/useTempoTransform"
import { Lines } from "./Lines"
import { TempoGraphSelection } from "./TempoGraphSelection"
import { TempoItems } from "./TempoItems"

const CIRCLE_RADIUS = 4

export interface TempoGraphCanvasProps {
  width: number
  height: number
  style?: CSSProperties
  className?: string
}

export const TempoGraphCanvas: FC<TempoGraphCanvasProps> = memo(
  ({ width, height, style, className }) => {
    const { mouseMode } = useTempoEditor()
    const { transform, getLocal } = useTempoTransform()
    const tempoItems = useTempoItems()
    const beats = useBeats()
    const { scrollLeft: _scrollLeft, getScrollLeft } = useTickScroll()
    const pencilGesture = usePencilGesture()
    const createSelectionGesture = useCreateSelectionGesture()
    const dragSelectionGesture = useDragSelectionGesture()
    const changeTempo = useChangeTempo()

    const scrollLeft = Math.floor(_scrollLeft)

    const items = useMemo(
      () => transformEvents(tempoItems, transform),
      [tempoItems, transform],
    )

    const currentGesture =
      mouseMode === "pencil" ? pencilGesture : createSelectionGesture

    const onMouseDownGraph = useCallback(
      (e: React.MouseEvent) => {
        if (e.button !== 0) {
          return
        }

        const local = getLocal(e.nativeEvent)
        if (mouseMode === "selection") {
          const hitItem = hitTestLineGraphPoint(items, local, CIRCLE_RADIUS)
          if (hitItem !== undefined) {
            e.stopPropagation()
            dragSelectionGesture(e.nativeEvent, hitItem.id)
            return
          }
        }

        currentGesture(e.nativeEvent, local, transform)
      },
      [
        mouseMode,
        items,
        dragSelectionGesture,
        currentGesture,
        transform,
        getLocal,
      ],
    )

    const onWheelGraph = useCallback(
      (e: React.WheelEvent) => {
        if (e.deltaY === 0) {
          return
        }
        const localX = e.nativeEvent.offsetX + getScrollLeft()
        const hitItem = items.find(
          (item) => localX >= item.x && localX < item.x + item.width,
        )
        if (hitItem !== undefined) {
          const movement = e.deltaY > 0 ? -1 : 1
          changeTempo(
            hitItem.id,
            Math.max(1, Math.floor(hitItem.bpm + movement)),
          )
        }
      },
      [items, getScrollLeft, changeTempo],
    )

    const scrollXMatrix = useMemo(
      () => matrixFromTranslation(-scrollLeft, 0),
      [scrollLeft],
    )

    const cursor = useMemo(
      () =>
        mouseMode === "pencil"
          ? `url("./cursor-pencil.svg") 0 20, pointer`
          : "auto",
      [mouseMode],
    )

    return (
      <GLCanvas
        width={width}
        height={height}
        onMouseDown={onMouseDownGraph}
        onWheel={onWheelGraph}
        style={style}
        className={className}
        cursor={cursor}
      >
        <Lines width={width} zIndex={0} />
        <MemoTransform matrix={scrollXMatrix}>
          <Beats height={height} beats={beats} zIndex={1} />
          <TempoItems items={items} zIndex={2} />
          <TempoGraphSelection zIndex={3} />
          <PlayheadCursor height={height} zIndex={4} />
        </MemoTransform>
      </GLCanvas>
    )
  },
)
