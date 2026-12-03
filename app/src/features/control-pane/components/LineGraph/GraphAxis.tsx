import styled from "@emotion/styled"
import React, { type FC } from "react"

const Parent = styled.div`
  text-align: right;
  padding-right: 0.3em;
  box-sizing: border-box;
`

const Values = styled.div`
  position: relative;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
`

const Value = styled.div`
  padding: 0.3em;
  font-size: 90%;
  color: var(--color-text-secondary);

  &:hover {
    background: var(--color-highlight);
    cursor: default;
  }
`

const ProportionalValues = styled(Values)`
  display: block;
`

const ProportionalValue = styled(Value)`
  position: absolute;
  left: 0;
  /*
   * Keep the label hit box out of the marker column at the right edge.
   * This is 1.125 parent em at the 90% font size, clearing the marker's
   * 1.05 parent em horizontal hit extension.
   */
  right: 1.25em;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding: 0 0.3em;
  /* Kept below the 14px minimum label spacing; short lanes drop labels. */
  line-height: 0.95;
  transform: translateY(-50%);
`

const Marker = styled.div`
  position: absolute;
  right: 0.3em;
  width: 0.4em;
  height: 0.4em;
  border-radius: 50%;
  background: var(--color-text-secondary);
  transform: translateY(-50%);
  cursor: default;

  /* Keep the hit area horizontal so the 127 dot cannot cover the 120 label. */
  &::after {
    content: "";
    position: absolute;
    inset: 0 -0.35em;
  }

  &:hover {
    background: var(--color-text);
  }
`

export interface GraphAxisProps {
  width: number
  /** Used to drop labels that would overlap at short lane heights. */
  height?: number
  values: number[]
  valueFormatter?: (value: number) => string
  onClick: (value: number) => void
  maxValue?: number
  /** Only rendered in the proportional (maxValue) layout. */
  markers?: number[]
}

const MIN_LABEL_SPACING_PX = 14
const MIN_LABEL_HIT_HEIGHT_PX = 14

const getLabelHitHeights = (
  values: number[],
  maxValue: number,
  height: number,
) => {
  const positions = values.map((value) => (1 - value / maxValue) * height)
  const heights = new Map<number, number>()

  values.forEach((value, index) => {
    const y = positions[index]
    const previousY = index === 0 ? height : positions[index - 1]
    const nextY = index === values.length - 1 ? 0 : positions[index + 1]
    const upperBoundary = index === values.length - 1 ? 0 : (y + nextY) / 2
    const lowerBoundary = index === 0 ? height : (y + previousY) / 2
    const halfHeight = Math.min(
      y - upperBoundary,
      lowerBoundary - y,
      y,
      height - y,
    )
    heights.set(value, Math.max(MIN_LABEL_HIT_HEIGHT_PX, halfHeight * 2))
  })

  return heights
}

const getVisibleLabels = (
  values: number[],
  maxValue: number,
  height: number | undefined,
) => {
  if (height === undefined || maxValue <= 0) {
    return values
  }
  const visible: number[] = []
  let previous: number | undefined
  for (const value of values) {
    if (
      previous === undefined ||
      ((value - previous) / maxValue) * height >= MIN_LABEL_SPACING_PX
    ) {
      visible.push(value)
      previous = value
    }
  }
  return visible
}

export const GraphAxis: FC<GraphAxisProps> = React.memo(
  ({
    width,
    height,
    values,
    valueFormatter = (v: number) => v.toString(),
    onClick,
    maxValue,
    markers,
  }) => {
    if (maxValue === undefined) {
      return (
        <Parent style={{ width }}>
          <Values>
            {values
              .slice()
              .reverse()
              .map((value) => (
                <Value
                  key={value}
                  className="AxisValue"
                  onClick={() => onClick(value)}
                >
                  {valueFormatter(value)}
                </Value>
              ))}
          </Values>
        </Parent>
      )
    }

    const percent = (value: number) =>
      Math.max(0, Math.min(100, (1 - value / maxValue) * 100))

    const visibleLabels = getVisibleLabels(values, maxValue, height)
    const labelHitHeights =
      height === undefined || maxValue <= 0
        ? undefined
        : getLabelHitHeights(visibleLabels, maxValue, height)

    return (
      <Parent style={{ width }}>
        <ProportionalValues>
          {visibleLabels.map((value) => (
            <ProportionalValue
              key={`label-${value}`}
              className="AxisValue"
              style={{
                top: `${percent(value)}%`,
                height: labelHitHeights?.get(value),
              }}
              onClick={() => onClick(value)}
            >
              {valueFormatter(value)}
            </ProportionalValue>
          ))}
          {markers?.map((value) => (
            <Marker
              key={`marker-${value}`}
              role="button"
              aria-label={valueFormatter(value)}
              title={valueFormatter(value)}
              style={{
                top: `clamp(0.3em, ${percent(value)}%, calc(100% - 0.3em))`,
              }}
              onClick={() => onClick(value)}
            />
          ))}
        </ProportionalValues>
      </Parent>
    )
  },
)
