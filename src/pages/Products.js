import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { supabase } from '../config/supabase';
import { Copy, Check, Share2, Heart, Filter, Grid, List, ArrowUp } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import SearchInput from '../components/SearchInput';
import '../App.css';
import '../styles/products.css';

// Toast Notification Component
const ToastNotification = ({ message, type = 'success', onClose }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 3000);

    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className={`toast-notification ${type}`}>
      <div className="toast-content">
        <span className="toast-message">{message}</span>
        <button onClick={onClose} className="toast-close">
          ×
        </button>
      </div>
    </div>
  );
};

// Safe clipboard utility
const safeCopyToClipboard = async (text) => {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-999999px';
    textArea.style.top = '-999999px';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    
    const successful = document.execCommand('copy');
    document.body.removeChild(textArea);
    
    if (successful) return true;
    throw new Error('Clipboard not available');
    
  } catch (error) {
    const copyPrompt = window.prompt('Copy to clipboard: Ctrl+C, Enter', text);
    return !!copyPrompt;
  }
};

// Debounce utility function
const debounce = (func, wait) => {
  let timeout;
  const debounced = function(...args) {
    const later = () => {
      clearTimeout(timeout);
      func.apply(this, args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
  
  debounced.cancel = function() {
    clearTimeout(timeout);
  };
  
  return debounced;
};

// Optimized Product Card Component
const ProductCard = React.memo(({ 
  product, 
  onAddToCart, 
  onToggleWishlist, 
  onCopyLink, 
  onShare, 
  copiedProductId, 
  affiliateCode, 
  isInWishlist, 
  wishlistLoading,
  user,
  viewMode = 'grid'
}) => {
  const [imageError, setImageError] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);

  const handleAddToCart = useCallback(() => {
    onAddToCart(product);
  }, [onAddToCart, product]);

  const handleToggleWishlist = useCallback(() => {
    onToggleWishlist(product);
  }, [onToggleWishlist, product]);

  const handleCopyLink = useCallback(() => {
    onCopyLink(product);
  }, [onCopyLink, product]);

  const handleShare = useCallback(() => {
    onShare(product);
  }, [onShare, product]);

  const getOptimizedImageUrl = useCallback((url) => {
    if (!url || url.includes('/api/placeholder')) return '/api/placeholder/300/200';
    if (url.includes('postimg.cc') || url.includes('i.postimg.cc')) {
      return `${url}?quality=80&format=webp`;
    }
    return url;
  }, []);

  const imageSrc = getOptimizedImageUrl(product.image_url);

  const formatPrice = useCallback((price) => {
    return `GH₵ ${parseFloat(price).toLocaleString()}`;
  }, []);

  const getCategoryDisplayName = useCallback((category) => {
    const categoryNames = {
      'laptops': 'Laptops & Computers',
      'phones': 'Phones & Tablets',
      'monitors': 'Monitors & Displays',
      'accessories': 'Accessories',
      'storage': 'Storage Devices',
      'printers': 'Printers & Scanners'
    };
    return categoryNames[category] || category.charAt(0).toUpperCase() + category.slice(1);
  }, []);

  if (viewMode === 'list') {
    return (
      <div className="product-card list-view">
        <div className="product-image-container">
          {!imageLoaded && !imageError && (
            <div className="image-placeholder">
              <div className="loading-shimmer"></div>
            </div>
          )}
          <img 
            src={imageError ? '/api/placeholder/300/200' : imageSrc}
            alt={product.name}
            className={`product-image ${imageLoaded ? 'loaded' : 'loading'}`}
            onError={() => setImageError(true)}
            onLoad={() => setImageLoaded(true)}
            loading="lazy"
            width="200"
            height="150"
            decoding="async"
          />
          
          {product.featured && <span className="featured-badge">Featured</span>}
        </div>
        
        <div className="product-info">
          <div className="product-header">
            <div className="product-category-tag">{getCategoryDisplayName(product.category)}</div>
            {user && (
              <button
                className={`wishlist-btn ${isInWishlist ? 'in-wishlist' : ''} ${wishlistLoading ? 'loading' : ''}`}
                onClick={handleToggleWishlist}
                disabled={wishlistLoading}
                title={isInWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
              >
                <Heart size={18} fill={isInWishlist ? 'currentColor' : 'none'} />
                {wishlistLoading && <div className="wishlist-spinner"></div>}
              </button>
            )}
          </div>
          
          <h3 className="product-title">{product.name}</h3>
          <p className="product-specs">{product.short_description}</p>
          <p className="product-description">{product.description}</p>
          
          <div className="product-price-section">
            <p className="product-price">{formatPrice(product.price)}</p>
            <div className="product-stock">
              {product.stock_quantity > 0 ? (
                <span className="in-stock">✅ In Stock ({product.stock_quantity})</span>
              ) : (
                <span className="out-of-stock">❌ Out of Stock</span>
              )}
            </div>
          </div>
          
          <div className="product-actions">
            <button 
              className={`btn btn-primary ${product.stock_quantity === 0 ? 'btn-disabled' : ''}`}
              onClick={handleAddToCart}
              disabled={product.stock_quantity === 0}
            >
              {product.stock_quantity === 0 ? 'Out of Stock' : 'Add to Cart'}
            </button>
            <Link 
              to={`/product/${product.id}`}
              className="btn btn-secondary"
            >
              View Details
            </Link>
            
            {affiliateCode && (
              <div className="products-share-buttons">
                <button
                  className={`product-share-btn product-copy-btn ${copiedProductId === product.id ? 'copied' : ''}`}
                  onClick={handleCopyLink}
                  title="Copy product link with your affiliate code"
                >
                  {copiedProductId === product.id ? <Check size={14} /> : <Copy size={14} />}
                  Copy Link
                </button>
                <button
                  className="product-share-btn product-share-main-btn"
                  onClick={handleShare}
                  title="Share product with your affiliate code"
                >
                  <Share2 size={14} />
                  Share
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Grid View (default)
  return (
    <div className="product-card grid-view">
      <div className="product-image-container">
        {!imageLoaded && !imageError && (
          <div className="image-placeholder">
            <div className="loading-shimmer"></div>
          </div>
        )}
        <img 
          src={imageError ? '/api/placeholder/300/200' : imageSrc}
          alt={product.name}
          className={`product-image ${imageLoaded ? 'loaded' : 'loading'}`}
          onError={() => setImageError(true)}
          onLoad={() => setImageLoaded(true)}
          loading="lazy"
          width="300"
          height="200"
          decoding="async"
        />
        
        {product.featured && <span className="featured-badge">Featured</span>}
        
        {user && (
          <button
            className={`wishlist-btn ${isInWishlist ? 'in-wishlist' : ''} ${wishlistLoading ? 'loading' : ''}`}
            onClick={handleToggleWishlist}
            disabled={wishlistLoading}
            title={isInWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
          >
            <Heart size={18} fill={isInWishlist ? 'currentColor' : 'none'} />
            {wishlistLoading && <div className="wishlist-spinner"></div>}
          </button>
        )}
        
        {affiliateCode && (
          <div className="products-share-buttons">
            <button
              className={`product-share-btn product-copy-btn ${copiedProductId === product.id ? 'copied' : ''}`}
              onClick={handleCopyLink}
              title="Copy product link with your affiliate code"
            >
              {copiedProductId === product.id ? <Check size={14} /> : <Copy size={14} />}
            </button>
            <button
              className="product-share-btn product-share-main-btn"
              onClick={handleShare}
              title="Share product with your affiliate code"
            >
              <Share2 size={14} />
            </button>
          </div>
        )}
      </div>
      
      <div className="product-info">
        <div className="product-category-tag">{getCategoryDisplayName(product.category)}</div>
        <h3 className="product-title">{product.name}</h3>
        <p className="product-specs">{product.short_description}</p>
        
        <div className="product-price-section">
  <p className="product-price">{formatPrice(product.price)}</p>
  <div className="product-stock">
    {product.stock_quantity > 0 ? (
      <span className="product-stock-in">✅ In Stock ({product.stock_quantity})</span>
    ) : (
      <span className="product-stock-out">❌ Out of Stock</span>
    )}
  </div>
</div>
        
        <div className="product-actions">
          <button 
            className={`btn btn-primary ${product.stock_quantity === 0 ? 'btn-disabled' : ''}`}
            onClick={handleAddToCart}
            disabled={product.stock_quantity === 0}
          >
            {product.stock_quantity === 0 ? 'Out of Stock' : 'Add to Cart'}
          </button>
          <Link 
            to={`/product/${product.id}`}
            className="btn btn-secondary"
          >
            View Details
          </Link>
        </div>
      </div>
    </div>
  );
});

// Loading Component
const LoadingState = () => (
  <div className="container">
    <div className="loading-state">
      <div className="loading-spinner"></div>
      <p>Loading amazing products...</p>
    </div>
  </div>
);

// Full Screen Filter Overlay Component
const FullScreenFilterOverlay = ({ isOpen, onClose, children, onApplyFilters }) => {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fullscreen-filter-overlay">
      <div className="fullscreen-filter-backdrop" onClick={onClose}></div>
      <div className="fullscreen-filter-content">
        <div className="fullscreen-filter-header">
          <h2>Filter Products</h2>
          <div className="filter-actions">
            <button 
              className="btn btn-primary apply-filters-btn"
              onClick={onApplyFilters}
            >
              Apply Filters
            </button>
            <button 
              className="close-filters-btn"
              onClick={onClose}
            >
              ×
            </button>
          </div>
        </div>
        <div className="fullscreen-filter-body">
          {children}
        </div>
      </div>
    </div>
  );
};

// Back to Top Button Component
const BackToTopButton = ({ visible, onClick }) => {
  return (
    <button 
      className={`back-to-top-btn ${visible ? 'visible' : ''}`}
      onClick={onClick}
      aria-label="Back to top"
    >
      <ArrowUp size={16} />
      <span>Top</span>
    </button>
  );
};

// Helper function to parse URL parameters
const parseUrlParams = (searchParams) => {
  const category = searchParams.get('category') || '';
  const search = searchParams.get('search') || '';
  const brands = searchParams.get('brands') ? searchParams.get('brands').split(',') : [];
  const priceRange = searchParams.get('maxPrice') ? parseInt(searchParams.get('maxPrice')) : 25000;
  const sort = searchParams.get('sort') || 'name';
  
  return { category, search, brands, priceRange, sort };
};

const Products = () => {
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const [copiedProductId, setCopiedProductId] = useState(null);
  const [affiliateCode, setAffiliateCode] = useState('');
  const [wishlist, setWishlist] = useState([]);
  const [wishlistLoading, setWishlistLoading] = useState(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [viewMode, setViewMode] = useState('grid');
  const [showBackToTop, setShowBackToTop] = useState(false);
  
  const { user } = useAuth();
  
  const categories = useMemo(() => ['laptops', 'phones', 'monitors', 'accessories', 'storage', 'printers'], []);
  
  const brands = useMemo(() => ({
    laptops: ['HP', 'Dell', 'Lenovo', 'Apple', 'Asus', 'Acer', 'Microsoft', 'Samsung', 'Toshiba', 'MSI'],
    phones: ['Apple', 'Samsung', 'Google', 'Huawei', 'Xiaomi', 'Oppo', 'Vivo', 'Tecno', 'Infinix', 'Nokia'],
    monitors: ['Dell', 'HP', 'Samsung', 'LG', 'Acer', 'Asus', 'BenQ', 'ViewSonic', 'Philips', 'AOC'],
    accessories: ['Logitech', 'Microsoft', 'Apple', 'Samsung', 'Anker', 'JBL', 'Sony', 'Razer', 'Corsair', 'HyperX'],
    storage: ['Seagate', 'Western Digital', 'Samsung', 'Toshiba', 'Kingston', 'SanDisk', 'Crucial', 'Transcend'],
    printers: ['HP', 'Canon', 'Epson', 'Brother', 'Xerox', 'Lexmark', 'Ricoh', 'Kyocera']
  }), []);

  const priceRanges = useMemo(() => ({
    laptops: { min: 1500, max: 25000, step: 500 },
    phones: { min: 150, max: 20000, step: 300 },
    monitors: { min: 300, max: 10000, step: 500 },
    accessories: { min: 50, max: 5000, step: 50 },
    storage: { min: 50, max: 3000, step: 50 },
    printers: { min: 500, max: 10000, step: 500 },
    default: { min: 0, max: 25000, step: 100 }
  }), []);

  // Separate search states
  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState(searchParams.get('search') || '');
  
  // Temporary filter state for multiple selections
  const [tempFilters, setTempFilters] = useState({
    category: searchParams.get('category') || '',
    brands: searchParams.get('brands') ? searchParams.get('brands').split(',') : [],
    priceRange: searchParams.get('maxPrice') ? parseInt(searchParams.get('maxPrice')) : 25000,
    sort: searchParams.get('sort') || 'name'
  });

  // Active filters state
  const [activeFilters, setActiveFilters] = useState({
    category: searchParams.get('category') || '',
    brands: searchParams.get('brands') ? searchParams.get('brands').split(',') : [],
    priceRange: searchParams.get('maxPrice') ? parseInt(searchParams.get('maxPrice')) : 25000,
    sort: searchParams.get('sort') || 'name'
  });

  // Enhanced URL parameter handling
  useEffect(() => {
    const { category, search, brands, priceRange, sort } = parseUrlParams(searchParams);
    
    // Set both temp and active filters from URL
    const filtersFromUrl = { category, brands, priceRange, sort };
    setTempFilters(filtersFromUrl);
    setActiveFilters(filtersFromUrl);
    
    // Set search queries if present
    if (search) {
      setSearchQuery(search);
      setDebouncedSearchQuery(search);
    }
  }, [searchParams]);

  // Back to Top functionality
  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
      setShowBackToTop(scrollTop > 400);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Auto-scroll to products when filters are applied from URL
  useEffect(() => {
    // If we have active filters (meaning we came from a footer link), scroll to products
    if (activeFilters.category || debouncedSearchQuery) {
      setTimeout(() => {
        const productsSection = document.querySelector('.products-content');
        if (productsSection) {
          productsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 100);
    }
  }, [activeFilters.category, debouncedSearchQuery]);

  // Debounced search effect
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
      
      // Update URL with debounced search param
      const params = new URLSearchParams(searchParams);
      if (searchQuery) {
        params.set('search', searchQuery);
      } else {
        params.delete('search');
      }
      setSearchParams(params);
    }, 500); // Wait 500ms after user stops typing

    return () => {
      clearTimeout(handler);
    };
  }, [searchQuery, searchParams, setSearchParams]);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  };

  // Load data
  useEffect(() => {
    loadProducts();
    loadAffiliateCode();
    if (user) loadWishlist();
  }, [user]);

  // Filter products when active filters or DEBOUNCED search change
  useEffect(() => {
    filterProducts();
  }, [products, activeFilters, debouncedSearchQuery]);

  const loadProducts = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('name');

      if (error) throw error;
      setProducts(data || []);
    } catch (error) {
      console.error('Error loading products:', error);
      showToast('Failed to load products. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadAffiliateCode = useCallback(async () => {
    try {
      if (user) {
        const { data: affiliate, error } = await supabase
          .from('affiliates')
          .select('affiliate_code')
          .eq('user_id', user.id)
          .single();

        if (!error && affiliate) {
          setAffiliateCode(affiliate.affiliate_code);
        }
      }
    } catch (error) {
      console.error('Error loading affiliate code:', error);
    }
  }, [user]);

  const loadWishlist = useCallback(async () => {
    try {
      if (!user) {
        setWishlist([]);
        return;
      }

      const { data, error } = await supabase
        .from('wishlist')
        .select('product_id')
        .eq('user_id', user.id)
        .limit(1000);

      if (error) {
        console.error('Wishlist error:', error);
        setWishlist([]);
        return;
      }
      
      const wishlistIds = data?.map(item => 
        typeof item.product_id === 'string' ? parseInt(item.product_id) : item.product_id
      ) || [];
      
      setWishlist(wishlistIds);
    } catch (error) {
      console.error('Wishlist error:', error);
      setWishlist([]);
    }
  }, [user]);

  const toggleWishlist = useCallback(async (product) => {
    if (wishlistLoading === product.id) return;
    
    setWishlistLoading(product.id);
    try {
      if (!user) {
        showToast('Please log in to manage your wishlist', 'error');
        return;
      }

      const productId = typeof product.id === 'string' ? parseInt(product.id) : product.id;
      const isCurrentlyInWishlist = wishlist.includes(productId);

      if (isCurrentlyInWishlist) {
        const { error } = await supabase
          .from('wishlist')
          .delete()
          .eq('user_id', user.id)
          .eq('product_id', productId);

        if (error && error.code !== 'PGRST116') throw error;
        
        setWishlist(prev => prev.filter(id => id !== productId));
        showToast('Removed from wishlist', 'success');
      } else {
        const { error } = await supabase
          .from('wishlist')
          .insert({
            user_id: user.id,
            product_id: productId
          });

        if (error && error.code !== '23505') throw error;
        
        setWishlist(prev => [...prev, productId]);
        showToast('Added to wishlist!', 'success');
      }
    } catch (error) {
      console.error('Wishlist error:', error);
      showToast('Error updating wishlist. Please try again.', 'error');
    } finally {
      setWishlistLoading(null);
    }
  }, [user, wishlistLoading, wishlist]);

  // Filter products with multiple criteria - UPDATED to use debouncedSearchQuery
  const filterProducts = useCallback(() => {
    let filtered = [...products];

    // Apply search filter (always active) - using debounced search query
    if (debouncedSearchQuery) {
      const searchTerm = debouncedSearchQuery.toLowerCase().trim();
      const searchTerms = searchTerm.split(/\s+/).filter(term => term.length > 0);
      
      if (searchTerms.length > 0) {
        filtered = filtered.filter(product => {
          const searchableText = `
            ${product.name} 
            ${product.description} 
            ${product.category} 
            ${product.brand || ''}
            ${product.short_description}
          `.toLowerCase();
          
          return searchTerms.every(term => searchableText.includes(term));
        });
      }
    }

    // Apply category filter
    if (activeFilters.category) {
      filtered = filtered.filter(product => product.category === activeFilters.category);
    }

    // Apply brand filters (multiple brands)
    if (activeFilters.brands.length > 0) {
      filtered = filtered.filter(product => 
        activeFilters.brands.some(brand => 
          product.name.toLowerCase().includes(brand.toLowerCase()) ||
          product.brand?.toLowerCase() === brand.toLowerCase()
        )
      );
    }

    // Apply price filter
    filtered = filtered.filter(product => parseFloat(product.price) <= activeFilters.priceRange);

    // Apply sorting
    switch (activeFilters.sort) {
      case 'price-low':
        filtered.sort((a, b) => parseFloat(a.price) - parseFloat(b.price));
        break;
      case 'price-high':
        filtered.sort((a, b) => parseFloat(b.price) - parseFloat(a.price));
        break;
      case 'name':
      default:
        filtered.sort((a, b) => a.name.localeCompare(b.name));
        break;
    }

    setFilteredProducts(filtered);
  }, [products, activeFilters, debouncedSearchQuery]);

  // Handle temporary filter changes
  const handleTempFilterChange = useCallback((key, value) => {
    setTempFilters(prev => ({ ...prev, [key]: value }));
  }, []);

  // Handle brand selection (multiple)
  const handleBrandToggle = useCallback((brand) => {
    setTempFilters(prev => {
      const currentBrands = [...prev.brands];
      const brandIndex = currentBrands.indexOf(brand);
      
      if (brandIndex > -1) {
        currentBrands.splice(brandIndex, 1);
      } else {
        currentBrands.push(brand);
      }
      
      return { ...prev, brands: currentBrands };
    });
  }, []);

  // Apply all filters at once
  const applyFilters = useCallback(() => {
    setActiveFilters(tempFilters);
    
    // Update URL params
    const params = new URLSearchParams();
    if (tempFilters.category) params.set('category', tempFilters.category);
    if (tempFilters.brands.length > 0) params.set('brands', tempFilters.brands.join(','));
    if (debouncedSearchQuery) params.set('search', debouncedSearchQuery);
    params.set('maxPrice', tempFilters.priceRange.toString());
    params.set('sort', tempFilters.sort);
    
    setSearchParams(params);
    setMobileFiltersOpen(false);
    
    showToast('Filters applied successfully!', 'success');
  }, [tempFilters, debouncedSearchQuery, setSearchParams]);

  // Clear all filters
  const clearAllFilters = useCallback(() => {
    const defaultFilters = {
      category: '',
      brands: [],
      priceRange: 25000,
      sort: 'name'
    };
    
    setTempFilters(defaultFilters);
    setActiveFilters(defaultFilters);
    setSearchQuery('');
    setDebouncedSearchQuery('');
    setSearchParams({});
    setMobileFiltersOpen(false);
    
    showToast('All filters cleared', 'success');
  }, [setSearchParams]);

  // Handle search input - SIMPLIFIED, no longer updates URL immediately
  const handleSearchChange = useCallback((value) => {
    setSearchQuery(value);
    // URL update is now handled by the debounced effect
  }, []);

  // Handle search clear
  const handleSearchClear = useCallback(() => {
    setSearchQuery('');
    setDebouncedSearchQuery('');
    
    // Update URL
    const params = new URLSearchParams(searchParams);
    params.delete('search');
    setSearchParams(params);
  }, [searchParams, setSearchParams]);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
  }, []);

  const closeToast = useCallback(() => setToast(null), []);

  const addToCart = useCallback((product) => {
    const cart = JSON.parse(localStorage.getItem('deetech-cart')) || [];
    const existingItemIndex = cart.findIndex(item => item.id === product.id);
    
    if (existingItemIndex > -1) {
      cart[existingItemIndex].quantity += 1;
    } else {
      cart.push({
        id: product.id,
        name: product.name,
        price: parseFloat(product.price),
        image_url: product.image_url,
        quantity: 1
      });
    }
    
    localStorage.setItem('deetech-cart', JSON.stringify(cart));
    showToast(`🎉 ${product.name} added to cart!`, 'success');
    
    requestAnimationFrame(() => {
      window.dispatchEvent(new CustomEvent('cartUpdated'));
      window.dispatchEvent(new Event('storage'));
    });
  }, [showToast]);

  const copyProductLink = useCallback(async (product) => {
    const productUrl = `${window.location.origin}/product/${product.id}`;
    let shareText = `${product.name} - GH₵ ${parseFloat(product.price).toLocaleString()}\n${productUrl}`;
    
    if (affiliateCode) {
      shareText += `\n\nUse code "${affiliateCode}" at checkout for great deals! 🚀`;
    }
    
    try {
      const success = await safeCopyToClipboard(shareText);
      
      if (success) {
        setCopiedProductId(product.id);
        showToast(`Product link copied! ${affiliateCode ? 'Your affiliate code is included!' : ''}`, 'success');
        setTimeout(() => setCopiedProductId(null), 2000);
      } else {
        showToast('📋 Please copy the link manually from the prompt', 'info');
      }
    } catch (error) {
      showToast('Failed to copy link', 'error');
    }
  }, [affiliateCode, showToast]);

  const shareProduct = useCallback(async (product) => {
    const productUrl = `${window.location.origin}/product/${product.id}`;
    let shareText = `Check out this amazing product from DEETECH COMPUTERS!\n\n${product.name} - GH₵ ${parseFloat(product.price).toLocaleString()}\n${product.short_description}\n\n${productUrl}`;
    
    if (affiliateCode) {
      shareText += `\n\nUse my code "${affiliateCode}" at checkout for great deals! I'll also earn commission! 🚀`;
    }

    if (navigator.share) {
      try {
        await navigator.share({
          title: product.name,
          text: shareText,
          url: productUrl,
        });
        showToast('Product shared successfully!', 'success');
      } catch (error) {
        if (error.name !== 'AbortError') {
          const success = await safeCopyToClipboard(shareText);
          if (success) {
            showToast(`Product link copied! ${affiliateCode ? 'Your affiliate code is included!' : ''}`, 'success');
          }
        }
      }
    } else {
      const success = await safeCopyToClipboard(shareText);
      if (success) {
        showToast(`Product link copied! ${affiliateCode ? 'Your affiliate code is included!' : ''}`, 'success');
      }
    }
  }, [affiliateCode, showToast]);

  const getCategoryDisplayName = useCallback((category) => {
    const categoryNames = {
      'laptops': 'Laptops & Computers',
      'phones': 'Phones & Tablets',
      'monitors': 'Monitors & Displays',
      'accessories': 'Accessories',
      'storage': 'Storage Devices',
      'printers': 'Printers & Scanners'
    };
    return categoryNames[category] || category.charAt(0).toUpperCase() + category.slice(1);
  }, []);

  const getAvailableBrands = useMemo(() => {
    if (!tempFilters.category) return [];
    return brands[tempFilters.category] || [];
  }, [tempFilters.category, brands]);

  const getCurrentPriceRange = useMemo(() => {
    if (tempFilters.category && priceRanges[tempFilters.category]) {
      return priceRanges[tempFilters.category];
    }
    return priceRanges.default;
  }, [tempFilters.category, priceRanges]);

  const formatPrice = useCallback((price) => {
    return `GH₵ ${parseFloat(price).toLocaleString()}`;
  }, []);

  const currentPriceRange = getCurrentPriceRange;

  const getSliderBackground = useCallback((price) => {
    const percentage = ((price - currentPriceRange.min) / (currentPriceRange.max - currentPriceRange.min)) * 100;
    return {
      background: `linear-gradient(to right, var(--primary-color) 0%, var(--primary-color) ${percentage}%, var(--gray-300) ${percentage}%, var(--gray-300) 100%)`
    };
  }, [currentPriceRange]);

  // Check if we have active filters - UPDATED to use debouncedSearchQuery
  const hasActiveFilters = activeFilters.category || activeFilters.brands.length > 0 || activeFilters.priceRange < 25000 || debouncedSearchQuery;

  if (loading) return <LoadingState />;

  // Filter sidebar content for full screen overlay
  const filterSidebarContent = (
    <>
      {/* Category Filter */}
      <div className="filter-group">
        <label>Category</label>
        <select 
          value={tempFilters.category}
          onChange={(e) => handleTempFilterChange('category', e.target.value)}
        >
          <option value="">All Categories</option>
          {categories.map(category => (
            <option key={category} value={category}>
              {getCategoryDisplayName(category)}
            </option>
          ))}
        </select>
      </div>

      {/* Brand Filter - Multiple Selection */}
      {tempFilters.category && getAvailableBrands.length > 0 && (
        <div className="filter-group">
          <label>Brands ({tempFilters.brands.length} selected)</label>
          <div className="brand-options-grid">
            {getAvailableBrands.map(brand => (
              <button
                key={brand}
                className={`brand-option ${tempFilters.brands.includes(brand) ? 'active' : ''}`}
                onClick={() => handleBrandToggle(brand)}
              >
                {brand}
                {tempFilters.brands.includes(brand) && <Check size={14} />}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Price Filter */}
      <div className="filter-group">
        <label>Max Price: {formatPrice(tempFilters.priceRange)}</label>
        <div className="price-slider-container">
          <input
            type="range"
            min={currentPriceRange.min}
            max={currentPriceRange.max}
            step={currentPriceRange.step}
            value={tempFilters.priceRange}
            onChange={(e) => handleTempFilterChange('priceRange', parseInt(e.target.value))}
            className="price-slider"
            style={getSliderBackground(tempFilters.priceRange)}
          />
          <div className="price-labels">
            <span>{formatPrice(currentPriceRange.min)}</span>
            <span>{formatPrice(currentPriceRange.max)}</span>
          </div>
        </div>
      </div>

      {/* Sort Filter */}
      <div className="filter-group">
        <label>Sort By</label>
        <select 
          value={tempFilters.sort}
          onChange={(e) => handleTempFilterChange('sort', e.target.value)}
        >
          <option value="name">Name A-Z</option>
          <option value="price-low">Price: Low to High</option>
          <option value="price-high">Price: High to Low</option>
        </select>
      </div>

      {/* Selected Filters Preview */}
      {(tempFilters.category || tempFilters.brands.length > 0 || tempFilters.priceRange < 25000) && (
        <div className="selected-filters-preview">
          <h4>Selected Filters:</h4>
          <div className="selected-filter-tags">
            {tempFilters.category && (
              <span className="filter-tag">
                {getCategoryDisplayName(tempFilters.category)}
              </span>
            )}
            {tempFilters.brands.map(brand => (
              <span key={brand} className="filter-tag">
                {brand}
              </span>
            ))}
            {tempFilters.priceRange < 25000 && (
              <span className="filter-tag">
                Under {formatPrice(tempFilters.priceRange)}
              </span>
            )}
          </div>
        </div>
      )}
    </>
  );

  return (
    <div className="products-page">
      {toast && <ToastNotification message={toast.message} type={toast.type} onClose={closeToast} />}
      
      {/* Page Header */}
      <div className="page-header">
        <div className="container">
          <h1>Our Products</h1>
          <p>Discover our wide range of quality computers and accessories</p>
          
          {/* Clean Search Bar using SearchInput component */}
          <div className="sticky-search-container">
            <SearchInput
              value={searchQuery}
              onChange={handleSearchChange}
              onClear={handleSearchClear}
              placeholder="Search products by name, brand, category..."
              className="products-search-input"
            />
            
            <div className="header-controls">
              <button 
                className="btn btn-primary filter-toggle-btn"
                onClick={() => setMobileFiltersOpen(true)}
              >
                <Filter size={16} />
                Filters
                {hasActiveFilters && <span className="filter-indicator"></span>}
              </button>
              
              {/* View Mode Toggle */}
              <div className="view-mode-toggle">
                <button
                  className={`view-mode-btn ${viewMode === 'grid' ? 'active' : ''}`}
                  onClick={() => setViewMode('grid')}
                  title="Grid View"
                >
                  <Grid size={16} />
                </button>
                <button
                  className={`view-mode-btn ${viewMode === 'list' ? 'active' : ''}`}
                  onClick={() => setViewMode('list')}
                  title="List View"
                >
                  <List size={16} />
                </button>
              </div>
            </div>
          </div>
          
          {affiliateCode && (
            <div className="affiliate-notice">
              <div className="affiliate-badge">
                <Share2 size={16} />
                <span>Affiliate Mode Active - Your code: <strong>{affiliateCode}</strong></span>
              </div>
              <p className="affiliate-help">
                Share products with your affiliate code automatically included!
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="container">
        <div className="products-layout">
          {/* Full Screen Filter Overlay */}
          <FullScreenFilterOverlay 
            isOpen={mobileFiltersOpen} 
            onClose={() => setMobileFiltersOpen(false)}
            onApplyFilters={applyFilters}
          >
            {filterSidebarContent}
          </FullScreenFilterOverlay>

          {/* Products Content */}
          <div className="products-content">
            {/* Products Summary */}
            <div className="products-summary">
              <p>
                Showing <strong>{filteredProducts.length}</strong> of <strong>{products.length}</strong> products
                {hasActiveFilters && ' (filtered)'}
                {debouncedSearchQuery && ` for "${debouncedSearchQuery}"`}
              </p>
              
              {/* Active Filters Display */}
              {hasActiveFilters && (
                <div className="active-filters-display">
                  <div className="active-filters-header">
                    <span>Active Filters:</span>
                    <button onClick={clearAllFilters} className="clear-all-btn">
                      Clear All
                    </button>
                  </div>
                  <div className="active-filter-tags">
                    {activeFilters.category && (
                      <span className="filter-tag">
                        {getCategoryDisplayName(activeFilters.category)}
                        <button onClick={() => {
                          setActiveFilters(prev => ({ ...prev, category: '' }));
                          setTempFilters(prev => ({ ...prev, category: '' }));
                        }}>×</button>
                      </span>
                    )}
                    {activeFilters.brands.map(brand => (
                      <span key={brand} className="filter-tag">
                        {brand}
                        <button onClick={() => {
                          const newBrands = activeFilters.brands.filter(b => b !== brand);
                          setActiveFilters(prev => ({ ...prev, brands: newBrands }));
                          setTempFilters(prev => ({ ...prev, brands: newBrands }));
                        }}>×</button>
                      </span>
                    ))}
                    {activeFilters.priceRange < 25000 && (
                      <span className="filter-tag">
                        Under {formatPrice(activeFilters.priceRange)}
                        <button onClick={() => {
                          setActiveFilters(prev => ({ ...prev, priceRange: 25000 }));
                          setTempFilters(prev => ({ ...prev, priceRange: 25000 }));
                        }}>×</button>
                      </span>
                    )}
                    {debouncedSearchQuery && (
                      <span className="filter-tag">
                        Search: "{debouncedSearchQuery}"
                        <button onClick={() => handleSearchClear()}>×</button>
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Products Grid/List */}
            <div className={`products-display ${viewMode}-view`}>
              {filteredProducts.length > 0 ? (
                <div className={`products-container ${viewMode === 'grid' ? 'grid-container' : 'list-container'}`}>
                  {filteredProducts.map(product => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onAddToCart={addToCart}
                      onToggleWishlist={toggleWishlist}
                      onCopyLink={copyProductLink}
                      onShare={shareProduct}
                      copiedProductId={copiedProductId}
                      affiliateCode={affiliateCode}
                      isInWishlist={wishlist.includes(typeof product.id === 'string' ? parseInt(product.id) : product.id)}
                      wishlistLoading={wishlistLoading === product.id}
                      user={user}
                      viewMode={viewMode}
                    />
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <h3>No Products Found</h3>
                  <p>
                    {debouncedSearchQuery 
                      ? `No products found for "${debouncedSearchQuery}"`
                      : activeFilters.category
                      ? `No products found in ${getCategoryDisplayName(activeFilters.category)} category`
                      : 'No products available at the moment.'
                    }
                    {activeFilters.brands.length > 0 && ` with brands: ${activeFilters.brands.join(', ')}`}
                    {activeFilters.priceRange < 25000 && ` under ${formatPrice(activeFilters.priceRange)}`}
                  </p>
                  <button onClick={clearAllFilters} className="btn btn-primary">
                    View All Products
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Back to Top Button */}
      <BackToTopButton 
        visible={showBackToTop} 
        onClick={scrollToTop} 
      />
    </div>
  );
};

export default Products;