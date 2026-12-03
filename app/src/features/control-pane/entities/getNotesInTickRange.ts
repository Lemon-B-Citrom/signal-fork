import { Range } from "@signal-app/core"
import type { VelocityEditor } from "@signal-app/velocity-editor"

/**
 * Notes whose start tick is inside the inclusive range and whose id is in the
 * current selection (or all notes when the selection is empty).
 *
 * `getNotesStartingInRange` takes a half-open range, so extend the end by one
 * tick to include notes at `maxTick`. This mirrors the velocity editor's
 * mutation policy.
 */
export const getNotesInTickRange = (
  editor: VelocityEditor,
  minTick: number,
  maxTick: number,
  selectedNoteIds: ReadonlySet<number>,
) => {
  const start = Math.min(minTick, maxTick)
  const end = Math.max(minTick, maxTick)
  return editor
    .getNotesStartingInRange(Range.create(start, end + 1))
    .filter(
      (note) =>
        note.tick >= start &&
        note.tick <= end &&
        (selectedNoteIds.size === 0 || selectedNoteIds.has(note.id)),
    )
}
