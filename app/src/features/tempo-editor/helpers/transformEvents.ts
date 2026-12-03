import type { TempoItem } from "@signal-app/tempo-editor"
import type { TempoGraphItem } from "../components/TempoGraphItem"
import type { TempoCoordTransform } from "../entities/TempoCoordTransform"

export const transformEvents = (
  tempoItems: readonly TempoItem[],
  transform: TempoCoordTransform,
): TempoGraphItem[] => {
  // まず位置だけ計算する
  // Calculate only position
  const items = tempoItems.map((item) => ({
    id: item.id,
    x: Math.round(transform.getX(item.tick)),
    y: Math.round(transform.getY(item.bpm)),
    bpm: item.bpm,
  }))

  // 次のイベント位置まで延びるように大きさを設定する
  // Set size to extend to the next event position
  return items.map((e, i) => ({
    ...e,
    width: i + 1 < items.length ? items[i + 1].x - e.x : Infinity,
  }))
}
