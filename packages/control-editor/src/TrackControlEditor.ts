import { lowerBoundTick, type Range, type Track, type TrackEvent } from "@signal-app/core"
import type { Unsubscribe } from "@signal-app/observable"
import type { ControlEvent } from "./entities/ControlEvent"
import type { ControlItem } from "./entities/ControlItem"
import { controlEventToItem } from "./entities/transform"
import { ValueEventType } from "./entities/ValueEventType"

export class TrackControlEditor {
  private readonly predicate: (e: TrackEvent) => e is ControlEvent
  private readonly factory: ReturnType<typeof ValueEventType.getEventFactory>

  constructor(
    private readonly track: Track,
    readonly type: ValueEventType,
  ) {
    const predicate = ValueEventType.getEventPredicate(type)
    this.predicate = (e): e is ControlEvent => predicate(e)
    this.factory = ValueEventType.getEventFactory(type)
  }

  getItems = (): readonly ControlItem[] =>
    this.track.getEvents().filter(this.predicate).map(controlEventToItem)

  getItemsInRangeWithPrevious = (
    tickRange: Range,
  ): readonly ControlItem[] => {
    const [tickStart, tickEnd] = tickRange
    const events = this.track.getEvents()
    if (events.length === 0) {
      return []
    }

    if (events.length > 1 && events[0].tick > events[events.length - 1].tick) {
      let prevEvent: ControlEvent | undefined
      const inRange: ControlItem[] = []
      for (let i = 0; i < events.length; i++) {
        const e = events[i]
        if (!this.predicate(e)) {
          continue
        }
        if (e.tick >= tickStart && e.tick < tickEnd) {
          inRange.push(controlEventToItem(e))
        } else if (e.tick < tickStart) {
          if (prevEvent === undefined || e.tick >= prevEvent.tick) {
            prevEvent = e
          }
        }
      }
      return prevEvent !== undefined
        ? [controlEventToItem(prevEvent), ...inRange]
        : inRange
    }

    const startIdx = lowerBoundTick(events, tickStart)
    const endIdx =
      tickEnd > tickStart ? lowerBoundTick(events, tickEnd, startIdx) : startIdx

    const result: ControlItem[] = []
    for (let i = startIdx - 1; i >= 0; i--) {
      const e = events[i]
      if (this.predicate(e)) {
        result.push(controlEventToItem(e))
        break
      }
    }
    for (let i = startIdx; i < endIdx; i++) {
      const e = events[i]
      if (this.predicate(e)) {
        result.push(controlEventToItem(e))
      }
    }
    return result
  }

  getById = (id: number): ControlItem | undefined => {
    const event = this.track.getEventById(id)
    return event !== undefined && this.predicate(event)
      ? controlEventToItem(event)
      : undefined
  }

  addItem = (item: Omit<ControlItem, "id">): ControlItem => {
    const event = this.track.createOrUpdate<ControlEvent>({
      ...this.factory(item.value),
      tick: item.tick,
    })
    return controlEventToItem(event)
  }

  removeItem = (id: number): void => {
    this.track.removeEvent(id)
  }

  updateItem = (item: ControlItem): void => {
    this.track.updateEvent(item.id, item)
  }

  observeItems = (listener: () => void): Unsubscribe =>
    this.track.subscribeEventsChanged(this.predicate, listener)

  createPreviewEvent = (value: number) => this.factory(value)
}
