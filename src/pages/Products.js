import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { supabase } from '../config/supabase';
import { Copy, Check, Share2, Heart } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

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

// Safe clipboard utility with multiple fallbacks
const safeCopyToClipboard = async (text) => {
  try {
    // Method 1: Modern clipboard API
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    
    // Method 2: Legacy execCommand method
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
    
    if (successful) {
      return true;
    }
    
    // Method 3: Fallback - show text for manual copy
    throw new Error('Clipboard not available');
    
  } catch (error) {
    console.warn('Clipboard copy failed:', error);
    
    // Method 4: Show text in prompt for manual copy
    const copyPrompt = window.prompt(
      'Copy to clipboard: Ctrl+C, Enter', 
      text
    );
    
    return !!copyPrompt; // Return true if user pressed OK
  }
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
  user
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

  // Get optimized image URL
  const getOptimizedImageUrl = useCallback((url) => {
    if (!url || url.includes('/api/placeholder')) return '/api/placeholder/300/200';
    
    // Add optimization parameters for external images
    if (url.includes('postimg.cc') || url.includes('i.postimg.cc')) {
      return `${url}?quality=80&format=webp`;
    }
    
    return url;
  }, []);

  const imageSrc = getOptimizedImageUrl(product.image_url);

  const formatPrice = useCallback((price) => {
    return `GH₵ ${price.toLocaleString()}`;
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

  return (
    <div className="product-card">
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
          fetchPriority="low"
        />
        {product.featured && <span className="featured-badge">Featured</span>}
        
        {/* Wishlist Button - ONLY SHOW FOR LOGGED-IN USERS */}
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
        
        {/* Affiliate Share Buttons - Products Page Specific */}
        {affiliateCode && (
          <div className="products-share-buttons">
            <button
              className="product-share-btn product-copy-btn"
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
        
        <p className="product-price">{formatPrice(parseFloat(product.price))}</p>
        <div className="product-stock">
          {product.stock_quantity > 0 ? (
            <span className="in-stock">In Stock ({product.stock_quantity})</span>
          ) : (
            <span className="out-of-stock">Out of Stock</span>
          )}
        </div>
        <div className="product-actions">
          <button 
            className="btn btn-small"
            onClick={handleAddToCart}
            disabled={product.stock_quantity === 0}
          >
            {product.stock_quantity === 0 ? 'Out of Stock' : 'Add to Cart'}
          </button>
          <Link 
            to={`/product/${product.id}`}
            className="btn btn-small btn-secondary"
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
  
  // Get user from auth context
  const { user } = useAuth();
  
  // Categories and Brands - Memoized
  const categories = useMemo(() => ['laptops', 'phones', 'monitors', 'accessories', 'storage', 'printers'], []);
  
  const brands = useMemo(() => ({
    laptops: ['HP', 'Dell', 'Lenovo', 'Apple', 'Asus', 'Acer', 'Microsoft', 'Samsung', 'Toshiba', 'MSI'],
    phones: ['Apple', 'Samsung', 'Google', 'Huawei', 'Xiaomi', 'Oppo', 'Vivo', 'Tecno', 'Infinix', 'Nokia'],
    monitors: ['Dell', 'HP', 'Samsung', 'LG', 'Acer', 'Asus', 'BenQ', 'ViewSonic', 'Philips', 'AOC'],
    accessories: ['Logitech', 'Microsoft', 'Apple', 'Samsung', 'Anker', 'JBL', 'Sony', 'Razer', 'Corsair', 'HyperX'],
    storage: ['Seagate', 'Western Digital', 'Samsung', 'Toshiba', 'Kingston', 'SanDisk', 'Crucial', 'Transcend'],
    printers: ['HP', 'Canon', 'Epson', 'Brother', 'Xerox', 'Lexmark', 'Ricoh', 'Kyocera']
  }), []);

  // Price ranges per category with steps - Memoized
  const priceRanges = useMemo(() => ({
    laptops: { min: 1500, max: 25000, step: 500 },
    phones: { min: 150, max: 20000, step: 300 },
    monitors: { min: 300, max: 10000, step: 500 },
    accessories: { min: 50, max: 5000, step: 50 },
    storage: { min: 50, max: 3000, step: 50 },
    printers: { min: 500, max: 10000, step: 500 },
    default: { min: 0, max: 25000, step: 100 }
  }), []);

  const [filters, setFilters] = useState({
    category: searchParams.get('category') || '',
    brand: searchParams.get('brand') || '',
    search: searchParams.get('search') || '',
    sort: 'name',
    maxPrice: 25000
  });

  // Load data on component mount
  useEffect(() => {
    loadProducts();
    loadAffiliateCode();
    // Only load wishlist if user is logged in
    if (user) {
      loadWishlist();
    }
  }, [user]);

  // Filter products when products or filters change
  useEffect(() => {
    filterProducts();
  }, [products, filters]);

  // Memoized data loading functions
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
      showToast({
        message: 'Failed to load products. Please try again.',
        type: 'error'
      });
    } finally {
      setLoading(false);
    }
  }, []);

  const loadAffiliateCode = useCallback(async () => {
    try {
      // Check if user is logged in and has affiliate code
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
        console.log('No user logged in, setting empty wishlist');
        setWishlist([]);
        return;
      }

      console.log('Loading wishlist for user:', user.id);

      const { data, error } = await supabase
        .from('wishlist')
        .select('product_id')
        .eq('user_id', user.id)
        .limit(1000);

      if (error) {
        console.error('Wishlist query error:', {
          code: error.code,
          message: error.message,
          details: error.details,
          hint: error.hint,
          status: error.status
        });
        
        // For 406 errors, try a different approach
        if (error.status === 406) {
          console.log('406 error detected, trying alternative approach...');
          await tryAlternativeWishlistLoad(user.id);
          return;
        }
        
        setWishlist([]);
        return;
      }
      
      // Convert product IDs to numbers for comparison
      const wishlistIds = data?.map(item => 
        typeof item.product_id === 'string' ? parseInt(item.product_id) : item.product_id
      ) || [];
      
      console.log('Successfully loaded wishlist items:', wishlistIds.length);
      setWishlist(wishlistIds);
    } catch (error) {
      console.error('Unexpected error in loadWishlist:', error);
      setWishlist([]);
    }
  }, [user]);

  // Alternative approach for 406 errors
  const tryAlternativeWishlistLoad = useCallback(async (userId) => {
    try {
      console.log('Trying alternative wishlist load method...');
      
      // Try with a simpler query
      const { data, error } = await supabase
        .from('wishlist')
        .select('*')
        .eq('user_id', userId);
      
      if (error) {
        console.error('Alternative method also failed:', error);
        setWishlist([]);
        return;
      }
      
      const wishlistIds = data?.map(item => 
        typeof item.product_id === 'string' ? parseInt(item.product_id) : item.product_id
      ) || [];
      
      console.log('Alternative method succeeded, loaded:', wishlistIds.length);
      setWishlist(wishlistIds);
    } catch (altError) {
      console.error('Alternative method error:', altError);
      setWishlist([]);
    }
  }, []);

  const toggleWishlist = useCallback(async (product) => {
    if (wishlistLoading === product.id) return;
    
    setWishlistLoading(product.id);
    try {
      if (!user) {
        showToast('Please log in to manage your wishlist', 'error');
        return;
      }

      const productId = typeof product.id === 'string' ? parseInt(product.id) : product.id;
      const isCurrentlyInWishlist = isInWishlist(productId);

      console.log(`Toggling wishlist: product ${productId}, currently in wishlist: ${isCurrentlyInWishlist}`);

      if (isCurrentlyInWishlist) {
        // Remove from wishlist - use multiple conditions for safety
        const { error } = await supabase
          .from('wishlist')
          .delete()
          .eq('user_id', user.id)
          .eq('product_id', productId);

        if (error) {
          // If delete fails, it might be because the item doesn't exist
          console.error('Delete error:', error);
          if (error.code === 'PGRST116') {
            // Item doesn't exist, just update local state
            console.log('Item not found in wishlist during delete, updating local state only');
          } else {
            throw error;
          }
        }
        
        setWishlist(prev => prev.filter(id => id !== productId));
        showToast('Removed from wishlist', 'success');
      } else {
        // Add to wishlist
        const { error } = await supabase
          .from('wishlist')
          .insert({
            user_id: user.id,
            product_id: productId
          })
          .select();

        if (error) {
          // If insert fails, check if it's a duplicate
          if (error.code === '23505') {
            console.log('Item already in wishlist, updating local state');
            // Item already exists, just update local state
          } else {
            throw error;
          }
        }
        
        setWishlist(prev => [...prev, productId]);
        showToast('Added to wishlist!', 'success');
      }
    } catch (error) {
      console.error('Error in toggleWishlist:', {
        code: error.code,
        message: error.message,
        details: error.details
      });
      
      // More specific error messages
      if (error.code === '42501') {
        showToast('Permission denied. Please check if you are logged in.', 'error');
      } else if (error.status === 406) {
        showToast('Wishlist service temporarily unavailable. Please try again later.', 'error');
      } else if (error.code === '23505') {
        showToast('Item is already in your wishlist', 'info');
      } else {
        showToast('Error updating wishlist. Please try again.', 'error');
      }
    } finally {
      setWishlistLoading(null);
    }
  }, [user, wishlistLoading]);

  // Optimized filter function
  const filterProducts = useCallback(() => {
    let filtered = [...products];

    // Apply category filter
    if (filters.category) {
      filtered = filtered.filter(product => product.category === filters.category);
    }

    // Apply brand filter
    if (filters.brand) {
      filtered = filtered.filter(product => 
        product.name.toLowerCase().includes(filters.brand.toLowerCase()) ||
        product.brand?.toLowerCase() === filters.brand.toLowerCase()
      );
    }

    // Apply price range filter - show products up to the selected max price
    filtered = filtered.filter(product => {
      const price = parseFloat(product.price);
      return price <= filters.maxPrice;
    });

    // Apply search filter
    if (filters.search) {
      const searchTerm = filters.search.toLowerCase();
      filtered = filtered.filter(product =>
        product.name.toLowerCase().includes(searchTerm) ||
        product.description.toLowerCase().includes(searchTerm) ||
        product.category.toLowerCase().includes(searchTerm) ||
        product.brand?.toLowerCase().includes(searchTerm)
      );
    }

    // Apply sorting
    switch (filters.sort) {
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
  }, [products, filters]);

  const handleFilterChange = useCallback((key, value) => {
    const newFilters = { ...filters, [key]: value };
    
    // Reset brand and price when category changes
    if (key === 'category') {
      newFilters.brand = '';
      // Reset to max price for the new category
      const range = priceRanges[value] || priceRanges.default;
      newFilters.maxPrice = range.max;
    }
    
    setFilters(newFilters);
    
    // Update URL params
    const params = new URLSearchParams();
    if (newFilters.category) params.set('category', newFilters.category);
    if (newFilters.brand) params.set('brand', newFilters.brand);
    if (newFilters.search) params.set('search', newFilters.search);
    setSearchParams(params);
  }, [filters, priceRanges, setSearchParams]);

  const handlePriceChange = useCallback((maxPrice) => {
    setFilters(prev => ({
      ...prev,
      maxPrice: parseInt(maxPrice)
    }));
  }, []);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
  }, []);

  const closeToast = useCallback(() => {
    setToast(null);
  }, []);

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
    
    // Show success toast
    showToast(`🎉 ${product.name} added to cart!`, 'success');
    
    // Batch DOM updates for better performance
    requestAnimationFrame(() => {
      window.dispatchEvent(new CustomEvent('cartUpdated'));
      window.dispatchEvent(new Event('storage'));
    });
  }, [showToast]);

  // FIXED: Copy product link with safe clipboard
  const copyProductLink = useCallback(async (product) => {
    const productUrl = `${window.location.origin}/product/${product.id}`;
    let shareText = `${product.name} - ${formatPrice(parseFloat(product.price))}\n${productUrl}`;
    
    // Add affiliate code if available
    if (affiliateCode) {
      shareText += `\n\nUse code "${affiliateCode}" at checkout for great deals! 🚀`;
    }
    
    try {
      const success = await safeCopyToClipboard(shareText);
      
      if (success) {
        setCopiedProductId(product.id);
        showToast(`Product link copied! ${affiliateCode ? 'Your affiliate code is included!' : ''}`, 'success');
      } else {
        showToast('📋 Please copy the link manually from the prompt', 'info');
      }
      
      setTimeout(() => {
        setCopiedProductId(null);
      }, 2000);
    } catch (error) {
      console.error('Failed to copy:', error);
      showToast('Failed to copy link', 'error');
    }
  }, [affiliateCode, showToast]);

  // FIXED: Share product with safe clipboard
  const shareProduct = useCallback(async (product) => {
    const productUrl = `${window.location.origin}/product/${product.id}`;
    let shareText = `Check out this amazing product from DEETECH COMPUTERS!\n\n${product.name} - ${formatPrice(parseFloat(product.price))}\n${product.short_description}\n\n${productUrl}`;
    
    // Add affiliate code if available
    if (affiliateCode) {
      shareText += `\n\nUse my code "${affiliateCode}" at checkout for great deals! I'll also earn commission! 🚀`;
    }

    // Check if Web Share API is available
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
          // Fallback to clipboard
          const success = await safeCopyToClipboard(shareText);
          if (success) {
            showToast(`Product link copied! ${affiliateCode ? 'Your affiliate code is included!' : ''}`, 'success');
          } else {
            showToast('📋 Please copy the link manually', 'info');
          }
        }
      }
    } else {
      // Fallback to clipboard
      const success = await safeCopyToClipboard(shareText);
      if (success) {
        showToast(`Product link copied! ${affiliateCode ? 'Your affiliate code is included!' : ''}`, 'success');
      } else {
        showToast('📋 Please copy the link manually from the prompt', 'info');
      }
    }
  }, [affiliateCode, showToast]);

  // Memoized utility functions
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
    if (!filters.category) return [];
    return brands[filters.category] || [];
  }, [filters.category, brands]);

  const getCurrentPriceRange = useMemo(() => {
    if (filters.category && priceRanges[filters.category]) {
      return priceRanges[filters.category];
    }
    return priceRanges.default;
  }, [filters.category, priceRanges]);

  const formatPrice = useCallback((price) => {
    return `GH₵ ${price.toLocaleString()}`;
  }, []);

  const currentPriceRange = getCurrentPriceRange;

  // Calculate slider background
  const getSliderBackground = useCallback(() => {
    const percentage = ((filters.maxPrice - currentPriceRange.min) / (currentPriceRange.max - currentPriceRange.min)) * 100;
    return {
      background: `linear-gradient(to right, #3b82f6 0%, #3b82f6 ${percentage}%, #e5e7eb ${percentage}%, #e5e7eb 100%)`
    };
  }, [filters.maxPrice, currentPriceRange]);

  // Check if product is in wishlist
  const isInWishlist = useCallback((productId) => {
    const idToCheck = typeof productId === 'string' ? parseInt(productId) : productId;
    return wishlist.includes(idToCheck);
  }, [wishlist]);

  // Clear all filters
  const clearAllFilters = useCallback(() => {
    const range = filters.category ? priceRanges[filters.category] : priceRanges.default;
    setFilters({ 
      category: '', 
      brand: '', 
      search: '', 
      sort: 'name',
      maxPrice: range.max
    });
    setSearchParams({});
  }, [filters.category, priceRanges, setSearchParams]);

  if (loading) {
    return <LoadingState />;
  }

  return (
    <div className="container">
      {toast && (
        <ToastNotification 
          message={toast.message} 
          type={toast.type} 
          onClose={closeToast} 
        />
      )}
      
      <div className="page-header">
        <h1>Our Products</h1>
        <p>Discover our wide range of quality computers and accessories</p>
        
        {/* Affiliate Notice */}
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
        
        {/* Main Filters */}
        <div className="filters">
          <div className="filter-group">
            <select 
              value={filters.category}
              onChange={(e) => handleFilterChange('category', e.target.value)}
            >
              <option value="">All Categories</option>
              {categories.map(category => (
                <option key={category} value={category}>
                  {getCategoryDisplayName(category)}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <input
              type="text"
              placeholder="Search products..."
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
            />
          </div>

          <div className="filter-group">
            <select 
              value={filters.sort}
              onChange={(e) => handleFilterChange('sort', e.target.value)}
            >
              <option value="name">Sort by Name</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Brand Selection - Only show when category is selected */}
        {filters.category && (
          <div className="brand-filter-section">
            <h3>Brands</h3>
            <div className="brand-grid">
              <button
                className={`brand-chip ${!filters.brand ? 'active' : ''}`}
                onClick={() => handleFilterChange('brand', '')}
              >
                All Brands
              </button>
              {getAvailableBrands.map(brand => (
                <button
                  key={brand}
                  className={`brand-chip ${filters.brand === brand ? 'active' : ''}`}
                  onClick={() => handleFilterChange('brand', brand)}
                >
                  {brand}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Price Range Slider */}
        <div className="price-filter-section">
          <h3>Price Range - Up to {formatPrice(filters.maxPrice)}</h3>
          <div className="price-range-container">
            <div className="price-slider-wrapper">
              <input
                type="range"
                min={currentPriceRange.min}
                max={currentPriceRange.max}
                step={currentPriceRange.step}
                value={filters.maxPrice}
                onChange={(e) => handlePriceChange(e.target.value)}
                className="price-slider"
                style={getSliderBackground()}
              />
            </div>
            <div className="price-range-labels">
              <span>{formatPrice(currentPriceRange.min)}</span>
              <span className="current-price">{formatPrice(filters.maxPrice)}</span>
              <span>{formatPrice(currentPriceRange.max)}</span>
            </div>
            <div className="price-range-info">
              <p>Showing products up to <strong>{formatPrice(filters.maxPrice)}</strong></p>
              <small>Slide to adjust your budget</small>
            </div>
          </div>
        </div>
      </div>

      {/* Products Summary */}
      <div className="products-summary">
        <p>Showing <strong>{filteredProducts.length}</strong> of <strong>{products.length}</strong> products</p>
        <div className="active-filters">
          {filters.category && (
            <span className="active-filter">
              Category: <strong>{getCategoryDisplayName(filters.category)}</strong>
              <button onClick={() => handleFilterChange('category', '')}>×</button>
            </span>
          )}
          {filters.brand && (
            <span className="active-filter">
              Brand: <strong>{filters.brand}</strong>
              <button onClick={() => handleFilterChange('brand', '')}>×</button>
            </span>
          )}
          {filters.maxPrice < currentPriceRange.max && (
            <span className="active-filter">
              Max Price: <strong>{formatPrice(filters.maxPrice)}</strong>
              <button onClick={() => handlePriceChange(currentPriceRange.max)}>×</button>
            </span>
          )}
        </div>
        {(filters.category || filters.search || filters.brand || filters.maxPrice < currentPriceRange.max) && (
          <button 
            onClick={clearAllFilters}
            className="btn btn-small btn-secondary"
          >
            Clear All Filters
          </button>
        )}
      </div>

      <div className="products-grid">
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
            isInWishlist={isInWishlist(product.id)}
            wishlistLoading={wishlistLoading === product.id}
            user={user}
          />
        ))}
      </div>

      {filteredProducts.length === 0 && (
        <div className="empty-state">
          <h3>No Products Found</h3>
          <p>
            {filters.search 
              ? `No products found for "${filters.search}"`
              : filters.category
              ? `No products found in ${getCategoryDisplayName(filters.category)} category`
              : 'No products available at the moment.'
            }
            {filters.maxPrice < currentPriceRange.max && ` under ${formatPrice(filters.maxPrice)}`}
          </p>
          {(filters.category || filters.search || filters.brand || filters.maxPrice < currentPriceRange.max) && (
            <button 
              onClick={clearAllFilters}
              className="btn"
            >
              View All Products
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default Products;