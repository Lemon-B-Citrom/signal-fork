import { useTheme } from "@emotion/react"
import styled from "@emotion/styled"
import useComponentSize from "@rehooks/component-size"
import type { TrackId } from "@signal-app/core"
import { clamp } from "lodash"
import { type FC, memo, useCallback, useEffect, useMemo, useRef } from "react"
import { useSelectTrack } from "../../../actions"
import { Layout, WHEEL_SCROLL_RATE } from "../../../Constants"
import {
  HorizontalScaleScrollBar,
  VerticalScaleScrollBar,
} from "../../../components/inputs/ScaleScrollBar"
import { BAR_WIDTH } from "../../../components/inputs/ScrollBar"
import { isTouchPadEvent } from "../../../helpers/touchpad"
import { useContextMenu } from "../../../hooks/useContextMenu"
import { useRouter } from "../../../hooks/useRouter"
import { useSong } from "../../../hooks/useSong"
import { useTickScroll } from "../../../hooks/useTickScroll"
import { Ruler } from "../../ruler"
import { TrackName } from "../../track-list/components/TrackName"
import { useArrangeNoteTransform } from "../hooks/useArrangeNoteTransform"
import { useArrangeView } from "../hooks/useArrangeView"
import { useRulerSelectionGesture } from "../hooks/useRulerSelectionGesture"
import { useTrackScroll } from "../hooks/useTrackScroll"
import { ArrangeContextMenu } from "./ArrangeContextMenu"
import { ArrangeTrackContextMenu } from "./ArrangeTrackContextMenu"
import { ArrangeViewCanvas } from "./canvas/ArrangeViewCanvas"

const Wrapper = styled.div`
  flex-grow: 1;
  display: flex;
  flex-direction: row;
  position: relative;
  background: var(--color-background);
  overflow: hidden;
`

const LeftTopSpace = styled.div`
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: var(--size-ruler-height);
  box-sizing: border-box;
  border-bottom: 1px solid var(--color-divider);
  background: var(--color-background);
`

const LeftBottomSpace = styled.div`
  position: absolute;
  left: 0;
  bottom: 0;
  width: 100%;
  background: var(--color-background);
`

const TrackHeader = styled.div`
  width: 8rem;
  padding: 0 0.5rem;
  box-sizing: border-box;
  display: flex;
  border-bottom: 1px solid var(--color-divider);
  align-items: center;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  background: var(--color-background);

  &[data-selected="true"] {
    background-color: var(--color-background-secondary);
  }
`

const HeaderList = styled.div`
  position: relative;
  border-right: 1px solid var(--color-divider);
`

const ArrangeHeaderList: FC<{
  onOpenTrack: (trackId: TrackId) => void
  onTrackContextMenu: (e: React.MouseEvent<HTMLDivElement>) => void
}> = memo(({ onOpenTrack, onTrackContextMenu }) => {
  const { selectedTrackIndex, setSelectedTrackIndex } = useArrangeView()
  const { tracks } = useSong()
  const { trackHeight, scrollTop } = useTrackScroll()

  const translateStyle = useMemo(
    () => ({
      marginTop: Layout.rulerHeight,
      transform: `translateY(${-scrollTop}px)`,
    }),
    [scrollTop],
  )

  return (
    <HeaderList>
      <div style={translateStyle}>
        {tracks.map((t, i) => (
          <TrackHeader
            style={{ height: trackHeight }}
            key={t.id}
            data-selected={i === selectedTrackIndex}
            onClick={() => setSelectedTrackIndex(i)}
            onDoubleClick={() => onOpenTrack(t.id)}
            onContextMenu={(e) => {
              setSelectedTrackIndex(i)
              onTrackContextMenu(e)
            }}
          >
            <TrackName trackId={t.id} />
          </TrackHeader>
        ))}
      </div>
      <LeftBottomSpace style={{ height: BAR_WIDTH }} />
    </HeaderList>
  )
})

const ArrangeHorizontalScrollBar: FC = () => {
  const {
    scrollLeft,
    contentWidth,
    setScrollLeftInPixels,
    setAutoScroll,
    setScaleX,
    scaleAroundPointX,
  } = useTickScroll()

  const setScrollLeft = useCallback(
    (v: number) => {
      setScrollLeftInPixels(v)
      setAutoScroll(false)
    },
    [setScrollLeftInPixels, setAutoScroll],
  )
  const onClickScaleUpHorizontal = useCallback(
    () => scaleAroundPointX(0.2, 0),
    [scaleAroundPointX],
  )
  const onClickScaleDownHorizontal = useCallback(
    () => scaleAroundPointX(-0.2, 0),
    [scaleAroundPointX],
  )
  const onClickScaleResetHorizontal = useCallback(
    () => setScaleX(1),
    [setScaleX],
  )

  return (
    <div
      style={{
        width: `calc(100% - ${BAR_WIDTH}px)`,
        position: "absolute",
        bottom: 0,
      }}
    >
      <HorizontalScaleScrollBar
        scrollOffset={scrollLeft}
        contentLength={contentWidth}
        onScroll={setScrollLeft}
        onClickScaleUp={onClickScaleUpHorizontal}
        onClickScaleDown={onClickScaleDownHorizontal}
        onClickScaleReset={onClickScaleResetHorizontal}
      />
    </div>
  )
}

