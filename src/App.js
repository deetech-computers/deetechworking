import React, { Suspense, lazy, useEffect, useRef, useState, useCallback } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { DarkModeProvider } from './contexts/DarkModeContext'; // ADDED: Import DarkModeProvider
import Navbar from './components/Layout/Navbar';
import MobileBottomNav from './components/Layout/MobileBottomNav';
import Footer from './components/Layout/Footer';
import SplashScreen from './components/SplashScreen';

import ProtectedRoute from './components/Auth/ProtectedRoute';
import LoadingSpinner from './components/LoadingSpinner';

import './App.css';
import '../src/styles/footer.css';
import '../src/styles/navbar.css';
import '../src/styles/mobile-bottom-nav.css';

// PERFECT Edge Swipe Navigation Component
const EdgeSwipeNavigation = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isSwiping, setIsSwiping] = useState(false);
  const [swipeStartX, setSwipeStartX] = useState(0);
  const swipeAreaRef = useRef(null);
  const swipeActiveRef = useRef(false);

  // Only disable swipe on thank-you page
  const shouldEnableSwipe = !location.pathname.startsWith('/thank-you');

  // Ultra-precise touch start handler - ONLY from extreme edge
  const handleTouchStart = useCallback((e) => {
    if (!shouldEnableSwipe) return;
    
    const touchX = e.touches[0].clientX;
    
    // EXTREME EDGE DETECTION - Only trigger from first 15px of screen
    // This ensures no conflict with scroll or other interactions
    if (touchX <= 15) {
      swipeActiveRef.current = true;
      setIsSwiping(true);
      setSwipeStartX(touchX);
      
      // Prevent default immediately to avoid any scroll conflicts
      e.preventDefault();
      e.stopPropagation();
    }
  }, [shouldEnableSwipe]);

  // Precise touch move handler
  const handleTouchMove = useCallback((e) => {
    if (!swipeActiveRef.current || !shouldEnableSwipe) return;
    
    const touchX = e.touches[0].clientX;
    const swipeDistance = touchX - swipeStartX;
    
    // Only process rightward swipes that started from edge
    if (swipeDistance > 0) {
      // Prevent default to avoid scrolling conflicts
      e.preventDefault();
      e.stopPropagation();
    }
  }, [shouldEnableSwipe, swipeStartX]);

  // Perfect touch end handler
  const handleTouchEnd = useCallback((e) => {
    if (!swipeActiveRef.current || !shouldEnableSwipe) return;
    
    const touchX = e.changedTouches[0].clientX;
    const swipeDistance = touchX - swipeStartX;
    
    // PRECISE THRESHOLD: Only trigger if swipe is significant and from edge
    if (swipeDistance >= 80 && swipeStartX <= 15) {
      navigate(-1); // Go back in history
    }
    
    // Reset swipe state
    swipeActiveRef.current = false;
    setIsSwiping(false);
    setSwipeStartX(0);
  }, [shouldEnableSwipe, swipeStartX, navigate]);

  // Add touch event listeners with proper options
  useEffect(() => {
    if (!shouldEnableSwipe) return;

    // Use passive: false to allow preventDefault
    const options = { passive: false };
    
    document.addEventListener('touchstart', handleTouchStart, options);
    document.addEventListener('touchmove', handleTouchMove, options);
    document.addEventListener('touchend', handleTouchEnd, options);
    document.addEventListener('touchcancel', handleTouchEnd, options);

    return () => {
      document.removeEventListener('touchstart', handleTouchStart);
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleTouchEnd);
      document.removeEventListener('touchcancel', handleTouchEnd);
    };
  }, [handleTouchStart, handleTouchMove, handleTouchEnd, shouldEnableSwipe]);

  return null;
};

