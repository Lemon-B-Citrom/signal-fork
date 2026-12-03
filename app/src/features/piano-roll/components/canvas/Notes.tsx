import { GLFallback } from "@ryohey/webgl-react"
import { type FC, memo, type RefObject, useLayoutEffect } from "react"
import { useSettings } from "../../../setting/hooks/useSettings"
import { useIsRhythmTrack } from "../../hooks/useIsRhythmTrack"
import { useNoteColor } from "../../hooks/useNoteColor"
import { type PianoNoteItem, useNotes } from "../../hooks/useNotes"
import { LegacyNotes } from "./lagacy/LegacyNotes"
import { NoteCircles } from "./NoteCircles"
import { NoteLabels } from "./NoteLabels"
import { NoteRectangles } from "./NoteRectangles"

export interface NotesHitState {
  notes: readonly PianoNoteItem[]
  maxWidth: number
}

export interface NotesProps {
  zIndex: number
  notesRef: RefObject<NotesHitState>
}

export const Notes: FC<NotesProps> = memo(({ notesRef, ...props }) => {
  const notes = useNotes()

  useLayoutEffect(() => {
    let maxWidth = 0
    for (let i = 0; i < notes.length; i++) {
      if (notes[i].width > maxWidth) {
        maxWidth = notes[i].width
      }
    }
    notesRef.current = { notes, maxWidth }
    return () => {
      notesRef.current = { notes: [], maxWidth: 0 }
    }
  }, [notes, notesRef])

  return <NotesContent notes={notes} {...props} />
})

interface NotesContentProps {
  zIndex: number
  notes: PianoNoteItem[]
}

export const NotesContent: FC<NotesContentProps> = (props) => {
  return <GLFallback component={_Notes} fallback={LegacyNotes} {...props} />
}

const _Notes: FC<NotesContentProps> = ({ zIndex, notes }) => {
  const isRhythmTrack = useIsRhythmTrack()
  const { borderColor, inactiveColor, activeColor, selectedColor } =
    useNoteColor()
  const { showNoteLabels } = useSettings()

  return (
    <>
      {isRhythmTrack && (
        <NoteCircles
          strokeColor={borderColor}
          rects={notes}
          inactiveColor={inactiveColor}
          activeColor={activeColor}
          selectedColor={selectedColor}
          zIndex={zIndex}
        />
      )}
      {!isRhythmTrack && (
        <>
          <NoteRectangles
            strokeColor={borderColor}
            inactiveColor={inactiveColor}
            activeColor={activeColor}
            selectedColor={selectedColor}
            rects={notes}
            zIndex={zIndex + 0.1}
          />
          {showNoteLabels && <NoteLabels rects={notes} zIndex={zIndex + 0.2} />}
        </>
      )}
    </>
  )
}
