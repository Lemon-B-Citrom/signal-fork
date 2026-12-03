import { useTheme } from "@emotion/react"
import { GLCanvas } from "@ryohey/webgl-react"
import { type FC, memo, useCallback, useMemo } from "react"
import { Beats } from "../../../../components/GLNodes/Beats"
import { PlayheadCursor } from "../../../../components/GLNodes/Cursor"
import { MemoTransform } from "../../../../components/GLNodes/MemoTransform"
import { matrixFromTranslation } from "../../../../helpers/matrix"
import { useBeats } from "../../../../hooks/useBeats"
import type { AbstractMouseEvent } from "../../../../hooks/useContextMenu"
import { useTickScroll } from "../../../../hooks/useTickScroll"
import { useDragScrollGesture } from "../../hooks/useDragScrollGesture"
import { useSelectionGesture } from "../../hooks/useSelectionGesture"
import { useTrackScroll } from "../../hooks/useTrackScroll"
import { ArrangeViewSelection } from "./ArrangeViewSelection"
import { Lines } from "./Lines"
import { Notes } from "./Notes"

export interface ArrangeViewCanvasProps {
  width: number
  onContextMenu: (e: AbstractMouseEvent) => void
}

export const ArrangeViewCanvas: FC<ArrangeViewCanvasProps> = memo(
  ({ width, onContextMenu }) => {
    const beats = useBeats()
    const { scrollTop, contentHeight: height } = useTrackScroll()
    const { scrollLeft } = useTickScroll()
    const theme = useTheme()

    const selectionGesture = useSelectionGesture()
    const dragScrollGesture = useDragScrollGesture()

    const scrollXMatrix = useMemo(
      () => matrixFromTranslation(-scrollLeft, 0),
      [scrollLeft],
    )

    const scrollYMatrix = useMemo(
      () => matrixFromTranslation(0, -scrollTop),
      [scrollTop],
    )

    const scrollXYMatrix = useMemo(
      () => matrixFromTranslation(-scrollLeft, -scrollTop),
      [scrollLeft, scrollTop],
    )

    const onMouseDown = useCallback(
      (e: React.MouseEvent) => {
        switch (e.button) {
          case 0:
            selectionGesture(e)
            break
          case 1:
            dragScrollGesture(e)
            break
          case 2:
            onContextMenu(e)
            break
          default:
            break
        }
      },
      [selectionGesture, dragScrollGesture, onContextMenu],
    )

    const style = useMemo(
      () => ({ backgroundColor: theme.editorBackgroundColor }),
      [theme],
    )

    return (
      <GLCanvas
        width={width}
        height={height}
        onMouseDown={onMouseDown}
        onContextMenu={useCallback(
          (e: React.MouseEvent) => e.preventDefault(),
          [],
        )}
        style={style}
      >
        <MemoTransform matrix={scrollYMatrix}>
          <Lines width={width} zIndex={0} />
        </MemoTransform>
        <MemoTransform matrix={scrollXMatrix}>
          <Beats height={height} beats={beats} zIndex={1} />
          <PlayheadCursor height={height} zIndex={4} />
        </MemoTransform>
        <MemoTransform matrix={scrollXYMatrix}>
          <Notes zIndex={2} />
          <ArrangeViewSelection zIndex={3} />
        </MemoTransform>
      </GLCanvas>
    )
  },
)
