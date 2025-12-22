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

  // Pointer event handlers
  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return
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
    [tx, ty]
  )

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!isDragging) return
      const dx = e.clientX - dragStateRef.current.startX
      const dy = e.clientY - dragStateRef.current.startY
      setTx(dragStateRef.current.startTx + dx)
      setTy(dragStateRef.current.startTy + dy)
    },
    [isDragging]
  )

  const handlePointerUp = useCallback((e: React.PointerEvent) => {
    setIsDragging(false)
    if (viewportRef.current) {
      viewportRef.current.classList.remove('dragging')
      try {
        viewportRef.current.releasePointerCapture(e.pointerId)
      } catch {}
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

  // Touch pinch zoom handlers
  const dist = useCallback((t1: React.Touch, t2: React.Touch) => {
    const dx = t1.clientX - t2.clientX
    const dy = t1.clientY - t2.clientY
    return Math.hypot(dx, dy)
  }, [])

  const handleTouchMove = useCallback(
    (e: React.TouchEvent) => {
      if (e.touches.length === 2) {
        e.preventDefault()
        const d = dist(e.touches[0], e.touches[1])
        const cx = (e.touches[0].clientX + e.touches[1].clientX) / 2
        const cy = (e.touches[0].clientY + e.touches[1].clientY) / 2
        if (lastDist !== null) {
          const factor = d / lastDist
          zoomAt(cx, cy, factor)
        }
        setLastDist(d)
      }
    },
    [dist, lastDist, zoomAt]
  )

  const handleTouchEnd = useCallback(() => {
    setLastDist(null)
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
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchEnd}
          role="img"
          aria-label="Interactive diagram viewer"
        >
          <div ref={diagramRef} className="diagram" />
        </div>
      </div>
    </>
  )
}

