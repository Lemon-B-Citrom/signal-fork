import {
  type Track,
  type TrackEvent,
  type TrackId,
  upperBoundTick,
} from "@signal-app/core"
import { combineSubscription } from "@signal-app/observable"
import { useCallback, useRef } from "react"
import { useDerivedValue } from "./useDerivedValue"
import { useSong } from "./useSong"
import { useStores } from "./useStores"

const noopSubscribe = () => {}

function findLastEventAtOrBefore<E extends TrackEvent>(
  events: readonly E[],
  tick: number,
): E | undefined {
  const len = events.length
  if (len === 0) {
    return undefined
  }
  if (len > 1 && events[0].tick > events[len - 1].tick) {
    let best: E | undefined
    for (let i = 0; i < len; i++) {
      const e = events[i]
      if (e.tick <= tick && (best === undefined || e.tick >= best.tick)) {
        best = e
      }
    }
    return best
  }
  const idx = upperBoundTick(events, tick) - 1
  return idx >= 0 ? events[idx] : undefined
}

export function useSyncTrackQueryAtPosition<E extends TrackEvent, T>(
  track: Track | undefined,
  predicate: (event: TrackEvent) => event is E,
  selectValue: (event: E | undefined) => T,
): T {
  const { player } = useStores()
  const cacheRef = useRef<{
    track: Track | undefined
    predicate: (event: TrackEvent) => event is E
    events: readonly E[] | null
  }>({ track, predicate, events: null })

  if (
    cacheRef.current.track !== track ||
    cacheRef.current.predicate !== predicate
  ) {
    cacheRef.current = { track, predicate, events: null }
  }

  const getCachedEvents = useCallback((): readonly E[] => {
    if (cacheRef.current.events === null) {
      cacheRef.current.events = track ? track.events.filter(predicate) : []
    }
    return cacheRef.current.events
  }, [track, predicate])

  const subscribe = useCallback(
    (listener: () => void) => {
      if (!track) {
        return noopSubscribe
      }
      cacheRef.current.events = null
      return combineSubscription([
        player.onPositionChanged.subscribe,
        (l) =>
          track.subscribeEventsChanged(predicate, () => {
            cacheRef.current.events = null
            l()
          }),
      ])(listener)
    },
    [player, track, predicate],
  )

  const deriveValue = useCallback(() => {
    const events = getCachedEvents()
    return selectValue(findLastEventAtOrBefore(events, player.position))
  }, [getCachedEvents, player, selectValue])

  return useDerivedValue(subscribe, deriveValue)
}

export function useSyncTrackQueryInternal<T>(
  track: Track | undefined,
  query: (track: Track) => T,
  predicate: (event: TrackEvent) => boolean,
): T | undefined {
  const subscribeSource = useCallback(
    (listener: () => void) =>
      track?.subscribeEventsChanged(predicate, listener) ?? noopSubscribe,
    [track, predicate],
  )

  return useDerivedValue(
    subscribeSource,
    useCallback(() => (track ? query(track) : undefined), [track, query]),
  )
}

export function useSyncTrackQuery<T>(
  trackId: TrackId,
  query: (track: Track) => T,
  predicate: (event: TrackEvent) => boolean,
): T | undefined {
  const { getTrack } = useSong()
  const track = getTrack(trackId)
  return useSyncTrackQueryInternal(track, query, predicate)
}
