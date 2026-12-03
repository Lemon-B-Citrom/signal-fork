import { memo } from "react"
import { useControlPane } from "../../hooks/useControlPane"
import { LineGraphItems } from "./LineGraphItems"

export const ControlLineGraphItems = memo(
  ({
    items,
    zIndex,
    lineWidth,
    circleRadius,
  }: {
    items: {
      x: number
      y: number
      id: number
    }[]
    zIndex: number
    lineWidth: number
    circleRadius: number
  }) => {
    const { selectedEventIds } = useControlPane()

    return (
      <LineGraphItems
        items={items}
        selectedEventIds={selectedEventIds}
        circleRadius={circleRadius}
        lineWidth={lineWidth}
        zIndex={zIndex}
      />
    )
  },
)
