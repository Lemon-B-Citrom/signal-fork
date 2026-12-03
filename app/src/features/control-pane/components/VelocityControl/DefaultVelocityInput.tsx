import styled from "@emotion/styled"
import {
  type FC,
  type KeyboardEvent,
  type MouseEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react"
import { usePianoRoll } from "../../../piano-roll/hooks/usePianoRoll"

const MIN_VELOCITY = 1
const MAX_VELOCITY = 127
const DEFAULT_VELOCITY = 100

const Input = styled.input`
  box-sizing: border-box;
  width: calc(100% - 6px);
  height: calc(100% - 6px);
  margin: 3px;
  padding: 0;
  border: 1px solid var(--color-divider);
  border-left: 2px solid var(--color-theme);
  border-radius: 3px;
  background: var(--color-background-secondary);
  color: var(--color-text);
  font-size: 0.75rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  text-align: center;
  outline: none;
  appearance: textfield;

  &::-webkit-outer-spin-button,
  &::-webkit-inner-spin-button {
    appearance: none;
    margin: 0;
  }

  &:hover {
    border-color: var(--color-text-secondary);
    background: var(--color-highlight);
  }

  &:focus {
    border-color: var(--color-theme);
    background: var(--color-background);
  }
`

export const DefaultVelocityInput: FC = () => {
  const { newNoteVelocity, setNewNoteVelocity } = usePianoRoll()
  const [draft, setDraft] = useState(() => String(newNoteVelocity))
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (document.activeElement !== inputRef.current) {
      setDraft(String(newNoteVelocity))
    }
  }, [newNoteVelocity])

  const commit = useCallback(() => {
    const value = Number.parseInt(draft, 10)

    if (Number.isNaN(value)) {
      setDraft(String(newNoteVelocity))
      return
    }

    const clamped = Math.max(MIN_VELOCITY, Math.min(MAX_VELOCITY, value))
    setNewNoteVelocity(clamped)
    setDraft(String(clamped))
  }, [draft, newNoteVelocity, setNewNoteVelocity])

  const onKeyDown = useCallback(
    (e: KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") {
        e.preventDefault()
        commit()
      } else if (e.key === "Escape") {
        e.preventDefault()
        setDraft(String(newNoteVelocity))
      }
    },
    [commit, newNoteVelocity],
  )

  const resetToDefault = useCallback(() => {
    setNewNoteVelocity(DEFAULT_VELOCITY)
    setDraft(String(DEFAULT_VELOCITY))
  }, [setNewNoteVelocity])

  const onContextMenu = useCallback(
    (e: MouseEvent<HTMLInputElement>) => {
      e.preventDefault()
      resetToDefault()
    },
    [resetToDefault],
  )

  const onMouseDown = useCallback(
    (e: MouseEvent<HTMLInputElement>) => {
      if (e.button === 2) {
        e.preventDefault()
        resetToDefault()
      }
    },
    [resetToDefault],
  )

  return (
    <Input
      ref={inputRef}
      type="number"
      inputMode="numeric"
      min={MIN_VELOCITY}
      max={MAX_VELOCITY}
      aria-label="Default velocity"
      title="Default velocity (right-click to reset to 100)"
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onContextMenu={onContextMenu}
      onKeyDown={onKeyDown}
      onMouseDown={onMouseDown}
    />
  )
}
