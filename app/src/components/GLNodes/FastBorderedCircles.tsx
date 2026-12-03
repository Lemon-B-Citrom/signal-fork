import {
  BorderedCircles,
  GLFallback,
  GLNode,
  Shader,
  uniformMat4,
  uniformVec4,
  useTransform,
} from "@ryohey/webgl-react"
import type { Rect } from "@signal-app/geometry"
import type { vec4 } from "gl-matrix"
import { type FC, memo } from "react"
import { FastRectBuffer } from "./FastRectangles"

const FastBorderedCircleShader = (gl: WebGL2RenderingContext) =>
  new Shader(
    gl,
    `#version 300 es
    precision lowp float;
    in vec4 position;
    in vec4 bounds; // x, y, width, height

    uniform mat4 transform;
    out vec4 vBounds;
    out vec2 vPosition;

    void main() {
      vec4 transformedPosition = vec4((position.xy * bounds.zw + bounds.xy), position.zw);
      gl_Position = transform * transformedPosition;
      vBounds = bounds;
      vPosition = transformedPosition.xy;
    }
    `,
    `#version 300 es
    precision lowp float;

    uniform vec4 fillColor;
    uniform vec4 strokeColor;

    in vec4 vBounds;
    in vec2 vPosition;

    out vec4 outColor;

    void main() {
      float border = 1.0;

      float r = vBounds.w / 2.0;
      vec2 center = vBounds.xy + vBounds.zw / 2.0;
      float len = length(vPosition - center);

      if (len < r - border) {
        outColor = fillColor;
      } else if (len < r) {
        outColor = strokeColor;
      }
    }
    `,
    {
      position: { size: 2, type: gl.FLOAT },
      bounds: { size: 4, type: gl.FLOAT, divisor: 1 },
    },
    {
      transform: uniformMat4(),
      fillColor: uniformVec4(),
      strokeColor: uniformVec4(),
    },
    (vertexArray) => new FastRectBuffer(vertexArray),
  )

export interface FastBorderedCirclesProps {
  rects: Rect[]
  fillColor: vec4
  strokeColor: vec4
  zIndex: number
}

export const FastBorderedCircles: FC<FastBorderedCirclesProps> = memo(
  (props) => (
    <GLFallback
      component={_FastBorderedCircles}
      fallback={BorderedCircles}
      {...props}
    />
  ),
)

const _FastBorderedCircles: FC<FastBorderedCirclesProps> = ({
  rects,
  fillColor,
  strokeColor,
  zIndex = 0,
}) => {
  const transform = useTransform()

  return (
    <GLNode
      shader={FastBorderedCircleShader}
      uniforms={{ transform, fillColor, strokeColor }}
      buffer={rects}
      zIndex={zIndex}
    />
  )
}
