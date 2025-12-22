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
  const [isPinching, setIsPinching] = useState(false)

  const dragStateRef = useRef({
    startX: 0,
    startY: 0,
    startTx: 0,
    startTy: 0,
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
   * Zoom at specific point - maintains the point under cursor stable
   */
  const zoomAt = useCallback(
    (clientX: number, clientY: number, zoomFactor: number) => {
      if (!stageRef.current || !viewportRef.current) return

      const st = stageRef.current.getBoundingClientRect()
      const vp = viewportRef.current.getBoundingClientRect()
      
      // Point in stage coordinates
      const stageX = clientX - st.left
      const stageY = clientY - st.top
      
      // Point in viewport coordinates (before transform)
      const viewportX = stageX - tx
      const viewportY = stageY - ty
      
      // Point in diagram coordinates (world space)
      const worldX = viewportX / scale
      const worldY = viewportY / scale
      
      // Calculate new scale
      const newScale = Math.max(0.05, Math.min(scale * zoomFactor, 6))
      
      // Calculate new translation to keep world point at same screen position
      const newTx = stageX - worldX * newScale
      const newTy = stageY - worldY * newScale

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
      1.15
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
      1 / 1.15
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

  // Pointer event handlers (for desktop mouse only - touch uses touch events)
  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      // Only handle mouse events, not touch (touch uses touch events)
      if (e.pointerType !== 'mouse') return
      if (e.button !== 0) return
      if (isPinching) return
      
      e.preventDefault()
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
    },
    [tx, ty, isPinching]
  )

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      // Only handle mouse events
      if (e.pointerType !== 'mouse') return
      if (!isDragging || isPinching) return
      e.preventDefault()
      const dx = e.clientX - dragStateRef.current.startX
      const dy = e.clientY - dragStateRef.current.startY
      setTx(dragStateRef.current.startTx + dx)
      setTy(dragStateRef.current.startTy + dy)
    },
    [isDragging, isPinching]
  )

  const handlePointerUp = useCallback((e: React.PointerEvent) => {
    // Only handle mouse events
    if (e.pointerType !== 'mouse') return
    setIsDragging(false)
    if (viewportRef.current) {
      viewportRef.current.classList.remove('dragging')
      try {
        viewportRef.current.releasePointerCapture(e.pointerId)
      } catch {}
    }
  }, [])

  // Wheel zoom handler - smoother zoom with better control
  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      e.preventDefault()
      // Use exponential zoom for smoother experience
      // Negative deltaY = scroll up = zoom in
      // Positive deltaY = scroll down = zoom out
      const zoomSpeed = 0.001
      const zoomFactor = Math.exp(-e.deltaY * zoomSpeed)
      zoomAt(e.clientX, e.clientY, zoomFactor)
    },
    [zoomAt]
  )

  // Touch handlers for mobile - simplified and more reliable
  const dist = useCallback((t1: Touch, t2: Touch) => {
    const dx = t1.clientX - t2.clientX
    const dy = t1.clientY - t2.clientY
    return Math.hypot(dx, dy)
  }, [])

  const touchStateRef = useRef({
    isActive: false,
    isPinching: false,
    startX: 0,
    startY: 0,
    startTx: 0,
    startTy: 0,
    lastDist: null as number | null,
  })

  const handleTouchStart = useCallback(
    (e: React.TouchEvent) => {
      if (e.touches.length === 2) {
        // Two finger pinch
        e.preventDefault()
        touchStateRef.current.isPinching = true
        touchStateRef.current.isActive = true
        setIsPinching(true)
        setIsDragging(false)
        const d = dist(e.touches[0], e.touches[1])
        touchStateRef.current.lastDist = d
        setLastDist(d)
      } else if (e.touches.length === 1) {
        // Single finger drag
        e.preventDefault()
        const touch = e.touches[0]
        touchStateRef.current.isActive = true
        touchStateRef.current.isPinching = false
        touchStateRef.current.startX = touch.clientX
        touchStateRef.current.startY = touch.clientY
        touchStateRef.current.startTx = tx
        touchStateRef.current.startTy = ty
        setIsDragging(true)
        setIsPinching(false)
        if (viewportRef.current) {
          viewportRef.current.classList.add('dragging')
        }
      }
    },
    [dist, tx, ty]
  )

  const handleTouchMove = useCallback(
    (e: React.TouchEvent) => {
      if (!touchStateRef.current.isActive) return

      if (e.touches.length === 2) {
        // Pinch zoom
        e.preventDefault()
        touchStateRef.current.isPinching = true
        setIsPinching(true)
        setIsDragging(false)
        const d = dist(e.touches[0], e.touches[1])
        const cx = (e.touches[0].clientX + e.touches[1].clientX) / 2
        const cy = (e.touches[0].clientY + e.touches[1].clientY) / 2
        if (touchStateRef.current.lastDist !== null && touchStateRef.current.lastDist > 0) {
          const factor = d / touchStateRef.current.lastDist
          zoomAt(cx, cy, factor)
        }
        touchStateRef.current.lastDist = d
        setLastDist(d)
      } else if (e.touches.length === 1 && !touchStateRef.current.isPinching) {
        // Single touch drag
        e.preventDefault()
        const touch = e.touches[0]
        const dx = touch.clientX - touchStateRef.current.startX
        const dy = touch.clientY - touchStateRef.current.startY
        setTx(touchStateRef.current.startTx + dx)
        setTy(touchStateRef.current.startTy + dy)
      }
    },
    [dist, zoomAt]
  )

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    touchStateRef.current.isActive = false
    touchStateRef.current.isPinching = false
    
    if (e.touches.length < 2) {
      touchStateRef.current.lastDist = null
      setLastDist(null)
      setIsPinching(false)
    }
    if (e.touches.length === 0) {
      setIsDragging(false)
      if (viewportRef.current) {
        viewportRef.current.classList.remove('dragging')
      }
    }
  }, [])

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

  return (
    <>
      <header>
        <button type="button" onClick={fitToScreen}>
          Fit
        </button>
        <button type="button" onClick={zoomIn}>
          Zoom In
        </button>
        <button type="button" onClick={zoomOut}>
          Zoom Out
        </button>
        <button type="button" onClick={resetView}>
          Reset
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
          onTouchCancel={handleTouchEnd}
        >
          <div ref={diagramRef} className="diagram" />
        </div>
      </div>
    </>
  )
}

