import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { ShoppingCart, User, Menu, X, Moon, Sun } from 'lucide-react';

const Navbar = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [darkMode, setDarkMode] = useState(false);
  const { user, signOut, isAdmin } = useAuth();
  const location = useLocation();
  
  // Create refs for the navbar and hamburger menu
  const navRef = useRef(null);
  const hamburgerRef = useRef(null);

  useEffect(() => {
    // Check for saved theme preference
    const savedTheme = localStorage.getItem('deetech-theme');
    if (savedTheme === 'dark') {
      setDarkMode(true);
      document.documentElement.classList.add('dark-mode');
    }

    // Load initial cart count
    updateCartCount();
    
    // Listen for cart updates
    const handleCartUpdate = () => {
      updateCartCount();
    };
    
    window.addEventListener('cartUpdated', handleCartUpdate);
    window.addEventListener('storage', handleCartUpdate);
    
    return () => {
      window.removeEventListener('cartUpdated', handleCartUpdate);
      window.removeEventListener('storage', handleCartUpdate);
    };
  }, []);

  // Auto-close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      // Check if click is outside both navbar menu and hamburger button
      if (
        isMenuOpen &&
        navRef.current && 
        !navRef.current.contains(event.target) &&
        hamburgerRef.current &&
        !hamburgerRef.current.contains(event.target)
      ) {
        setIsMenuOpen(false);
      }
    };

    // Add event listener when menu is open
    if (isMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
    }

    // Cleanup
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isMenuOpen]);

  // Close menu when route changes
  useEffect(() => {
    setIsMenuOpen(false);
  }, [location.pathname]);

  const toggleDarkMode = () => {
    const newDarkMode = !darkMode;
    setDarkMode(newDarkMode);
    
    if (newDarkMode) {
      document.documentElement.classList.add('dark-mode');
      localStorage.setItem('deetech-theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark-mode');
      localStorage.setItem('deetech-theme', 'light');
    }
  };

  const updateCartCount = () => {
    const cart = JSON.parse(localStorage.getItem('deetech-cart')) || [];
    const count = cart.reduce((total, item) => total + item.quantity, 0);
    setCartCount(count);
  };

  const handleSignOut = async () => {
    await signOut();
    setIsMenuOpen(false);
  };

  const isActive = (path) => location.pathname === path;

  const handleMenuToggle = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  const handleLinkClick = () => {
    setIsMenuOpen(false);
  };

  return (
    <nav className="navbar">
      <div className="nav-container">
        <div className="nav-logo">
          <Link to="/">DEETECH COMPUTERS</Link>
        </div>

        <ul 
          ref={navRef}
          className={`nav-menu ${isMenuOpen ? 'active' : ''}`}
        >
          <li className="nav-item">
            <Link 
              to="/" 
              className={`nav-link ${isActive('/') ? 'active' : ''}`}
              onClick={handleLinkClick}
            >
              Home
            </Link>
          </li>
          <li className="nav-item">
            <Link 
              to="/products" 
              className={`nav-link ${isActive('/products') ? 'active' : ''}`}
              onClick={handleLinkClick}
            >
              Products
            </Link>
          </li>
          <li className="nav-item">
            <Link 
              to="/cart" 
              className="nav-link"
              onClick={handleLinkClick}
            >
              <ShoppingCart size={20} />
              Cart
              {cartCount > 0 && <span className="cart-count">{cartCount}</span>}
            </Link>
          </li>
          
          {/* Dark Mode Toggle - Added to far right */}
          <li className="nav-item dark-mode-toggle">
            <button 
              onClick={toggleDarkMode}
              className="theme-toggle-btn"
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {darkMode ? <Sun size={20} /> : <Moon size={20} />}
            </button>
          </li>

          {user ? (
            <>
              <li className="nav-item">
                <Link 
                  to="/account" 
                  className={`nav-link ${isActive('/account') ? 'active' : ''}`}
                  onClick={handleLinkClick}
                >
                  <User size={20} />
                  Account
                </Link>
              </li>
              {isAdmin() && (
                <li className="nav-item">
                  <Link 
                    to="/admin" 
                    className={`nav-link ${isActive('/admin') ? 'active' : ''}`}
                    onClick={handleLinkClick}
                  >
                    Admin
                  </Link>
                </li>
              )}
              <li className="nav-item">
                <button 
                  onClick={() => {
                    handleSignOut();
                    handleLinkClick();
                  }}
                  className="btn btn-small btn-secondary"
                >
                  Logout
                </button>
              </li>
            </>
          ) : (
            <li className="nav-item">
              <Link 
                to="/login" 
                className={`nav-link ${isActive('/login') ? 'active' : ''}`}
                onClick={handleLinkClick}
              >
                Login/Sign Up
              </Link>
            </li>
          )}
        </ul>

        <div 
          ref={hamburgerRef}
          className="hamburger"
          onClick={handleMenuToggle}
        >
          {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;