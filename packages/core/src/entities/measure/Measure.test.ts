import { describe, expect, it } from "vitest"
import { Measure } from "./Measure"

describe("Measure", () => {
  describe("getMeasureNumber", () => {
    const timebase = 480

    it("returns a 1-based measure number for a default 4/4 song", () => {
      const measures = Measure.fromTimeSignatures([], timebase)

      expect(Measure.getMeasureNumber(measures, 0, timebase)).toBe(1)
      expect(Measure.getMeasureNumber(measures, 1919, timebase)).toBe(1)
      expect(Measure.getMeasureNumber(measures, 1920, timebase)).toBe(2)
      expect(Measure.getMeasureNumber(measures, 3840, timebase)).toBe(3)
    })

    it("accounts for time signature changes", () => {
      const measures = Measure.fromTimeSignatures(
        [
          { tick: 0, numerator: 4, denominator: 4 },
          { tick: 1920, numerator: 3, denominator: 4 },
        ],
        timebase,
      )

      expect(Measure.getMeasureNumber(measures, 1919, timebase)).toBe(1)
      expect(Measure.getMeasureNumber(measures, 1920, timebase)).toBe(2)
      // The 3/4 measure starting at 1920 lasts 1440 ticks.
      expect(Measure.getMeasureNumber(measures, 3359, timebase)).toBe(2)
      expect(Measure.getMeasureNumber(measures, 3360, timebase)).toBe(3)
    })

    it("falls back to 4/4 for empty measures and honors the timebase", () => {
      // At timebase 960 a 4/4 measure lasts 3840 ticks.
      expect(Measure.getMeasureNumber([], 0, 960)).toBe(1)
      expect(Measure.getMeasureNumber([], 1919, 960)).toBe(1)
      expect(Measure.getMeasureNumber([], 1920, 960)).toBe(1)
      expect(Measure.getMeasureNumber([], 3840, 960)).toBe(2)
    })
  })
})
