'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'

interface SplashScreenProps {
  onComplete: () => void
}

/**
 * Splash screen component with logo animation
 * Displays logo with fade-in animation and auto-dismisses
 * Shows a random motorbike fact during splash
 */
export default function SplashScreen({ onComplete }: SplashScreenProps) {
  const [isVisible, setIsVisible] = useState(true)
  const [isAnimating, setIsAnimating] = useState(false)
  const [randomFact, setRandomFact] = useState<string>('')

  useEffect(() => {
    /**
     * Load and display a random motorbike fact
     */
    const loadRandomFact = async () => {
      try {
        const response = await fetch('/motorbike-facts.md')
        if (!response.ok) return
        
        const text = await response.text()
        const facts = text
          .split('\n')
          .map(line => line.trim())
          .filter(line => line.length > 0)
        
        if (facts.length > 0) {
          const randomIndex = Math.floor(Math.random() * facts.length)
          setRandomFact(facts[randomIndex])
        }
      } catch (error) {
        console.error('Error loading motorbike facts:', error)
      }
    }

    loadRandomFact()
  }, [])

  useEffect(() => {
    // Start fade-out animation after 2 seconds
    const fadeTimer = setTimeout(() => {
      setIsAnimating(true)
    }, 2000)

    // Complete after animation finishes
    const completeTimer = setTimeout(() => {
      setIsVisible(false)
      onComplete()
    }, 2800)

    return () => {
      clearTimeout(fadeTimer)
      clearTimeout(completeTimer)
    }
  }, [onComplete])

  if (!isVisible) return null

  return (
    <div
      className={`splash-screen ${isAnimating ? 'fade-out' : 'fade-in'}`}
      aria-label="Loading application"
      role="status"
      aria-live="polite"
    >
      <div className="splash-content">
        <div className="splash-logo-wrapper">
          <Image
            src="/logo.png"
            alt="MotoHub Logo"
            width={200}
            height={200}
            priority
            className="splash-logo"
            unoptimized
          />
        </div>
        {randomFact && (
          <div className="splash-fact">
            <p className="splash-fact-text">{randomFact}</p>
          </div>
        )}
        <div className="splash-loader" aria-hidden="true">
          <div className="splash-loader-bar" />
        </div>
      </div>
    </div>
  )
}

