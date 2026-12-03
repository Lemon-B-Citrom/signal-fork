import { useTheme } from "@emotion/react"
import { GLFallback, GLNode, useTransform } from "@ryohey/webgl-react"
import type { Rect } from "@signal-app/geometry"
import type { VelocityItem } from "@signal-app/velocity-editor"
import Color from "color"
import { memo, useCallback, useMemo } from "react"
import { colorToVec4, enhanceContrast } from "../../../../gl/color"
import { useTickScroll } from "../../../../hooks/useTickScroll"
import { usePianoRoll } from "../../../piano-roll/hooks/usePianoRoll"
import { VELOCITY_BAR_WIDTH } from "../../entities/VelocityConstants"
import type { VelocityTransform } from "../../entities/VelocityTransform"
import { useVelocityItems } from "../../hooks/useVelocityItems"
import { LegacyVelocityItems } from "./LegacyVelocityItems"
import { type IVelocityData, VelocityShader } from "./VelocityShader"

export interface VelocityItemsProps {
  velocityTransform: VelocityTransform
  zIndex?: number
}

export const VelocityItems = memo(function VelocityItems({
  velocityTransform,
  ...props
}: VelocityItemsProps) {
  const velocityItems = useVelocityItems()
  const { transform } = useTickScroll()
  const { selectedNoteIds } = usePianoRoll()
  const selectedNoteIdSet = useMemo(
    () => new Set(selectedNoteIds),
    [selectedNoteIds],
  )

  const transformEvent = useCallback(
    (item: VelocityItem) => {
      const x = transform.getX(item.tick)
      return {
        id: item.id,
        x,
        y: velocityTransform.getY(item.velocity),
        width: VELOCITY_BAR_WIDTH,
        height: velocityTransform.getHeight(item.velocity),
        isSelected: selectedNoteIdSet.has(item.id),
      }
    },
    [selectedNoteIdSet, transform, velocityTransform],
  )

  const items = useMemo(
    () => velocityItems.map(transformEvent),
    [velocityItems, transformEvent],
  )

  return (
    <GLFallback
      component={_VelocityItems}
      fallback={LegacyVelocityItems}
      rects={items}
      {...props}
    />
  )
})

const _VelocityItems = ({
  rects,
  zIndex = 0,
}: {
  rects: (Rect & IVelocityData)[]
  zIndex?: number
}) => {
  const projectionMatrix = useTransform()
  const theme = useTheme()
  const { strokeColor, activeColor, selectedColor } = useMemo(() => {
    const baseColor = Color(theme.themeColor)
    return {
      strokeColor: colorToVec4(
        enhanceContrast(baseColor, theme.isLightContent, 0.3),
      ),
      activeColor: colorToVec4(baseColor),
      selectedColor: colorToVec4(baseColor.lighten(0.7)),
    }
  }, [theme])

  return (
    <GLNode
      shader={VelocityShader}
      uniforms={{
        projectionMatrix,
        strokeColor,
        activeColor,
        selectedColor,
      }}
      buffer={rects}
      zIndex={zIndex}
    />
  )
}
