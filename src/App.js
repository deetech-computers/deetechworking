import React, { Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { supabase } from './config/supabase';
import { AuthProvider } from './contexts/AuthContext';
import Navbar from './components/Layout/Navbar';
import Footer from './components/Layout/Footer';
import ProtectedRoute from './components/Auth/ProtectedRoute';
import LoadingSpinner from './components/LoadingSpinner';

import './App.css';
import './dark-mode.css';

// Scroll to top on route change
const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
  }, [pathname]);
  return null;
};

// Retry helper for lazy imports
const retryImport = (fn, retries = 3, delay = 500) =>
  new Promise((resolve, reject) => {
    fn()
      .then(resolve)
      .catch((err) => {
        if (retries === 1) reject(err);
        else setTimeout(() => retryImport(fn, retries - 1, delay).then(resolve).catch(reject), delay);
      });
  });

// Lazy load pages
const Home = lazy(() => retryImport(() => import('./pages/Home')));
const Products = lazy(() => retryImport(() => import('./pages/Products')));
const ProductDetail = lazy(() => retryImport(() => import('./pages/ProductDetail')));
const Cart = lazy(() => retryImport(() => import('./pages/Cart')));
const Checkout = lazy(() => retryImport(() => import('./pages/Checkout')));
const ThankYou = lazy(() => retryImport(() => import('./pages/ThankYou')));
const Account = lazy(() => retryImport(() => import('./pages/Account')));
const Login = lazy(() => retryImport(() => import('./pages/Login')));
const Admin = lazy(() => retryImport(() => import('./pages/Admin')));
const Affiliates = lazy(() => retryImport(() => import('./pages/Affiliates')));
const Warranty = lazy(() => retryImport(() => import('./pages/Warranty')));
const PaymentPolicy = lazy(() => retryImport(() => import('./pages/PaymentPolicy')));
const About = lazy(() => retryImport(() => import('./pages/About')));
const AffiliateDashboard = lazy(() => retryImport(() => import('./pages/AffiliateDashboard')));
const DeliveryPolicy = lazy(() => retryImport(() => import('./pages/DeliveryPolicy')));
const ReturnRefundPolicy = lazy(() => retryImport(() => import('./pages/ReturnRefundPolicy')));
const PrivacyPolicy = lazy(() => retryImport(() => import('./pages/PrivacyPolicy')));
const TermsOfUse = lazy(() => retryImport(() => import('./pages/TermsOfUse')));

// Preload helper for hover
const preloadRoute = (fn) => typeof window !== 'undefined' && fn();

// Error boundary
class AppErrorBoundary extends React.Component {
  state = { hasError: false };
  static getDerivedStateFromError() { return { hasError: true }; }
  componentDidCatch(error, info) { console.error('App Error:', error, info); }
  render() {
    if (this.state.hasError) {
      return (
        <div className="error-fallback">
          <h1>Something went wrong</h1>
          <button onClick={() => window.location.reload()} className="btn btn-primary">Refresh</button>
        </div>
      );
    }
    return this.props.children;
  }
}

// App component
function App() {
  const [authReady, setAuthReady] = useState(false);

  // Wait for Supabase session
  useEffect(() => {
    const initAuth = async () => {
      await supabase.auth.getSession(); // Ensure session is ready
      setAuthReady(true);
    };
    initAuth();
  }, []);

  // Preload critical pages on mount
  useEffect(() => {
    preloadRoute(() => import('./pages/Home'));
  }, []);

  if (!authReady) return <LoadingSpinner />;

  return (
    <AuthProvider>
      <Router>
        <ScrollToTop />
        <Navbar />
        <main className="main-content">
          <Suspense fallback={
            <div className="global-loading">
              <LoadingSpinner />
              <p>Loading amazing content...</p>
            </div>
          }>
            <Routes>
              {/* Public */}
              <Route path="/" element={<Home />} />
              <Route path="/products" element={<Products />} />
              <Route path="/product/:id" element={<ProductDetail />} />
              <Route path="/cart" element={<Cart />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/thank-you" element={<ThankYou />} />
              <Route path="/login" element={<Login />} />
              
              {/* Policies & Info */}
              <Route path="/warranty" element={<Warranty />} />
              <Route path="/payment-policy" element={<PaymentPolicy />} />
              <Route path="/about" element={<About />} />
              <Route path="/delivery-policy" element={<DeliveryPolicy />} />
              <Route path="/return-refund-policy" element={<ReturnRefundPolicy />} />
              <Route path="/privacy-policy" element={<PrivacyPolicy />} />
              <Route path="/terms-of-use" element={<TermsOfUse />} />
              
              {/* Affiliates */}
              <Route path="/affiliates" element={<Affiliates />} />

              {/* Protected */}
              <Route path="/account" element={<ProtectedRoute><Account /></ProtectedRoute>} />
              <Route path="/affiliate-dashboard" element={<ProtectedRoute><AffiliateDashboard /></ProtectedRoute>} />

              {/* Admin */}
              <Route path="/admin/*" element={<ProtectedRoute requireAdmin={true}><Admin /></ProtectedRoute>} />

              {/* 404 */}
              <Route path="*" element={
                <div className="not-found">
                  <h1>404 - Page Not Found</h1>
                  <a href="/" className="btn">Go Home</a>
                </div>
              } />
            </Routes>
          </Suspense>
        </main>
        <Footer />
      </Router>
    </AuthProvider>
  );
}

// Export
export default function AppWithErrorBoundary() {
  return (
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  );
}
