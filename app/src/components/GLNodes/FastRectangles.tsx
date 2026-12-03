import {
  GLFallback,
  GLNode,
  type InstancedBuffer,
  Rectangles,
  rectToTriangles,
  Shader,
  uniformMat4,
  uniformVec4,
  useTransform,
  type VertexArray,
} from "@ryohey/webgl-react"
import type { Rect } from "@signal-app/geometry"
import type { vec4 } from "gl-matrix"
import { type FC, memo } from "react"

export class FastRectBuffer
  implements InstancedBuffer<Rect[], "position" | "bounds">
{
  private _instanceCount = 0
  private boundsBuffer = new Float32Array(0)
  private lastRects: Rect[] | null = null

  constructor(readonly vertexArray: VertexArray<"position" | "bounds">) {
    this.vertexArray.updateBuffer(
      "position",
      new Float32Array(rectToTriangles({ x: 0, y: 0, width: 1, height: 1 })),
    )
  }

  update(rects: Rect[]) {
    if (this.lastRects === rects) {
      return
    }
    this.lastRects = rects

    if (this.boundsBuffer.length < rects.length * 4) {
      this.boundsBuffer = new Float32Array(rects.length * 4)
    }

    for (let i = 0; i < rects.length; i++) {
      const r = rects[i]
      this.boundsBuffer[i * 4 + 0] = r.x
      this.boundsBuffer[i * 4 + 1] = r.y
      this.boundsBuffer[i * 4 + 2] = r.width
      this.boundsBuffer[i * 4 + 3] = r.height
    }

    this.vertexArray.updateBuffer(
      "bounds",
      this.boundsBuffer.subarray(0, rects.length * 4),
    )
    this._instanceCount = rects.length
  }

  get vertexCount() {
    return 6
  }

  get instanceCount() {
    return this._instanceCount
  }
}

const FastRectangleShader = (gl: WebGL2RenderingContext) =>
  new Shader(
    gl,
    `#version 300 es
    precision lowp float;
    layout (location = 0) in vec4 position;
    layout (location = 1) in vec4 bounds;
    uniform mat4 transform;

    void main() {
      vec4 transformedPosition = vec4((position.xy * bounds.zw + bounds.xy), position.zw);
      gl_Position = transform * transformedPosition;
    }
    `,
    `#version 300 es
    precision lowp float;
    uniform vec4 color;
    out vec4 outColor;

    void main() {
      outColor = color;
    }
    `,
    {
      position: { size: 2, type: gl.FLOAT },
      bounds: { size: 4, type: gl.FLOAT, divisor: 1 },
    },
    {
      transform: uniformMat4(),
      color: uniformVec4(),
    },
    (vertexArray) => new FastRectBuffer(vertexArray),
  )

export interface FastRectanglesProps {
  rects: Rect[]
  color: vec4
  zIndex?: number
}

export const FastRectangles: FC<FastRectanglesProps> = memo((props) => (
  <GLFallback component={_FastRectangles} fallback={Rectangles} {...props} />
))

const _FastRectangles: FC<FastRectanglesProps> = ({
  rects,
  color,
  zIndex = 0,
}) => {
  const transform = useTransform()

  return (
    <GLNode
      shader={FastRectangleShader}
      uniforms={{ transform, color }}
      buffer={rects}
      zIndex={zIndex}
    />
  )
}
