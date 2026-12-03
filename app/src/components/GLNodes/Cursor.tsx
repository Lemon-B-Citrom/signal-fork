import { vec4 } from "gl-matrix"
import { type FC, memo, useMemo } from "react"
import { useTickScroll } from "../../hooks/useTickScroll"
import { FastRectangles } from "./FastRectangles"

const cursorColor = vec4.fromValues(1, 0, 0, 1)

export const PlayheadCursor: FC<{ height: number; zIndex: number }> = memo(
  ({ height, zIndex }) => {
    const { cursorX } = useTickScroll()
    const rects = useMemo(
      () => [
        {
          x: cursorX,
          y: 0,
          width: 1,
          height,
        },
      ],
      [cursorX, height],
    )
    return <FastRectangles rects={rects} color={cursorColor} zIndex={zIndex} />
  },
)
