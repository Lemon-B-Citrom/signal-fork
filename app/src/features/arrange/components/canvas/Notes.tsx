import { useTheme } from "@emotion/react"
import Color from "color"
import { type FC, memo, useMemo } from "react"
import { FastRectangles } from "../../../../components/GLNodes/FastRectangles"
import { colorToVec4 } from "../../../../gl/color"
import { useArrangeNotes } from "../../hooks/useArrangeNotes"

export const Notes: FC<{ zIndex: number }> = memo(({ zIndex }) => {
  const notes = useArrangeNotes()
  const theme = useTheme()
  const color = useMemo(
    () => colorToVec4(Color(theme.themeColor)),
    [theme.themeColor],
  )

  return <FastRectangles rects={notes} color={color} zIndex={zIndex} />
})
