import { useTheme } from "@emotion/react"
import type { Rect } from "@signal-app/geometry"
import Color from "color"
import { range } from "lodash"
import { type FC, memo, useMemo } from "react"
import { FastRectangles } from "../../../../components/GLNodes/FastRectangles"
import { colorToVec4 } from "../../../../gl/color"
import { useTempoTransform } from "../../hooks/useTempoTransform"

export const Lines: FC<{ width: number; zIndex: number }> = memo(
  ({ width, zIndex }) => {
    const { transform } = useTempoTransform()
    const theme = useTheme()

    // 30 -> 510 = 17 Divided line
    const rects = useMemo(
      () =>
        range(30, transform.maxBPM, 30).map(
          (i): Rect => ({
            x: 0,
            y: transform.getY(i),
            width,
            height: 1,
          }),
        ),
      [transform, width],
    )
    const color = useMemo(
      () => colorToVec4(Color(theme.dividerColor)),
      [theme.dividerColor],
    )

    return <FastRectangles rects={rects} color={color} zIndex={zIndex} />
  },
)
