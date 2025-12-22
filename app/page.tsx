'use client'

import { useState, useEffect } from 'react'
import MermaidViewer from './components/MermaidViewer'
import SplashScreen from './components/SplashScreen'

/**
 * Main page component with splash screen
 */
export default function Home() {
  const [showSplash, setShowSplash] = useState(true)
  const [mermaidSource, setMermaidSource] = useState<string>('')
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    /**
     * Load Mermaid diagram from file
     */
    const loadDiagram = async () => {
      try {
        setIsLoading(true)
        const response = await fetch('/motorbikes.mmd')
        if (!response.ok) throw new Error('Failed to load diagram')
        const text = await response.text()
        setMermaidSource(text.trim())
      } catch (error) {
        console.error('Error loading Mermaid file:', error)
        setMermaidSource('flowchart LR\nError --> LoadingDiagram')
      } finally {
        setIsLoading(false)
      }
    }
    
    loadDiagram()
  }, [])

  const handleSplashComplete = () => {
    setShowSplash(false)
  }

  return (
    <>
      {showSplash && <SplashScreen onComplete={handleSplashComplete} />}
      {!showSplash && !isLoading && mermaidSource && (
        <MermaidViewer mermaidSource={mermaidSource} />
      )}
      {!showSplash && isLoading && (
        <div className="loading-container">
          <div className="loading-spinner" />
          <p className="loading-text">Loading diagram...</p>
        </div>
      )}
    </>
  )
}

