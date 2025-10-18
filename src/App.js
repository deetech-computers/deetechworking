import React, { Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import Navbar from './components/Layout/Navbar';
import Footer from './components/Layout/Footer';
import ProtectedRoute from './components/Auth/ProtectedRoute';
import LoadingSpinner from './components/LoadingSpinner';

// Import enhanced lazy loading with retry mechanism
import { 
  Home, 
  Products, 
  ProductDetail, 
  Cart, 
  Checkout, 
  ThankYou, 
  Account, 
  Login, 
  Admin, 
  Affiliates, 
  AffiliateDashboard, 
  Warranty, 
  PaymentPolicy, 
  About, 
  DeliveryPolicy, 
  ReturnRefundPolicy, 
  PrivacyPolicy, 
  TermsOfUse 
} from './utils/enhancedLazyLoading';

// Import your performance utilities
import { debounce, throttle, preloadCriticalResources, monitorCoreWebVitals } from './utils/performance';
import { optimizeImages, preloadCriticalImages } from './utils/imageOptimization';
import { optimizeMainThread, monitorLongTasks } from './utils/bundleOptimization';

import './App.css';
import './dark-mode.css';

// ENHANCED: Smooth ScrollToTop component
const ScrollToTop = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    const scrollTimer = setTimeout(() => {
      window.scrollTo({
        top: 0,
        left: 0,
        behavior: 'smooth'
      });
    }, 150);

    return () => clearTimeout(scrollTimer);
  }, [pathname]);

  return null;
};

// ENHANCED: Chunk Error Fallback Component
const ChunkErrorFallback = ({ onRetry, error }) => (
  <div className="chunk-error-fallback">
    <div className="error-content">
      <h2>⚠️ Loading Issue</h2>
      <p>We're having trouble loading this page. This might be due to a poor connection.</p>
      <div className="error-actions">
        <button onClick={onRetry} className="btn btn-primary">
          Try Again
        </button>
        <button 
          onClick={() => window.location.href = '/'} 
          className="btn btn-secondary"
        >
          Go Home
        </button>
      </div>
      {process.env.NODE_ENV === 'development' && (
        <details className="error-details">
          <summary>Technical Details</summary>
          <code>{error?.message || 'Unknown error'}</code>
        </details>
      )}
    </div>
  </div>
);

// ENHANCED: Suspense Fallback with Error Boundary
const OptimizedSuspenseFallback = ({ hasError, onRetry, error }) => {
  if (hasError) {
    return <ChunkErrorFallback onRetry={onRetry} error={error} />;
  }

  return (
    <div className="global-loading">
      <LoadingSpinner />
      <p>Loading amazing content...</p>
      <div className="skeleton-grid">
        <div className="skeleton skeleton-image" style={{height: '200px'}}></div>
        <div className="skeleton skeleton-text"></div>
        <div className="skeleton skeleton-text" style={{width: '80%'}}></div>
        <div className="skeleton skeleton-text" style={{width: '60%'}}></div>
      </div>
    </div>
  );
};

// ENHANCED: Route-specific error boundary
const RouteErrorBoundary = ({ children, onRetry }) => {
  const [hasError, setHasError] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (hasError) {
      const timer = setTimeout(() => {
        setHasError(false);
        setError(null);
      }, 3000);

      return () => clearTimeout(timer);
    }
  }, [hasError]);

  const handleRetry = () => {
    setHasError(false);
    setError(null);
    onRetry?.();
  };

  return (
    <ErrorBoundary
      onError={(error, errorInfo) => {
        setHasError(true);
        setError(error);
        console.error('Route Error:', error, errorInfo);
      }}
      fallback={<OptimizedSuspenseFallback hasError={true} onRetry={handleRetry} error={error} />}
    >
      {children}
    </ErrorBoundary>
  );
};

// Simple Error Boundary component
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    this.props.onError?.(error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback || <div>Something went wrong.</div>;
    }

    return this.props.children;
  }
}

