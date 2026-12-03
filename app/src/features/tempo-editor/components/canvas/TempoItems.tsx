import { type FC, memo } from "react"
import { LineGraphItems } from "../../../control-pane/components/LineGraph/LineGraphItems"
import { useTempoEditor } from "../../hooks/useTempoEditor"
import type { TempoGraphItem } from "../TempoGraphItem"

export interface TempoItemsProps {
  items: TempoGraphItem[]
  zIndex: number
}

export const TempoItems: FC<TempoItemsProps> = memo(({ items, zIndex }) => {
  const { selectedEventIds } = useTempoEditor()

  return (
    <LineGraphItems
      items={items}
      selectedEventIds={selectedEventIds}
      circleRadius={4}
      lineWidth={2}
      zIndex={zIndex}
    />
  )
})
