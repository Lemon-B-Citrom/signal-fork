import { app } from "electron"
import { statSync } from "fs"
import { resolve } from "path"

const isFile = (filePath: string) => {
  try {
    return statSync(filePath).isFile()
  } catch {
    return false
  }
}

const findFileArgument = (
  argv: readonly string[],
  startIndex: number,
  baseDir: string,
) => {
  for (const arg of argv.slice(startIndex)) {
    // Ignore switches such as --remote-debugging-port, which would otherwise be
    // mistaken for a file to open.
    if (arg.startsWith("-")) continue
    const filePath = resolve(baseDir, arg)
    if (isFile(filePath)) return filePath
  }
  return null
}

export const getArgument = () =>
  findFileArgument(process.argv, app.isPackaged ? 1 : 2, process.cwd())

// Used for the second-instance event, where argv belongs to the other process
// and relative paths are relative to its working directory.
export const getArgumentFromArgv = (
  argv: readonly string[],
  workingDirectory?: string,
) =>
  findFileArgument(
    argv,
    app.isPackaged ? 1 : 2,
    workingDirectory || process.cwd(),
  )
