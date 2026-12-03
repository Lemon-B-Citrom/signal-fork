import type { VelocityEditor } from "@signal-app/velocity-editor"
import { describe, expect, it, vi } from "vitest"
import { getNotesInTickRange } from "./getNotesInTickRange"

const note = (id: number, tick: number) => ({ id, tick, velocity: 64 })

describe("getNotesInTickRange", () => {
  it("queries a half-open range but filters to the inclusive boundary", () => {
    const notes = [note(1, 0), note(2, 5), note(3, 6)]
    const getNotesStartingInRange = vi.fn(() => notes)
    const editor = {
      getNotesStartingInRange,
    } as unknown as VelocityEditor

    const result = getNotesInTickRange(editor, 0, 5, new Set())

    expect(getNotesStartingInRange).toHaveBeenCalledWith([0, 6])
    expect(result).toEqual([note(1, 0), note(2, 5)])
  })

  it("filters a fractional end tick past the last integer note", () => {
    const notes = [note(1, 5), note(2, 6)]
    const getNotesStartingInRange = vi.fn(() => notes)
    const editor = {
      getNotesStartingInRange,
    } as unknown as VelocityEditor

    const result = getNotesInTickRange(editor, 0, 5.5, new Set())

    expect(getNotesStartingInRange).toHaveBeenCalledWith([0, 6.5])
    expect(result).toEqual([note(1, 5)])
  })

  it("applies the selection policy when notes are selected", () => {
    const notes = [note(1, 0), note(2, 5)]
    const editor = {
      getNotesStartingInRange: vi.fn(() => notes),
    } as unknown as VelocityEditor

    expect(getNotesInTickRange(editor, 0, 5, new Set([2]))).toEqual([
      note(2, 5),
    ])
  })
})
