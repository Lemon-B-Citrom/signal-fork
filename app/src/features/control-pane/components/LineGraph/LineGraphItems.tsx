import { useTheme } from "@emotion/react"
import { type Point, Rect } from "@signal-app/geometry"
import Color from "color"
import { partition } from "lodash"
import { type FC, memo, useMemo } from "react"
import { FastBorderedCircles } from "../../../../components/GLNodes/FastBorderedCircles"
import { FastRectangles } from "../../../../components/GLNodes/FastRectangles"
import { colorToVec4 } from "../../../../gl/color"
import { joinObjects } from "../../../../helpers/array"
import { useTickScroll } from "../../../../hooks/useTickScroll"

export function hitTestLineGraphPoint<T extends Point>(
  items: readonly T[],
  local: Point,
  circleRadius: number,
): T | undefined {
  return items.find(
    (item) =>
      local.x >= item.x - circleRadius &&
      local.x < item.x + circleRadius &&
      local.y >= item.y - circleRadius &&
      local.y < item.y + circleRadius,
  )
}

export interface LineGraphItemsProps {
  items: (Point & { id: number })[]
  selectedEventIds: readonly number[]
  circleRadius: number
  lineWidth: number
  zIndex: number
}

export const LineGraphItems: FC<LineGraphItemsProps> = memo(
  ({ items, selectedEventIds, circleRadius, lineWidth, zIndex }) => {
    const theme = useTheme()
    const { bufferedTickRange, transform } = useTickScroll()
    const bufferedRight = useMemo(
      () => transform.getX(bufferedTickRange[1]),
      [transform, bufferedTickRange],
    )
    const rects = useMemo(
      () => createLineRects(items, lineWidth, bufferedRight),
      [items, lineWidth, bufferedRight],
    )
    const controlPoints = useMemo(
      () =>
        items.map((p) => ({
          ...Rect.fromPointWithSize(p, circleRadius * 2),
          id: p.id,
        })),
      [items, circleRadius],
    )
    const selectedEventIdSet = useMemo(
      () => new Set(selectedEventIds),
      [selectedEventIds],
    )
    const [highlightedItems, nonHighlightedItems] = useMemo(
      () => partition(controlPoints, (i) => selectedEventIdSet.has(i.id)),
      [controlPoints, selectedEventIdSet],
    )
    const themeColor = useMemo(
      () => colorToVec4(Color(theme.themeColor)),
      [theme.themeColor],
    )
    const onSurfaceColor = useMemo(
      () => colorToVec4(Color(theme.onSurfaceColor)),
      [theme.onSurfaceColor],
    )

    return (
      <>
        <FastRectangles rects={rects} color={themeColor} zIndex={zIndex} />
        <FastBorderedCircles
          rects={nonHighlightedItems}
          zIndex={zIndex + 0.1}
          strokeColor={themeColor}
          fillColor={themeColor}
        />
        <FastBorderedCircles
          rects={highlightedItems}
          zIndex={zIndex + 0.2}
          strokeColor={themeColor}
          fillColor={onSurfaceColor}
        />
      </>
    )
  },
)

const createLineRects = (
  values: Point[],
  lineWidth: number,
  right: number,
): Rect[] => {
  const horizontalLineRects = values.map(({ x, y }, i) => {
    const next = values[i + 1]
    const nextX = next ? next.x : right // 次がなければ右端まで描画する
    return {
      x,
      y: y - lineWidth / 2,
      width: Math.max(0, nextX - x),
      height: lineWidth,
    }
  })

  // add vertical lines between horizontal lines
  return joinObjects<Rect>(horizontalLineRects, (prev, next) => {
    const y = Math.min(prev.y, next.y)
    const height = Math.abs(prev.y - next.y) + lineWidth
    return {
      x: next.x - lineWidth / 2,
      y,
      width: lineWidth,
      height,
    }
  })
}