// Ultra-reliable ScrollToTop component
const ScrollToTop = () => {
  const { pathname } = useLocation();
  const isInitialMount = useRef(true);
  const hasScrolledRef = useRef(false);

  // Strategy 1: Scroll immediately on mount
  useEffect(() => {
    window.scrollTo(0, 0);
    hasScrolledRef.current = true;
  }, []);

  // Strategy 2: Scroll on route changes
  useEffect(() => {
    if (!isInitialMount.current) {
      window.scrollTo({
        top: 0,
        left: 0,
        behavior: 'smooth'
      });
    }
    isInitialMount.current = false;
  }, [pathname]);

  // Strategy 3: Use requestAnimationFrame for reliable timing
  useEffect(() => {
    const scrollImmediately = () => {
      if (!hasScrolledRef.current) {
        window.scrollTo(0, 0);
        hasScrolledRef.current = true;
      }
    };

    requestAnimationFrame(scrollImmediately);
    
    // Multiple attempts to ensure scroll happens
    const timeout1 = setTimeout(scrollImmediately, 100);
    const timeout2 = setTimeout(scrollImmediately, 500);

    return () => {
      clearTimeout(timeout1);
      clearTimeout(timeout2);
    };
  }, []);

  // Strategy 4: Listen for load event
  useEffect(() => {
    const handleLoad = () => {
      window.scrollTo(0, 0);
      hasScrolledRef.current = true;
    };

    if (document.readyState === 'complete') {
      handleLoad();
    } else {
      window.addEventListener('load', handleLoad);
      return () => window.removeEventListener('load', handleLoad);
    }
  }, []);

  return null;
};

// Enhanced Scroll Manager for additional reliability
const ScrollManager = () => {
  const location = useLocation();
  const previousPathname = useRef(location.pathname);

  useEffect(() => {
    // Only scroll if it's a new page (not back/forward navigation)
    if (location.pathname !== previousPathname.current) {
      // Multiple scroll attempts for reliability
      const scrollAttempts = [
        () => window.scrollTo(0, 0), // Immediate
        () => setTimeout(() => window.scrollTo(0, 0), 50),
        () => setTimeout(() => window.scrollTo(0, 0), 200)
      ];

      scrollAttempts.forEach(attempt => attempt());
    }
    
    previousPathname.current = location.pathname;
  }, [location.pathname]);

  return null;
};

// Component to conditionally render MobileBottomNav
const MobileNavWrapper = () => {
  const location = useLocation();
  
  // Pages where bottom nav should NOT be displayed
  const hideBottomNavPaths = [
    '/product/', // Product detail pages
    '/checkout', // Checkout page
    '/admin',    // Admin pages
    '/thank-you' // Thank you page
  ];

  // Check if current path should hide bottom nav
  const shouldHideBottomNav = hideBottomNavPaths.some(path => 
    location.pathname.startsWith(path)
  );

  // Don't render bottom nav on these pages
  if (shouldHideBottomNav) {
    return null;
  }

  return <MobileBottomNav />;
};

// Component to conditionally render Footer - CLS OPTIMIZED
const FooterWrapper = () => {
  const location = useLocation();
  
  // Pages where footer should NOT be displayed
  const hideFooterPaths = [
    '/cart',
    '/checkout',
    '/products',
    '/product/',
    '/account',
    '/admin',
    '/thank-you'
  ];

  // Policy pages where footer SHOULD be displayed
  const policyPages = [
    '/warranty',
    '/payment-policy',
    '/about',
    '/delivery-policy',
    '/return-refund-policy',
    '/privacy-policy',
    '/terms-of-use',
    '/affiliates',
    '/support',
    '/faq' // ADDED: FAQ page should show footer
  ];

  // Check if current path should hide footer
  const shouldHideFooter = hideFooterPaths.some(path => 
    location.pathname.startsWith(path)
  );

  // Check if current path is a policy page
  const isPolicyPage = policyPages.some(path => 
    location.pathname === path
  );

  // Show footer on homepage OR policy pages
  const showFooter = location.pathname === '/' || isPolicyPage;

  // Instead of returning null, return a hidden footer with same dimensions to prevent CLS
  if (shouldHideFooter) {
    return (
      <footer 
        className="footer" 
        style={{ 
          visibility: 'hidden', 
          height: '0', 
          padding: '0',
          margin: '0',
          border: 'none',
          overflow: 'hidden',
          minHeight: '0'
        }} 
        aria-hidden="true"
      >
        <div className="container" style={{ display: 'none' }}>
          {/* Empty but preserves layout */}
        </div>
      </footer>
    );
  }

  // Return actual footer when needed, hidden placeholder when not
  return showFooter ? <Footer /> : (
    <footer 
      className="footer" 
      style={{ 
        visibility: 'hidden', 
        height: '0', 
        padding: '0',
        margin: '0',
        border: 'none',
        overflow: 'hidden',
        minHeight: '0'
      }} 
      aria-hidden="true"
    >
      <div className="container" style={{ display: 'none' }}>
        {/* Empty but preserves layout */}
      </div>
    </footer>
  );
};

