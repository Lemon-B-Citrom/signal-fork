# Control Pane Feature

## Purpose

The pane below the piano roll. Edits note velocity and continuous values, such as pitch bend and controllers.

## Entry Point

`ControlPane` is the feature's root component. It shows the velocity lane or a value lane for the selected mode, and provides the matching editor to it.

## Responsibilities

- Switch between the velocity lane and value lanes.
- Draw and edit values with pencil, curve, and selection tools.
- Set selected notes from the velocity axis labels or endpoint dots.
- Edit the default velocity from the input in the tab bar's axis gutter.
- Copy, paste, and delete selected points.

## Design Notes

- Value lanes use the control editor package. The velocity lane uses the velocity editor package. Neither uses the piano roll's editor.
- The velocity lane uses the same pencil/line/curve modes as value lanes in pencil mode. Selection mode continues to paint.
- The default velocity input writes `newNoteVelocity` only; it does not edit notes or push undo history. Right-click it to reset to 100.
- Velocity axis labels use tall, non-overlapping click bands; short lanes drop labels rather than shrinking the bands below a usable height.
- One undo entry is recorded per paint, bar-drag, curve, or axis gesture. Gestures that change no notes add no history.
- Chosen lanes persist across sessions.
- Selection state is part of undo and redo.