// ENHANCED: Route Preloader with Chunk Recovery
const useRoutePreloader = () => {
  useEffect(() => {
    const preloadMap = {
      '/products': () => import('./pages/Products'),
      '/cart': () => import('./pages/Cart'),
      '/account': () => import('./pages/Account'),
      '/checkout': () => import('./pages/Checkout'),
      '/affiliates': () => import('./pages/Affiliates'),
      '/admin': () => import('./pages/Admin'),
      '/affiliate-dashboard': () => import('./pages/AffiliateDashboard'),
      '/product': () => import('./pages/ProductDetail'),
    };

    const preloadWithRetry = async (preloadFn, retries = 2) => {
      try {
        await preloadFn();
      } catch (error) {
        if (retries > 0) {
          setTimeout(() => preloadWithRetry(preloadFn, retries - 1), 1000);
        }
      }
    };

    const throttledPreload = throttle(preloadWithRetry, 500);

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const link = entry.target;
          const href = link.getAttribute('href');
          
          Object.entries(preloadMap).forEach(([path, preloadFn]) => {
            if (href.startsWith(path)) {
              throttledPreload(preloadFn);
            }
          });
        }
      });
    }, { rootMargin: '200px' });

    const observeLinks = () => {
      try {
        const links = document.querySelectorAll('a[href^="/"]');
        links.forEach(link => {
          observer.observe(link);
        });
      } catch (error) {
        console.warn('Link observation failed:', error);
      }
    };

    observeLinks();

    const mutationObserver = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.addedNodes.length) {
          observeLinks();
        }
      });
    });

    mutationObserver.observe(document.body, {
      childList: true,
      subtree: true
    });

    return () => {
      observer.disconnect();
      mutationObserver.disconnect();
    };
  }, []);
};