// Lazy load all pages for better performance
const Home = lazy(() => import('./pages/Home'));
const Products = lazy(() => import('./pages/Products'));
const ProductDetail = lazy(() => import('./pages/ProductDetail'));
const Cart = lazy(() => import('./pages/Cart'));
const Checkout = lazy(() => import('./pages/Checkout'));
const ThankYou = lazy(() => import('./pages/ThankYou'));
const Account = lazy(() => import('./pages/Account'));
const Login = lazy(() => import('./pages/Login'));
const Admin = lazy(() => import('./pages/Admin'));
const Affiliates = lazy(() => import('./pages/Affiliates'));
const Warranty = lazy(() => import('./pages/Warranty'));
const PaymentPolicy = lazy(() => import('./pages/PaymentPolicy'));
const About = lazy(() => import('./pages/About'));
const AffiliateDashboard = lazy(() => import('./pages/AffiliateDashboard'));
const DeliveryPolicy = lazy(() => import('./pages/DeliveryPolicy'));
const ReturnRefundPolicy = lazy(() => import('./pages/ReturnRefundPolicy'));
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'));
const TermsOfUse = lazy(() => import('./pages/TermsOfUse'));
const Support = lazy(() => import('./pages/Support'));
const Wishlist = lazy(() => import('./pages/Wishlist'));
const FAQ = lazy(() => import('./pages/FAQ')); // ADDED: FAQ page

// Enhanced preload function for critical routes
const preloadRoute = (routeImport) => {
  if (typeof window !== 'undefined') {
    routeImport();
  }
};

// Enhanced route preloading with better performance
const setupRoutePreloading = () => {
  if (typeof window !== 'undefined') {
    const preloadProducts = () => preloadRoute(() => import('./pages/Products'));
    const preloadAccount = () => preloadRoute(() => import('./pages/Account'));
    const preloadCart = () => preloadRoute(() => import('./pages/Cart'));
    const preloadSupport = () => preloadRoute(() => import('./pages/Support'));
    const preloadWishlist = () => preloadRoute(() => import('./pages/Wishlist'));
    const preloadFAQ = () => preloadRoute(() => import('./pages/FAQ')); // ADDED: FAQ preload
    
    // Preload on hover for better UX
    const setupLinkPreload = (selector, preloadFn) => {
      const links = document.querySelectorAll(selector);
      links.forEach(link => {
        link.addEventListener('mouseenter', preloadFn, { once: true });
        link.addEventListener('touchstart', preloadFn, { once: true });
      });
    };
    
    setupLinkPreload('a[href="/products"]', preloadProducts);
    setupLinkPreload('a[href="/account"]', preloadAccount);
    setupLinkPreload('a[href="/cart"]', preloadCart);
    setupLinkPreload('a[href="/support"]', preloadSupport);
    setupLinkPreload('a[href="/wishlist"]', preloadWishlist);
    setupLinkPreload('a[href="/faq"]', preloadFAQ); // ADDED: FAQ link preload
  }
};

