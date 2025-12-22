'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'

interface SplashScreenProps {
  onComplete: () => void
}

/**
 * Splash screen component with logo animation
 * Displays logo with fade-in animation and auto-dismisses
 */
export default function SplashScreen({ onComplete }: SplashScreenProps) {
  const [isVisible, setIsVisible] = useState(true)
  const [isAnimating, setIsAnimating] = useState(false)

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
        <div className="splash-loader" aria-hidden="true">
          <div className="splash-loader-bar" />
        </div>
      </div>
    </div>
  )
}