const ArrangeVerticalScrollBar: FC = () => {
  const { contentHeight, scaleY, scrollTop, setScrollTop, setScaleY } =
    useTrackScroll()

  const onClickScaleUpVertical = useCallback(
    () => setScaleY(scaleY * (1 + 0.2)),
    [setScaleY, scaleY],
  )
  const onClickScaleDownVertical = useCallback(
    () => setScaleY(scaleY * (1 - 0.2)),
    [setScaleY, scaleY],
  )
  const onClickScaleResetVertical = useCallback(() => setScaleY(1), [setScaleY])

  return (
    <div
      style={{
        height: `calc(100% - ${BAR_WIDTH}px)`,
        position: "absolute",
        top: 0,
        right: 0,
      }}
    >
      <VerticalScaleScrollBar
        scrollOffset={scrollTop}
        contentLength={contentHeight - BAR_WIDTH}
        onScroll={setScrollTop}
        onClickScaleUp={onClickScaleUpVertical}
        onClickScaleDown={onClickScaleDownVertical}
        onClickScaleReset={onClickScaleResetVertical}
      />
    </div>
  )
}

export const ArrangeView: FC = () => {
  const { transform } = useArrangeNoteTransform()
  const { scaleY, setCanvasHeight, setScrollTop, setScaleY } = useTrackScroll()
  const { setCanvasWidth, setScrollLeftInPixels, scaleAroundPointX } =
    useTickScroll()

  const { setPath } = useRouter()
  const selectTrack = useSelectTrack()
  const rulerSelectionGesture = useRulerSelectionGesture()

  const ref = useRef(null)
  const size = useComponentSize(ref)

  const containerWidth = size.width

  const theme = useTheme()

  useEffect(() => {
    setCanvasWidth(containerWidth)
  }, [containerWidth, setCanvasWidth])

  useEffect(() => {
    setCanvasHeight(size.height)
  }, [size.height, setCanvasHeight])

  const { onContextMenu, menuProps } = useContextMenu()
  const { onContextMenu: onTrackContextMenu, menuProps: trackMenuProps } =
    useContextMenu()

  const onWheel = useCallback(
    (e: React.WheelEvent) => {
      if (e.shiftKey && (e.altKey || e.ctrlKey)) {
        // vertical zoom
        let scaleYDelta = isTouchPadEvent(e.nativeEvent)
          ? 0.02 * e.deltaY
          : 0.01 * e.deltaX
        scaleYDelta = clamp(scaleYDelta, -0.15, 0.15) // prevent acceleration to zoom too fast
        setScaleY(scaleY * (1 + scaleYDelta))
      } else if (e.altKey || e.ctrlKey) {
        // horizontal zoom
        const scaleFactor = isTouchPadEvent(e.nativeEvent) ? 0.01 : -0.01
        const scaleXDelta = clamp(e.deltaY * scaleFactor, -0.15, 0.15) // prevent acceleration to zoom too fast
        scaleAroundPointX(scaleXDelta, e.nativeEvent.offsetX)
      } else {
        const scaleFactor = isTouchPadEvent(e.nativeEvent)
          ? 1
          : 20 * transform.pixelsPerKey * WHEEL_SCROLL_RATE
        const deltaY = e.deltaY * scaleFactor
        if (e.deltaX !== 0) {
          setScrollLeftInPixels((prev) => prev + e.deltaX)
        }
        if (deltaY !== 0) {
          setScrollTop((prev) => prev + deltaY)
        }
      }
    },
    [
      setScaleY,
      scaleY,
      scaleAroundPointX,
      transform.pixelsPerKey,
      setScrollLeftInPixels,
      setScrollTop,
    ],
  )

  const openTrack = useCallback(
    (trackId: TrackId) => {
      setPath("/track")
      selectTrack(trackId)
    },
    [setPath, selectTrack],
  )

  const rulerStyle = useMemo(
    () => ({
      background: theme.backgroundColor,
      borderBottom: `1px solid ${theme.dividerColor}`,
      boxSizing: "border-box" as const,
    }),
    [theme.backgroundColor, theme.dividerColor],
  )

  return (
    <Wrapper>
      <ArrangeHeaderList
        onOpenTrack={openTrack}
        onTrackContextMenu={onTrackContextMenu}
      />
      <LeftTopSpace />
      <div
        style={{
          display: "flex",
          flexGrow: 1,
          flexDirection: "column",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div
          ref={ref}
          onWheel={onWheel}
          style={{
            display: "flex",
            flexGrow: 1,
            flexDirection: "column",
            position: "relative",
            overflow: "hidden",
            background: theme.darkBackgroundColor,
          }}
        >
          <Ruler {...rulerSelectionGesture} style={rulerStyle} />
          <ArrangeViewCanvas
            width={containerWidth}
            onContextMenu={onContextMenu}
          />
        </div>
        <ArrangeHorizontalScrollBar />
      </div>
      <ArrangeVerticalScrollBar />
      <div
        style={{
          width: BAR_WIDTH,
          height: BAR_WIDTH,
          position: "absolute",
          bottom: 0,
          right: 0,
          background: theme.backgroundColor,
        }}
      />
      <ArrangeContextMenu {...menuProps} />
      <ArrangeTrackContextMenu {...trackMenuProps} />
    </Wrapper>
  )
}