function App() {
  const appInitializedRef = useRef(false);

  // Enhanced initialization with aggressive scroll management
  useEffect(() => {
    if (appInitializedRef.current) return;
    appInitializedRef.current = true;

    // Aggressive scroll strategy on app load
    const forceScrollToTop = () => {
      window.scrollTo(0, 0);
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    };

    // Multiple attempts to ensure scroll happens
    forceScrollToTop(); // Immediate
    
    const attempts = [50, 100, 200, 500];
    attempts.forEach(delay => {
      setTimeout(forceScrollToTop, delay);
    });

    // Clear any stored scroll positions
    sessionStorage.removeItem('lastScrollPosition');
    localStorage.removeItem('scrollPosition');
    
    // Setup preloading with delay
    const timer = setTimeout(setupRoutePreloading, 1000);
    
    // Preload critical routes
    preloadRoute(() => import('./pages/Home'));
    preloadRoute(() => import('./pages/Products'));
    preloadRoute(() => import('./pages/Support'));
    preloadRoute(() => import('./pages/Wishlist'));
    preloadRoute(() => import('./pages/FAQ')); // ADDED: Preload FAQ page
    
    return () => clearTimeout(timer);
  }, []);

  return (
    <AuthProvider>
      {/* ADDED: Wrap with DarkModeProvider */}
      <DarkModeProvider>
        <Router>
          {/* Wrap entire app with SplashScreen component */}
          <SplashScreen>
            <div className="App">
              <ScrollToTop />
              <ScrollManager />
              <EdgeSwipeNavigation /> {/* PERFECT edge swipe navigation */}
              <Navbar />
              <main className="main-content">
                <Suspense 
                  fallback={
                    <div className="global-loading">
                      <LoadingSpinner />
                      <p>Loading amazing content...</p>
                    </div>
                  }
                >
                  <Routes>
                    {/* Public Routes */}
                    <Route path="/" element={<Home />} />
                    <Route path="/products" element={<Products />} />
                    <Route path="/product/:id" element={<ProductDetail />} />
                    <Route path="/cart" element={<Cart />} />
                    <Route path="/checkout" element={<Checkout />} />
                    <Route path="/thank-you" element={<ThankYou />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/wishlist" element={<Wishlist />} />
                    <Route path="/faq" element={<FAQ />} /> {/* ADDED: FAQ route */}
                    
                    {/* Policy & Info Pages */}
                    <Route path="/warranty" element={<Warranty />} />
                    <Route path="/payment-policy" element={<PaymentPolicy />} />
                    <Route path="/about" element={<About />} />
                    <Route path="/delivery-policy" element={<DeliveryPolicy />} />
                    <Route path="/return-refund-policy" element={<ReturnRefundPolicy />} />
                    <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                    <Route path="/terms-of-use" element={<TermsOfUse />} />
                    <Route path="/support" element={<Support />} />
                    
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
              <FooterWrapper /> {/* Updated to show on homepage and all policy pages including FAQ */}
              <MobileNavWrapper />
            </div>
          </SplashScreen>
        </Router>
      </DarkModeProvider>
    </AuthProvider>
  );
}

// Enhanced Error Boundary with better error handling
class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { 
      hasError: false,
      error: null,
      errorInfo: null
    };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error('App Error:', error, errorInfo);
    this.setState({
      error: error,
      errorInfo: errorInfo
    });
    
    // Scroll to top on error
    window.scrollTo(0, 0);
  }

  handleReload = () => {
    // Clear storage and reload
    sessionStorage.clear();
    localStorage.removeItem('lastScrollPosition');
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-fallback">
          <div className="error-content">
            <h1>Something went wrong</h1>
            <p>We're sorry, but something went wrong. Please try refreshing the page.</p>
            <div className="error-actions">
              <button 
                onClick={this.handleReload} 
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
            {process.env.NODE_ENV === 'development' && this.state.error && (
              <details className="error-details">
                <summary>Error Details (Development)</summary>
                <pre>{this.state.error.toString()}</pre>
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

// Export with enhanced error boundary
export default function AppWithErrorBoundary() {
  return (
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  );
}