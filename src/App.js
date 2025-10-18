import React, { Suspense, lazy, useEffect, useRef } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import Navbar from './components/Layout/Navbar';
import Footer from './components/Layout/Footer';
import ProtectedRoute from './components/Auth/ProtectedRoute';
import LoadingSpinner from './components/LoadingSpinner';

import './App.css';
import './dark-mode.css';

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
    
    return () => clearTimeout(timer);
  }, []);

  return (
    <AuthProvider>
      <Router>
        <div className="App">
          <ScrollToTop />
          <ScrollManager />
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
}/ /   L a t e s t   d e p l o y m e n t  
 / /   L a t e s t   d e p l o y m e n t  
 