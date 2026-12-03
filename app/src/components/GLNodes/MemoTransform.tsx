import { TransformContext, useTransform } from "@ryohey/webgl-react"
import { mat4 } from "gl-matrix"
import { type FC, memo, type ReactNode, useMemo } from "react"

export const MemoTransform: FC<{
  matrix: mat4
  children: ReactNode
}> = memo(({ matrix, children }) => {
  const transform = useTransform()
  const value = useMemo(() => {
    const out = mat4.create()
    mat4.multiply(out, transform, matrix)
    return out
  }, [transform, matrix])

  return (
    <TransformContext.Provider value={value}>
      {children}
    </TransformContext.Provider>
  )
})
