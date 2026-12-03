import { useTheme } from "@emotion/react"
import { GLFallback } from "@ryohey/webgl-react"
import Color from "color"
import { partition } from "lodash"
import { type FC, memo, useMemo } from "react"
import { colorToVec4 } from "../../gl/color"
import { LegacyBeats } from "./legacy/LegacyBeats"
import { VerticalLines } from "./VerticalLines"

export interface BeatsProps {
  height: number
  beats: { x: number; beat: number }[]
  zIndex: number
}

export const Beats = memo((props: BeatsProps) => {
  return <GLFallback component={_Beats} fallback={LegacyBeats} {...props} />
})

const _Beats: FC<BeatsProps> = ({ height, beats, zIndex }) => {
  const theme = useTheme()

  const { lines, highlightedLines } = useMemo(() => {
    const [highlightedBeats, nonHighlightedBeats] = partition(
      beats,
      (b) => b.beat === 0,
    )
    return {
      lines: nonHighlightedBeats.map((b) => b.x),
      highlightedLines: highlightedBeats.map((b) => b.x),
    }
  }, [beats])

  const color = useMemo(
    () => colorToVec4(Color(theme.editorSecondaryGridColor)),
    [theme],
  )
  const highlightedColor = useMemo(
    () => colorToVec4(Color(theme.editorGridColor)),
    [theme],
  )

  return (
    <>
      <VerticalLines
        xArray={lines}
        color={color}
        height={height}
        lineWidth={1}
        zIndex={zIndex}
      />
      <VerticalLines
        xArray={highlightedLines}
        color={highlightedColor}
        height={height}
        lineWidth={1}
        zIndex={zIndex + 0.1}
      />
    </>
  )
}
