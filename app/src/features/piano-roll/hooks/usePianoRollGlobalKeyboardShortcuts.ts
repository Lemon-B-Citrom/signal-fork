import { useCallback, useEffect } from "react"
import { isFocusable } from "../../../helpers/isFocusable"
import { isRunningInElectron } from "../../../helpers/platform"
import { useGlobalClipboardEvents } from "../../../hooks/useGlobalClipboardEvents"
import { useRouter } from "../../../hooks/useRouter"
import {
  useCopySelection,
  useDeleteSelection,
  useDuplicateSelection,
  usePasteSelection,
  useQuantizeSelectedNotes,
  useSelectAllNotes,
  useSelectNextNote,
  useSelectPreviousNote,
  useTransposeSelection,
} from "./selection"
import { usePianoRoll } from "./usePianoRoll"
import { useSetPianoRollVelocityDialogOpen } from "./usePianoRollVelocityDialog"

export function usePianoRollGlobalKeyboardShortcuts() {
  const { selectedNoteIds, setOpenTransposeDialog } = usePianoRoll()
  const { path } = useRouter()
  const copySelection = useCopySelection()
  const deleteSelection = useDeleteSelection()
  const pasteSelection = usePasteSelection()

  const onCut = useCallback(() => {
    if (path !== "/track") {
      return
    }
    if (selectedNoteIds.length > 0) {
      copySelection()
      deleteSelection()
    }
  }, [path, selectedNoteIds, copySelection, deleteSelection])

  const onCopy = useCallback(() => {
    if (path !== "/track") {
      return
    }
    if (selectedNoteIds.length > 0) {
      copySelection()
    }
  }, [path, selectedNoteIds, copySelection])

  const onPaste = useCallback(() => {
    if (path !== "/track") {
      return
    }
    pasteSelection()
  }, [path, pasteSelection])

  useGlobalClipboardEvents({
    onCut,
    onCopy,
    onPaste,
  })

  useElectronShortcuts(selectedNoteIds, setOpenTransposeDialog)
}

function useElectronShortcuts(
  selectedNoteIds: readonly number[],
  setOpenTransposeDialog: (open: boolean) => void,
) {
  const deleteSelection = useDeleteSelection()
  const duplicateSelection = useDuplicateSelection()
  const selectAllNotes = useSelectAllNotes()
  const selectNextNote = useSelectNextNote()
  const selectPreviousNote = useSelectPreviousNote()
  const quantizeSelectedNotes = useQuantizeSelectedNotes()
  const transposeSelection = useTransposeSelection()
  const setOpenVelocityDialog = useSetPianoRollVelocityDialogOpen()

  useEffect(() => {
    if (isRunningInElectron()) {
      return window.electronAPI.onDuplicate(duplicateSelection)
    }
    return undefined
  }, [duplicateSelection])

  useEffect(() => {
    if (isRunningInElectron()) {
      return window.electronAPI.onDelete(deleteSelection)
    }
    return undefined
  }, [deleteSelection])

  useEffect(() => {
    if (isRunningInElectron()) {
      return window.electronAPI.onSelectAll(selectAllNotes)
    }
    return undefined
  }, [selectAllNotes])

  useEffect(() => {
    if (isRunningInElectron()) {
      return window.electronAPI.onSelectNextNote(selectNextNote)
    }
    return undefined
  }, [selectNextNote])

  useEffect(() => {
    if (isRunningInElectron()) {
      return window.electronAPI.onSelectPreviousNote(selectPreviousNote)
    }
    return undefined
  }, [selectPreviousNote])

  useEffect(() => {
    if (isRunningInElectron()) {
      return window.electronAPI.onQuantize(quantizeSelectedNotes)
    }
    return undefined
  }, [quantizeSelectedNotes])

  useEffect(() => {
    if (isRunningInElectron()) {
      return window.electronAPI.onTransposeUpOctave(() =>
        transposeSelection(12),
      )
    }
    return undefined
  }, [transposeSelection])

  useEffect(() => {
    if (isRunningInElectron()) {
      return window.electronAPI.onTransposeDownOctave(() =>
        transposeSelection(-12),
      )
    }
    return undefined
  }, [transposeSelection])

  useEffect(() => {
    if (isRunningInElectron()) {
      return window.electronAPI.onTranspose(() => setOpenTransposeDialog(true))
    }
    return undefined
  }, [setOpenTransposeDialog])

  useEffect(() => {
    if (isRunningInElectron()) {
      return window.electronAPI.onVelocity(() => {
        // Match the web shortcut: do not open while an input or other
        // focusable control is being edited.
        const activeElement = document.activeElement
        if (
          (activeElement && isFocusable(activeElement)) ||
          selectedNoteIds.length === 0
        ) {
          return
        }
        setOpenVelocityDialog(true)
      })
    }
    return undefined
  }, [selectedNoteIds, setOpenVelocityDialog])
}
