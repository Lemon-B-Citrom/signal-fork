import {
  MenuHotKey as HotKey,
  Menu,
  MenuDivider,
  MenuItem,
} from "@signal-app/ui"
import React, { type FC, useCallback, useState } from "react"
import { useTrimMidiEvents } from "../../actions"
import { useHistory } from "../../hooks/useHistory"
import { envString } from "../../localize/envString"
import { Localized } from "../../localize/useLocalization"
import { useEditMenuChildren } from "./EditMenuPortal"

export interface EditMenuProps {
  trigger: React.ReactNode
}

const _EditMenu: FC<EditMenuProps> = ({ trigger }) => {
  const { hasUndo, undo, hasRedo, redo } = useHistory()
  const trimMidiEvents = useTrimMidiEvents()
  const editMenuChildren = useEditMenuChildren()
  const [isOpen, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])

  const onClickUndo = useCallback(() => {
    close()
    undo()
  }, [close, undo])

  const onClickRedo = useCallback(() => {
    close()
    redo()
  }, [close, redo])

  const onClickTrimMidiEvents = useCallback(() => {
    close()
    trimMidiEvents()
  }, [close, trimMidiEvents])

  return (
    <Menu open={isOpen} onOpenChange={setOpen} trigger={trigger}>
      <MenuItem onClick={onClickUndo} disabled={!hasUndo}>
        <Localized name="undo" />
        <HotKey>{envString.cmdOrCtrl}+Z</HotKey>
      </MenuItem>

      <MenuItem onClick={onClickRedo} disabled={!hasRedo}>
        <Localized name="redo" />
        <HotKey>{envString.cmdOrCtrl}+Shift+Z</HotKey>
      </MenuItem>

      {editMenuChildren.map((entry) => (
        <React.Fragment key={entry.id}>{entry.children}</React.Fragment>
      ))}

      <MenuDivider />
      <MenuItem onClick={onClickTrimMidiEvents}>
        <Localized name="trim-midi-events" />
      </MenuItem>
    </Menu>
  )
}

export const EditMenu = React.memo(_EditMenu)
