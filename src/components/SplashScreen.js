import React, { useEffect, useState } from 'react';
import './SplashScreen.css';

const SplashScreen = ({ children }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [showSplash, setShowSplash] = useState(false);

  useEffect(() => {
    const hasSeenSplash = localStorage.getItem('deetech_hasSeenSplash');
    const startTime = performance.now();

    // Adaptive threshold based on network and first visit
    const getPerformanceThreshold = () => {
      const connection = navigator.connection;
      if (connection) {
        // Lower threshold for slow connections
        if (connection.effectiveType === 'slow-2g' || connection.effectiveType === '2g') {
          return 500; // 0.5 seconds for slow networks
        }
      }
      return !hasSeenSplash ? 1200 : 800; // First visits get more leniency
    };

    const checkPerformance = () => {
      const loadTime = performance.now() - startTime;
      const threshold = getPerformanceThreshold();
      
      console.log(`Load time: ${loadTime.toFixed(2)}ms, Threshold: ${threshold}ms`);
      
      const shouldShowSplash = loadTime > threshold || !hasSeenSplash;
      
      if (shouldShowSplash) {
        setShowSplash(true);
        
        // Calculate splash duration based on conditions
        let splashDuration;
        if (!hasSeenSplash) {
          splashDuration = 2500; // Full brand experience for first timers
        } else if (loadTime > 2000) {
          splashDuration = 1500; // Longer for very slow loads
        } else {
          splashDuration = 800; // Quick reassurance for slightly slow loads
        }

        const timer = setTimeout(() => {
          setIsLoading(false);
          if (!hasSeenSplash) {
            localStorage.setItem('deetech_hasSeenSplash', 'true');
          }
        }, splashDuration);

        return () => clearTimeout(timer);
      } else {
        // Fast load - skip splash entirely
        console.log('Fast load, skipping splash screen');
        setIsLoading(false);
      }
    };

    // Wait for critical assets or use timeout as fallback
    if (document.readyState === 'complete') {
      checkPerformance();
    } else {
      window.addEventListener('load', checkPerformance);
      // Fallback in case load event doesn't fire
      const fallbackTimer = setTimeout(checkPerformance, 3000);
      return () => {
        window.removeEventListener('load', checkPerformance);
        clearTimeout(fallbackTimer);
      };
    }

  }, []);

  const handleImageLoad = () => {
    setImageLoaded(true);
  };

  const handleImageError = () => {
    setImageError(true);
    setImageLoaded(true);
  };

  if (isLoading && showSplash) {
    return (
      <div className="splash-screen">
        <div className="splash-container">
          <div className="splash-logo">
            {!imageError ? (
              <img 
                src={`${process.env.PUBLIC_URL}/deetech-logo.png`}
                alt="DEETECH COMPUTERS"
                className="splash-logo-image"
                onLoad={handleImageLoad}
                onError={handleImageError}
                style={{ opacity: imageLoaded ? 1 : 0 }}
              />
            ) : null}
            
            {(imageError || !imageLoaded) && (
              <div className="logo-fallback">DT</div>
            )}
          </div>
          <h1 className="splash-title">DEETECH COMPUTERS</h1>
          <p className="splash-subtitle">Loading quality computers & accessories...</p>
          <div className="loader">
            <div className="loader-bar"></div>
          </div>
        </div>
      </div>
    );
  }

  if (isLoading && !showSplash) {
    return null; // Skip splash entirely for fast loads
  }

  return children;
};

export default SplashScreen;