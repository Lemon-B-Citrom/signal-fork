import { useTheme } from "@emotion/react"
import { GLCanvas } from "@ryohey/webgl-react"
import {
  type FC,
  memo,
  type MouseEventHandler,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import { Beats } from "../../../../components/GLNodes/Beats"
import { PlayheadCursor } from "../../../../components/GLNodes/Cursor"
import { MemoTransform } from "../../../../components/GLNodes/MemoTransform"
import { matrixFromTranslation } from "../../../../helpers/matrix"
import { useBeats } from "../../../../hooks/useBeats"
import { useContextMenu } from "../../../../hooks/useContextMenu"
import { useTickScroll } from "../../../../hooks/useTickScroll"
import { useAddNoteToSelectionGesture } from "../../gestures/useAddNoteToSelectionGesture"
import {
  useDragNoteCenterGesture,
  useDragNoteLeftGesture,
  useDragNoteRightGesture,
} from "../../gestures/useDragNoteEdgeGesture"
import { useNoteMouseGesture } from "../../gestures/useNoteMouseGesture"
import { useRemoveNoteFromSelectionGesture } from "../../gestures/useRemoveNoteFromSelectionGesture"
import { useKeyScroll } from "../../hooks/useKeyScroll"
import { useNoteCoordTransform } from "../../hooks/useNoteCoordTransform"
import type { PianoNoteItem } from "../../hooks/useNotes"
import { usePianoRoll } from "../../hooks/usePianoRoll"
import { usePianoRollEditor } from "../../hooks/usePianoRollEditor"
import { PianoSelectionContextMenu } from "../menus/PianoSelectionContextMenu"
import { GhostNotes } from "./GhostNotes"
import { Lines } from "./Lines"
import { NoteSelection } from "./NoteSelection"
import { Notes, type NotesHitState } from "./Notes"

type NoteEdgePosition = "left" | "center" | "right"
type NoteHoverCursor = "w-resize" | "move" | "e-resize" | null

function hitTestNotes(
  { notes, maxWidth }: NotesHitState,
  x: number,
  y: number,
): { item: PianoNoteItem; position: NoteEdgePosition } | null {
  const minX = x - maxWidth
  let low = 0
  let high = notes.length
  while (low < high) {
    const mid = (low + high) >>> 1
    if (notes[mid].x < minX) {
      low = mid + 1
    } else {
      high = mid
    }
  }
  for (let i = low; i < notes.length; i++) {
    const n = notes[i]
    if (n.x > x) {
      break
    }
    if (x < n.x + n.width && y >= n.y && y < n.y + n.height) {
      const edgeSize = Math.min(n.width / 3, 8)
      const position: NoteEdgePosition =
        x < n.x + edgeSize
          ? "left"
          : x >= n.x + n.width - edgeSize
            ? "right"
            : "center"
      return { item: n, position }
    }
  }
  return null
}

export interface PianoRollCanvasProps {
  width: number
  height: number
}

export const PianoRollCanvas: FC<PianoRollCanvasProps> = memo(
  ({ width, height }) => {
    const { ghostTrackIds, mouseMode, getSelectedNoteIds } = usePianoRoll()
    const { removeNote } = usePianoRollEditor()
    const beats = useBeats()
    const { setCanvasWidth, scrollLeft } = useTickScroll()
    const { scrollTop, setCanvasHeight } = useKeyScroll()
    const { getLocal } = useNoteCoordTransform()

    const mouseHandler = useNoteMouseGesture()
    const dragNoteCenterGesture = useDragNoteCenterGesture()
    const dragNoteLeftGesture = useDragNoteLeftGesture()
    const dragNoteRightGesture = useDragNoteRightGesture()
    const addNoteToSelectionGesture = useAddNoteToSelectionGesture()
    const removeNoteFromSelectionGesture = useRemoveNoteFromSelectionGesture()

    const notesRef = useRef<NotesHitState>({ notes: [], maxWidth: 0 })
    const [hoverCursor, setHoverCursor] = useState<NoteHoverCursor>(null)

    useEffect(() => {
      if (mouseMode !== "pencil") {
        setHoverCursor(null)
      }
    }, [mouseMode])

    const { onContextMenu, menuProps } = useContextMenu()

    const theme = useTheme()

    const handleContextMenu: MouseEventHandler = useCallback(
      (e) => {
        // Ctrl + Click is used to copy the selected notes
        if (e.ctrlKey) {
          return
        }

        if (mouseMode === "selection") {
          e.stopPropagation()
          onContextMenu(e)
          return
        }
      },
      [mouseMode, onContextMenu],
    )

    const onMouseDown: MouseEventHandler = useCallback(
      (e) => {
        if (mouseMode === "pencil" && (e.button === 0 || e.button === 2)) {
          const local = getLocal(e.nativeEvent)
          const hit = hitTestNotes(notesRef.current, local.x, local.y)
          if (hit !== null) {
            const { item, position } = hit
            e.stopPropagation()
            if (e.button === 2) {
              removeNote(item.id)
              setHoverCursor((prev) => (prev === null ? prev : null))
              return
            }
            const nativeEvent = e.nativeEvent
            if (nativeEvent.shiftKey) {
              if (getSelectedNoteIds().includes(item.id)) {
                removeNoteFromSelectionGesture(nativeEvent, item.id)
              } else {
                addNoteToSelectionGesture(nativeEvent, item.id)
              }
            } else {
              switch (position) {
                case "center":
                  dragNoteCenterGesture(nativeEvent, item)
                  break
                case "left":
                  dragNoteLeftGesture(nativeEvent, item)
                  break
                case "right":
                  dragNoteRightGesture(nativeEvent, item)
                  break
              }
            }
            return
          }
        }
        mouseHandler(e)
      },
      [
        mouseMode,
        getLocal,
        removeNote,
        getSelectedNoteIds,
        removeNoteFromSelectionGesture,
        addNoteToSelectionGesture,
        dragNoteCenterGesture,
        dragNoteLeftGesture,
        dragNoteRightGesture,
        mouseHandler,
      ],
    )

    const onMouseMove: MouseEventHandler = useCallback(
      (e) => {
        if (mouseMode !== "pencil") {
          setHoverCursor((prev) => (prev === null ? prev : null))
          return
        }
        const local = getLocal(e.nativeEvent)
        const hit = hitTestNotes(notesRef.current, local.x, local.y)
        if (e.nativeEvent.buttons === 2 && hit !== null) {
          e.stopPropagation()
          removeNote(hit.item.id)
          setHoverCursor((prev) => (prev === null ? prev : null))
          return
        }
        const nextCursor: NoteHoverCursor =
          hit === null
            ? null
            : hit.position === "left"
              ? "w-resize"
              : hit.position === "right"
                ? "e-resize"
                : "move"
        setHoverCursor((prev) => (prev === nextCursor ? prev : nextCursor))
      },
      [mouseMode, getLocal, removeNote],
    )

    const onMouseLeave: MouseEventHandler = useCallback(() => {
      setHoverCursor((prev) => (prev === null ? prev : null))
    }, [])

    useEffect(() => {
      setCanvasWidth(width)
    }, [width, setCanvasWidth])

    useEffect(() => {
      setCanvasHeight(height)
    }, [height, setCanvasHeight])

    const scrollXMatrix = useMemo(
      () => matrixFromTranslation(-scrollLeft, 0),
      [scrollLeft],
    )

    const scrollYMatrix = useMemo(
      () => matrixFromTranslation(0, -scrollTop),
      [scrollTop],
    )

    const scrollXYMatrix = useMemo(
      () => matrixFromTranslation(-scrollLeft, -scrollTop),
      [scrollLeft, scrollTop],
    )

    const style = useMemo(
      () => ({
        backgroundColor: theme.editorBackgroundColor,
      }),
      [theme],
    )

    return (
      <>
        <GLCanvas
          width={width}
          height={height}
          cursor={
            mouseMode === "pencil" ? (hoverCursor ?? "auto") : "crosshair"
          }
          style={style}
          onContextMenu={handleContextMenu}
          onMouseDown={onMouseDown}
          onMouseMove={onMouseMove}
          onMouseLeave={onMouseLeave}
        >
          <MemoTransform matrix={scrollYMatrix}>
            <Lines zIndex={0} />
          </MemoTransform>
          <MemoTransform matrix={scrollXMatrix}>
            <Beats height={height} beats={beats} zIndex={1} />
            <PlayheadCursor height={height} zIndex={5} />
          </MemoTransform>
          <MemoTransform matrix={scrollXYMatrix}>
            {ghostTrackIds.map((trackId) => (
              <GhostNotes key={trackId} trackId={trackId} zIndex={2} />
            ))}
            <Notes zIndex={3} notesRef={notesRef} />
            <NoteSelection zIndex={4} />
          </MemoTransform>
        </GLCanvas>
        <PianoSelectionContextMenu {...menuProps} />
      </>
    )
  },
)
