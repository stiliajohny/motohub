'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import mermaid from 'mermaid'

interface MermaidViewerProps {
  mermaidSource: string
}

/**
 * Interactive Mermaid diagram viewer with zoom and pan capabilities
 */
export default function MermaidViewer({ mermaidSource }: MermaidViewerProps) {
  const diagramRef = useRef<HTMLDivElement>(null)
  const viewportRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)

  const [scale, setScale] = useState(1)
  const [tx, setTx] = useState(0)
  const [ty, setTy] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const [lastDist, setLastDist] = useState<number | null>(null)
  const [touchMode, setTouchMode] = useState<'none' | 'pan' | 'pinch'>('none')

  const dragStateRef = useRef({
    startX: 0,
    startY: 0,
    startTx: 0,
    startTy: 0,
  })

  const touchStateRef = useRef({
    initialTouches: [] as Touch[],
    lastTouchTime: 0,
  })

  /**
   * Apply transform to viewport
   */
  const applyTransform = useCallback(() => {
    if (viewportRef.current) {
      viewportRef.current.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`
    }
  }, [tx, ty, scale])

  /**
   * Fit diagram to screen
   */
  const fitToScreen = useCallback(() => {
    if (!stageRef.current || !diagramRef.current) return

    const st = stageRef.current.getBoundingClientRect()
    const dg = diagramRef.current.getBoundingClientRect()

    if (!dg.width || !dg.height) return

    const svg = diagramRef.current.querySelector('svg')
    if (!svg) return

    const vb = svg.viewBox.baseVal
    const naturalW = vb && vb.width ? vb.width : dg.width
    const naturalH = vb && vb.height ? vb.height : dg.height

    const pad = 40
    const fitX = (st.width - pad) / naturalW
    const fitY = (st.height - pad) / naturalH
    const newScale = Math.min(fitX, fitY, 1)

    const newTx = (st.width - naturalW * newScale) / 2
    const newTy = (st.height - naturalH * newScale) / 2

    setScale(newScale)
    setTx(newTx)
    setTy(newTy)
  }, [])

  /**
   * Zoom at specific point
   */
  const zoomAt = useCallback(
    (clientX: number, clientY: number, zoomFactor: number) => {
      if (!stageRef.current) return

      const st = stageRef.current.getBoundingClientRect()
      const x = clientX - st.left
      const y = clientY - st.top

      const wx = (x - tx) / scale
      const wy = (y - ty) / scale

      const next = scale * zoomFactor
      const newScale = Math.max(0.05, Math.min(next, 6))

      const newTx = x - wx * newScale
      const newTy = y - wy * newScale

      setScale(newScale)
      setTx(newTx)
      setTy(newTy)
    },
    [scale, tx, ty]
  )

  /**
   * Reset view to initial state
   */
  const resetView = useCallback(() => {
    setScale(1)
    setTx(0)
    setTy(0)
    requestAnimationFrame(() => fitToScreen())
  }, [fitToScreen])

  /**
   * Zoom in at center
   */
  const zoomIn = useCallback(() => {
    if (!stageRef.current) return
    const st = stageRef.current.getBoundingClientRect()
    zoomAt(
      st.left + st.width / 2,
      st.top + st.height / 2,
      1.2
    )
  }, [zoomAt])

  /**
   * Zoom out at center
   */
  const zoomOut = useCallback(() => {
    if (!stageRef.current) return
    const st = stageRef.current.getBoundingClientRect()
    zoomAt(
      st.left + st.width / 2,
      st.top + st.height / 2,
      0.83
    )
  }, [zoomAt])

  /**
   * Render Mermaid diagram
   */
  const renderMermaid = useCallback(async () => {
    if (!diagramRef.current) return

    try {
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: 'strict',
        theme: 'default',
        flowchart: { curve: 'basis' },
      })

      diagramRef.current.innerHTML = ''
      const id = 'mmd-' + Math.random().toString(16).slice(2)
      const { svg } = await mermaid.render(id, mermaidSource)
      if (diagramRef.current) {
        diagramRef.current.innerHTML = svg
        requestAnimationFrame(() => fitToScreen())
      }
    } catch (error) {
      console.error('Error rendering Mermaid diagram:', error)
    }
  }, [mermaidSource, fitToScreen])

  /**
   * Calculate distance between two touches
   */
  const dist = useCallback((t1: Touch, t2: Touch) => {
    const dx = t1.clientX - t2.clientX
    const dy = t1.clientY - t2.clientY
    return Math.hypot(dx, dy)
  }, [])

  /**
   * Handle touch start - determine if it's pan or pinch
   */
  const handleTouchStart = useCallback(
    (e: React.TouchEvent) => {
      if (e.touches.length === 1) {
        // Single touch - prepare for pan
        e.preventDefault()
        setTouchMode('pan')
        const touch = e.touches[0]
        dragStateRef.current = {
          startX: touch.clientX,
          startY: touch.clientY,
          startTx: tx,
          startTy: ty,
        }
        setIsDragging(true)
        touchStateRef.current.initialTouches = [touch]
        touchStateRef.current.lastTouchTime = Date.now()
        if (viewportRef.current) {
          viewportRef.current.classList.add('dragging')
        }
      } else if (e.touches.length === 2) {
        // Two touches - prepare for pinch
        e.preventDefault()
        setTouchMode('pinch')
        setIsDragging(false)
        const d = dist(e.touches[0], e.touches[1])
        setLastDist(d)
        touchStateRef.current.initialTouches = Array.from(e.touches)
      }
    },
    [tx, ty, dist]
  )

  /**
   * Handle touch move - pan or pinch based on touch count
   */
  const handleTouchMove = useCallback(
    (e: React.TouchEvent) => {
      if (e.touches.length === 1 && touchMode === 'pan') {
        // Single touch pan
        e.preventDefault()
        const touch = e.touches[0]
        const dx = touch.clientX - dragStateRef.current.startX
        const dy = touch.clientY - dragStateRef.current.startY
        setTx(dragStateRef.current.startTx + dx)
        setTy(dragStateRef.current.startTy + dy)
      } else if (e.touches.length === 2 && touchMode === 'pinch') {
        // Two touch pinch zoom
        e.preventDefault()
        const d = dist(e.touches[0], e.touches[1])
        const cx = (e.touches[0].clientX + e.touches[1].clientX) / 2
        const cy = (e.touches[0].clientY + e.touches[1].clientY) / 2
        if (lastDist !== null && lastDist > 0) {
          const factor = d / lastDist
          zoomAt(cx, cy, factor)
        }
        setLastDist(d)
      }
    },
    [touchMode, dist, lastDist, zoomAt]
  )

  /**
   * Handle touch end - reset state
   */
  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 0) {
      // All touches ended
      setIsDragging(false)
      setTouchMode('none')
      setLastDist(null)
      if (viewportRef.current) {
        viewportRef.current.classList.remove('dragging')
      }
    } else if (e.touches.length === 1 && touchMode === 'pinch') {
      // Switched from pinch to pan
      setTouchMode('pan')
      setLastDist(null)
      const touch = e.touches[0]
      dragStateRef.current = {
        startX: touch.clientX,
        startY: touch.clientY,
        startTx: tx,
        startTy: ty,
      }
      setIsDragging(true)
    }
  }, [touchMode, tx, ty])

  /**
   * Handle touch cancel - reset state
   */
  const handleTouchCancel = useCallback(() => {
    setIsDragging(false)
    setTouchMode('none')
    setLastDist(null)
    if (viewportRef.current) {
      viewportRef.current.classList.remove('dragging')
    }
  }, [])

  // Pointer event handlers (for mouse and better touch support)
  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      // Only handle mouse events, let touch events be handled by touch handlers
      if (e.pointerType === 'mouse') {
        if (e.button !== 0) return
        setIsDragging(true)
        dragStateRef.current = {
          startX: e.clientX,
          startY: e.clientY,
          startTx: tx,
          startTy: ty,
        }
        if (viewportRef.current) {
          viewportRef.current.classList.add('dragging')
          viewportRef.current.setPointerCapture(e.pointerId)
        }
      }
    },
    [tx, ty]
  )

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      // Only handle mouse events
      if (e.pointerType === 'mouse' && isDragging) {
        const dx = e.clientX - dragStateRef.current.startX
        const dy = e.clientY - dragStateRef.current.startY
        setTx(dragStateRef.current.startTx + dx)
        setTy(dragStateRef.current.startTy + dy)
      }
    },
    [isDragging]
  )

  const handlePointerUp = useCallback((e: React.PointerEvent) => {
    if (e.pointerType === 'mouse') {
      setIsDragging(false)
      if (viewportRef.current) {
        viewportRef.current.classList.remove('dragging')
        try {
          viewportRef.current.releasePointerCapture(e.pointerId)
        } catch {}
      }
    }
  }, [])

  // Wheel zoom handler
  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      e.preventDefault()
      const zoomFactor = e.deltaY < 0 ? 1.12 : 0.89
      zoomAt(e.clientX, e.clientY, zoomFactor)
    },
    [zoomAt]
  )


  // Apply transform when scale/position changes
  useEffect(() => {
    applyTransform()
  }, [applyTransform])

  // Initialize Mermaid on mount
  useEffect(() => {
    renderMermaid()
  }, [renderMermaid])

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      fitToScreen()
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [fitToScreen])

  // Prevent default touch behaviors on the viewport
  useEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return

    const preventDefaults = (e: TouchEvent) => {
      if (e.touches.length > 1) {
        e.preventDefault()
      }
    }

    const preventGesture = (e: Event) => {
      e.preventDefault()
    }

    viewport.addEventListener('touchstart', preventDefaults, { passive: false })
    viewport.addEventListener('touchmove', preventDefaults, { passive: false })
    viewport.addEventListener('gesturestart', preventGesture)
    viewport.addEventListener('gesturechange', preventGesture)
    viewport.addEventListener('gestureend', preventGesture)

    return () => {
      viewport.removeEventListener('touchstart', preventDefaults)
      viewport.removeEventListener('touchmove', preventDefaults)
      viewport.removeEventListener('gesturestart', preventGesture)
      viewport.removeEventListener('gesturechange', preventGesture)
      viewport.removeEventListener('gestureend', preventGesture)
    }
  }, [])

  return (
    <>
      <header>
        <button 
          type="button" 
          onClick={fitToScreen}
          aria-label="Fit diagram to screen"
          title="Fit to screen"
        >
          <span className="button-icon">⊞</span>
          <span className="button-text">Fit</span>
        </button>
        <button 
          type="button" 
          onClick={zoomIn}
          aria-label="Zoom in"
          title="Zoom in"
        >
          <span className="button-icon">+</span>
          <span className="button-text">Zoom In</span>
        </button>
        <button 
          type="button" 
          onClick={zoomOut}
          aria-label="Zoom out"
          title="Zoom out"
        >
          <span className="button-icon">−</span>
          <span className="button-text">Zoom Out</span>
        </button>
        <button 
          type="button" 
          onClick={resetView}
          aria-label="Reset view"
          title="Reset view"
        >
          <span className="button-icon">↺</span>
          <span className="button-text">Reset</span>
        </button>
        <div className="hint">
          Drag to pan. Mouse wheel to zoom. Touch pinch to zoom.
        </div>
      </header>

      <div ref={stageRef} className="stage">
        <div
          ref={viewportRef}
          className="viewport"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onWheel={handleWheel}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchCancel}
          role="img"
          aria-label="Interactive diagram viewer"
        >
          <div ref={diagramRef} className="diagram" />
        </div>
      </div>
    </>
  )
}