function App() {
  useRoutePreloader();
  const [retryKey, setRetryKey] = useState(0);

  // Initialize performance utilities
  useEffect(() => {
    preloadCriticalResources();
    monitorCoreWebVitals();
    monitorLongTasks();

    // Add resource hints for better performance
    const addResourceHints = () => {
      const domains = [
        'https://supabase.co',
        'https://fonts.googleapis.com',
        'https://fonts.gstatic.com'
      ];

      domains.forEach(domain => {
        const existingLink = document.querySelector(`link[href="${domain}"]`);
        if (!existingLink) {
          const link = document.createElement('link');
          link.rel = 'preconnect';
          link.href = domain;
          link.crossOrigin = 'true';
          document.head.appendChild(link);
        }
      });
    };

    addResourceHints();

    // Preload critical chunks
    const preloadCriticalChunks = async () => {
      try {
        await Promise.allSettled([
          import('./pages/Home'),
          import('./pages/Products'),
          import('./pages/Cart')
        ]);
        console.log('Critical chunks preloaded successfully');
      } catch (error) {
        console.warn('Some chunk preloads failed:', error);
      }
    };

    preloadCriticalChunks();

    // Delay non-critical optimizations
    setTimeout(() => {
      preloadCriticalImages();
      optimizeImages();
    }, 1000);

    // Handle chunk loading errors globally
    const handleChunkError = (event) => {
      if (event.error && event.error.name === 'ChunkLoadError') {
        console.warn('Chunk load error detected:', event.error);
        // Force reload if chunk is missing
        if (event.error.message.includes('missing')) {
          setTimeout(() => {
            window.location.reload();
          }, 2000);
        }
      }
    };

    window.addEventListener('error', handleChunkError);

    return () => {
      window.removeEventListener('error', handleChunkError);
    };
  }, []);

  const handleRouteRetry = () => {
    setRetryKey(prev => prev + 1);
  };

  return (
    <AuthProvider>
      <Router>
        <div className="App" key={retryKey}>
          <ScrollToTop />
          <Navbar />
          <main className="main-content">
            <Suspense fallback={<OptimizedSuspenseFallback />}>
              <Routes>
                <Route path="/" element={
                  <RouteErrorBoundary onRetry={handleRouteRetry}>
                    <Home />
                  </RouteErrorBoundary>
                } />
                
                <Route path="/products" element={
                  <RouteErrorBoundary onRetry={handleRouteRetry}>
                    <Products />
                  </RouteErrorBoundary>
                } />
                
                <Route path="/product/:id" element={
                  <RouteErrorBoundary onRetry={handleRouteRetry}>
                    <ProductDetail />
                  </RouteErrorBoundary>
                } />
                
                <Route path="/cart" element={
                  <RouteErrorBoundary onRetry={handleRouteRetry}>
                    <Cart />
                  </RouteErrorBoundary>
                } />
                
                <Route path="/checkout" element={
                  <RouteErrorBoundary onRetry={handleRouteRetry}>
                    <Checkout />
                  </RouteErrorBoundary>
                } />
                
                <Route path="/thank-you" element={
                  <RouteErrorBoundary onRetry={handleRouteRetry}>
                    <ThankYou />
                  </RouteErrorBoundary>
                } />
                
                <Route path="/login" element={
                  <RouteErrorBoundary onRetry={handleRouteRetry}>
                    <Login />
                  </RouteErrorBoundary>
                } />
                
                {/* Policy & Info Pages */}
                <Route path="/warranty" element={<Warranty />} />
                <Route path="/payment-policy" element={<PaymentPolicy />} />
                <Route path="/about" element={<About />} />
                <Route path="/delivery-policy" element={<DeliveryPolicy />} />
                <Route path="/return-refund-policy" element={<ReturnRefundPolicy />} />
                <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                <Route path="/terms-of-use" element={<TermsOfUse />} />
                
                {/* Affiliate Routes */}
                <Route path="/affiliates" element={<Affiliates />} />
                
                {/* Protected Routes */}
                <Route 
                  path="/account" 
                  element={
                    <ProtectedRoute>
                      <Account />
                    </ProtectedRoute>
                  } 
                />
                
                <Route 
                  path="/affiliate-dashboard" 
                  element={
                    <ProtectedRoute>
                      <AffiliateDashboard />
                    </ProtectedRoute>
                  } 
                />
                
                {/* Admin Routes */}
                <Route 
                  path="/admin/*" 
                  element={
                    <ProtectedRoute requireAdmin={true}>
                      <Admin />
                    </ProtectedRoute>
                  } 
                />
                
                {/* 404 Fallback */}
                <Route 
                  path="*" 
                  element={
                    <div className="not-found">
                      <h1>404 - Page Not Found</h1>
                      <p>The page you're looking for doesn't exist.</p>
                      <a href="/" className="btn">Go Home</a>
                    </div>
                  } 
                />
              </Routes>
            </Suspense>
          </main>
          <Footer />
        </div>
      </Router>
    </AuthProvider>
  );
}

// Enhanced error boundary with chunk error handling
class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { 
      hasError: false,
      errorInfo: null,
      errorTime: null
    };
  }

  static getDerivedStateFromError(error) {
    return { 
      hasError: true,
      errorTime: new Date().toISOString()
    };
  }

  componentDidCatch(error, errorInfo) {
    console.error('App Error:', error, errorInfo);
    this.setState({ errorInfo });
    
    // Handle chunk loading errors specifically
    if (error.name === 'ChunkLoadError' || error.message.includes('chunk')) {
      console.warn('Chunk loading error detected, will attempt recovery');
      // Force page reload after delay for chunk errors
      setTimeout(() => {
        window.location.reload();
      }, 3000);
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-fallback">
          <div className="error-content">
            <h1>Something went wrong</h1>
            <p>We're having trouble loading the application.</p>
            <div className="error-actions">
              <button 
                onClick={() => window.location.reload()} 
                className="btn btn-primary"
              >
                Refresh Page
              </button>
              <button 
                onClick={() => window.location.href = '/'} 
                className="btn btn-secondary"
              >
                Go Home
              </button>
            </div>
            {process.env.NODE_ENV === 'development' && this.state.errorInfo && (
              <details className="error-details">
                <summary>Error Details (Development)</summary>
                <pre>{this.state.errorInfo.componentStack}</pre>
              </details>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

// Export with error boundary
export default function AppWithErrorBoundary() {
  return (
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  );
}