import { type InterpolationPoint, interpolate } from "@signal-app/core"

export const MIN_VELOCITY = 1
export const MAX_VELOCITY = 127

export const clampVelocity = (velocity: number): number =>
  Math.max(MIN_VELOCITY, Math.min(MAX_VELOCITY, velocity))

// update velocities of notes in the specified range using the given easing.
// The tick bounds are inclusive so that a same-tick (click) gesture also
// matches the notes at that tick.
export const updateVelocitiesWithEasing =
  <Note extends { tick: number; velocity: number }>(
    from: InterpolationPoint,
    to: InterpolationPoint,
    easing: (t: number) => number,
  ) =>
  (notes: readonly Note[]): readonly Note[] => {
    const minTick = Math.min(from.tick, to.tick)
    const maxTick = Math.max(from.tick, to.tick)
    const getValue = interpolate(from, to, easing)

    const eventsToUpdate = notes.filter(
      (e) => e.tick >= minTick && e.tick <= maxTick,
    )

    return eventsToUpdate.flatMap((e) => {
      const velocity = clampVelocity(getValue(e.tick))
      return velocity === e.velocity ? [] : [{ ...e, velocity }]
    })
  }
