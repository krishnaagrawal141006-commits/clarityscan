import { useRef, useCallback, useEffect } from 'react'
import {
  ZoomIn, ZoomOut, Move, Maximize2, Layers,
  Crosshair, Sun, Contrast, RotateCcw, Scan
} from 'lucide-react'
import useStore from '../../store/useStore'

export default function ViewerCanvas({ imageUrl }) {
  const {
    viewerState,
    setZoom, setPan, setSlice, setBrightness, setContrast,
    toggleOverlay, toggleCrosshair, setActiveTool, resetViewer,
  } = useStore()

  const { zoom, pan, slice, brightness, contrast, showOverlay, showCrosshair, activeTool } = viewerState

  const isDragging = useRef(false)
  const lastPos = useRef({ x: 0, y: 0 })

  const handleWheel = useCallback((e) => {
    e.preventDefault()
    const delta = e.deltaY < 0 ? 0.1 : -0.1
    setZoom(zoom + delta * zoom)
  }, [zoom, setZoom])

  const handleMouseDown = useCallback((e) => {
    isDragging.current = true
    lastPos.current = { x: e.clientX, y: e.clientY }
  }, [])

  const handleMouseMove = useCallback((e) => {
    if (!isDragging.current) return
    const dx = e.clientX - lastPos.current.x
    const dy = e.clientY - lastPos.current.y
    lastPos.current = { x: e.clientX, y: e.clientY }
    setPan({ x: pan.x + dx, y: pan.y + dy })
  }, [pan, setPan])

  const handleMouseUp = useCallback(() => {
    isDragging.current = false
  }, [])

  // Simulated brightness/contrast from slice slider
  const filterStr = `brightness(${brightness / 100}) contrast(${contrast / 100}) ${
    slice < 30 ? 'hue-rotate(10deg)' : slice > 70 ? 'hue-rotate(-10deg)' : ''
  }`

  const transformStr = `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`

  if (!imageUrl) {
    return (
      <div className="viewer-container">
        <div className="viewer-placeholder">
          <Scan />
          <p>No scan loaded</p>
          <p style={{ fontSize: 12, opacity: 0.4 }}>Upload a scan to view it here</p>
        </div>
      </div>
    )
  }

  return (
    <div className="viewer-container">
      {/* Main canvas */}
      <div
        className="viewer-canvas-wrap"
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        style={{ cursor: activeTool === 'pan' ? 'grab' : 'crosshair' }}
      >
        <img
          className="viewer-image"
          src={imageUrl}
          alt="MRI Scan"
          draggable={false}
          style={{
            transform: transformStr,
            filter: filterStr,
            transition: isDragging.current ? 'none' : 'transform 0.1s ease',
          }}
        />

        {showOverlay && <div className="viewer-overlay-grid" />}
        {showCrosshair && (
          <>
            <div className="viewer-crosshair-h" />
            <div className="viewer-crosshair-v" />
          </>
        )}
      </div>

      {/* HUD Labels */}
      <div className="viewer-hud top-left">
        ClarityScan v2 | AXIAL<br />
        Zoom: {(zoom * 100).toFixed(0)}%
      </div>
      <div className="viewer-hud top-right">
        W:{viewerState.windowLevel.window} / L:{viewerState.windowLevel.level}
      </div>
      <div className="viewer-hud bottom-left">
        Slice: {slice}/100
      </div>
      <div className="viewer-hud bottom-right">
        B:{brightness}% C:{contrast}%
      </div>

      {/* Toolbar strip */}
      <div className="viewer-toolbar-strip">
        <button
          className={`viewer-tool-btn ${activeTool === 'pan' ? 'active' : ''}`}
          onClick={() => setActiveTool('pan')}
          title="Pan"
        >
          <Move />
        </button>
        <button
          className="viewer-tool-btn"
          onClick={() => setZoom(zoom * 1.2)}
          title="Zoom In"
        >
          <ZoomIn />
        </button>
        <button
          className="viewer-tool-btn"
          onClick={() => setZoom(zoom / 1.2)}
          title="Zoom Out"
        >
          <ZoomOut />
        </button>
        <button
          className="viewer-tool-btn"
          onClick={resetViewer}
          title="Fit to Screen"
        >
          <Maximize2 />
        </button>
        <div className="viewer-divider" />
        <button
          className={`viewer-tool-btn ${showOverlay ? 'active' : ''}`}
          onClick={toggleOverlay}
          title="Toggle Overlay Grid"
        >
          <Layers />
        </button>
        <button
          className={`viewer-tool-btn ${showCrosshair ? 'active' : ''}`}
          onClick={toggleCrosshair}
          title="Toggle Crosshair"
        >
          <Crosshair />
        </button>
        <div className="viewer-divider" />
        <button
          className="viewer-tool-btn"
          onClick={() => setBrightness(Math.min(200, brightness + 10))}
          title="Brightness +"
        >
          <Sun />
        </button>
        <button
          className="viewer-tool-btn"
          onClick={() => setContrast(Math.min(200, contrast + 10))}
          title="Contrast +"
        >
          <Contrast />
        </button>
        <button
          className="viewer-tool-btn"
          onClick={resetViewer}
          title="Reset"
        >
          <RotateCcw />
        </button>
      </div>

      {/* Slice slider */}
      <div className="slice-control">
        <span className="slice-label">Slice</span>
        <input
          type="range"
          min={0}
          max={100}
          value={slice}
          onChange={(e) => setSlice(Number(e.target.value))}
          className="slice-slider"
        />
        <span className="slice-label">{slice}</span>
      </div>
    </div>
  )
}
