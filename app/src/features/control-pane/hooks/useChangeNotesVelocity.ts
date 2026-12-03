import { useCallback } from "react"
import { useHistory } from "../../../hooks/useHistory"
import { usePianoRoll } from "../../piano-roll/hooks/usePianoRoll"
import { useVelocityEditor } from "./useVelocityEditor"

export const useSetNotesVelocity = () => {
  const { setNewNoteVelocity } = usePianoRoll()
  const velocityEditor = useVelocityEditor()

  return useCallback(
    (noteIds: readonly number[], velocity: number) => {
      velocityEditor.setVelocity(noteIds, velocity)
      setNewNoteVelocity(velocity)
    },
    [velocityEditor, setNewNoteVelocity],
  )
}

export const useChangeNotesVelocity = () => {
  const { pushHistory } = useHistory()
  const velocityEditor = useVelocityEditor()
  const setNotesVelocity = useSetNotesVelocity()

  return useCallback(
    (noteIds: readonly number[], velocity: number) => {
      const notes = velocityEditor.getNotesByIds(noteIds)
      if (notes.every((note) => note.velocity === velocity)) {
        // Still update the default for a valid selection; only history is
        // skipped when the notes already have this velocity.
        setNotesVelocity(noteIds, velocity)
        return
      }
      pushHistory()
      setNotesVelocity(noteIds, velocity)
    },
    [pushHistory, setNotesVelocity, velocityEditor],
  )
}
