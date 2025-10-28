import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../config/supabase';
import { 
  Laptop, 
  Smartphone, 
  Monitor, 
  Headphones, 
  HardDrive, 
  Printer,
  ArrowRight,
  Check,
  X,
  ShoppingCart,
  Eye,
  TrendingUp,
  Users,
  DollarSign,
  Star,
  Award,
  ThumbsUp
} from 'lucide-react';
import '../styles/products.css'; // Add this line
import '../App.css';
import '../styles/Home.css';

// Toast Notification Component
const ToastNotification = ({ message, type = 'success', onClose }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 4000);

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

// Optimized Product Card Component - Premium Design
const ProductCard = React.memo(({ product, onAddToCart }) => {
  const [imageError, setImageError] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const handleAddToCart = useCallback(() => {
    onAddToCart(product);
  }, [onAddToCart, product]);

  const imageSrc = useMemo(() => {
    const getOptimizedImageUrl = (url) => {
      if (!url || url.includes('/api/placeholder')) return '/api/placeholder/300/300';
      
      if (url.includes('postimg.cc') || url.includes('i.postimg.cc')) {
        return `${url}?quality=80&format=webp`;
      }
      
      return url;
    };

    return getOptimizedImageUrl(imageError ? '/api/placeholder/300/300' : product.image_url);
  }, [imageError, product.image_url]);

  const handleImageError = useCallback(() => {
    setImageError(true);
  }, []);

  const handleImageLoad = useCallback(() => {
    setImageLoaded(true);
  }, []);

  const formatPrice = useCallback((price) => {
    return new Intl.NumberFormat('en-GH', {
      style: 'currency',
      currency: 'GHS'
    }).format(price);
  }, []);

  return (
    <div 
      className={`home-product-card ${isHovered ? 'home-product-card-hover' : ''}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="home-product-image-container">
        {!imageLoaded && !imageError && (
          <div className="home-image-placeholder">
            <div className="home-loading-shimmer"></div>
          </div>
        )}
        <img 
          src={imageSrc}
          alt={product.name}
          className={`home-product-image ${imageLoaded ? 'home-loaded' : 'home-loading'}`}
          onError={handleImageError}
          onLoad={handleImageLoad}
          loading="lazy"
          width="300"
          height="300"
          decoding="async"
        />
        
        {product.featured && (
          <div className="home-featured-badge">
            <Award size={12} />
            <span>Featured</span>
          </div>
        )}
        
        {product.stock_quantity === 0 && (
          <div className="home-out-of-stock-overlay">
            <span className="home-out-of-stock-badge">Out of Stock</span>
          </div>
        )}
      </div>

    <div className="home-product-info">
  <div className="home-product-category">
    {product.category || 'Electronics'}
  </div>
  
  <h3 className="home-product-title">{product.name}</h3>
  
  <p className="home-product-specs">
    {product.short_description || 'High-quality tech product'}
  </p>
  
  <div className="home-product-price-section">
    <p className="home-product-price">{formatPrice(product.price || 0)}</p>
    
    <div className="home-product-stock">
      {product.stock_quantity > 0 ? (
        <span className="home-product-stock-in">
          <Check size={14} />
          In Stock ({product.stock_quantity})
        </span>
      ) : (
        <span className="home-product-stock-out">
          <X size={14} />
          Out of Stock
        </span>
      )}
    </div>
        </div>
        
        <div className="home-product-actions">
          <button 
            className={`home-product-btn home-product-btn-primary ${product.stock_quantity === 0 ? 'home-btn-disabled' : ''}`}
            onClick={handleAddToCart}
            disabled={product.stock_quantity === 0}
            aria-label={`Add ${product.name} to cart`}
          >
            <ShoppingCart size={16} />
            {product.stock_quantity === 0 ? 'Out of Stock' : 'Add to Cart'}
          </button>
          
          <Link 
            to={`/product/${product.id}`}
            className="home-product-btn home-product-btn-secondary"
            aria-label={`View details for ${product.name}`}
          >
            <Eye size={16} />
            Details
          </Link>
        </div>
      </div>
    </div>
  );
});

// Loading Component
const LoadingState = () => (
  <div className="home-container">
    <div className="home-loading-state">
      <div className="home-loading-spinner"></div>
      <p>Loading premium products...</p>
    </div>
  </div>
);

// Premium Category Grid Component
const CategoryGrid = React.memo(({ onCategorySelect }) => {
  const categories = useMemo(() => [
    {
      id: 'laptops',
      name: 'Laptops & Computers',
      icon: Laptop,
      description: 'High-performance laptops and desktop computers',
      color: '#2563eb'
    },
    {
      id: 'phones',
      name: 'Phones & Tablets',
      icon: Smartphone,
      description: 'Smartphones, tablets and mobile devices',
      color: '#059669'
    },
    {
      id: 'monitors',
      name: 'Monitors & Displays',
      icon: Monitor,
      description: 'Computer monitors and display solutions',
      color: '#7c3aed'
    },
    {
      id: 'accessories',
      name: 'Accessories',
      icon: Headphones,
      description: 'Keyboards, mice, and computer accessories',
      color: '#ea580c'
    },
    {
      id: 'storage',
      name: 'Storage Devices',
      icon: HardDrive,
      description: 'Hard drives, SSDs, and storage solutions',
      color: '#dc2626'
    },
    {
      id: 'printers',
      name: 'Printers & Scanners',
      icon: Printer,
      description: 'Printing and scanning equipment',
      color: '#0891b2'
    }
  ], []);

  return (
    <section className="home-category-section">
      <div className="home-container">
        <div className="home-section-header">
          <h2 className="home-section-title">Shop by Category</h2>
          <p className="home-section-subtitle">Discover our specialized product categories</p>
        </div>
        
        <div className="home-category-grid">
          {categories.map((category) => {
            const IconComponent = category.icon;
            return (
              <div
                key={category.id}
                className="home-category-card"
                onClick={() => onCategorySelect(category.id)}
              >
                <div className="home-category-icon" style={{ backgroundColor: `${category.color}15` }}>
                  <IconComponent size={32} color={category.color} />
                </div>
                <div className="home-category-content">
                  <h3 className="home-category-name">{category.name}</h3>
                  <p className="home-category-description">{category.description}</p>
                </div>
                <div className="home-category-arrow">
                  <ArrowRight size={16} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
});

// Premium Products Grid Section
const ProductsGridSection = React.memo(({ title, subtitle, products, viewAllLink, onAddToCart }) => {
  if (products.length === 0) {
    return null; // Don't show empty sections
  }

  return (
    <section className="home-products-section">
      <div className="home-container">
        <div className="home-section-header">
          <div className="home-section-title-group">
            <h2 className="home-section-title">{title}</h2>
            {subtitle && <p className="home-section-subtitle">{subtitle}</p>}
          </div>
          <Link to={viewAllLink} className="home-view-all-link">
            View All <ArrowRight size={16} />
          </Link>
        </div>
        
        <div className="home-products-grid">
          {products.map((product) => (
            <ProductCard 
              key={product.id} 
              product={product} 
              onAddToCart={onAddToCart}
            />
          ))}
        </div>
      </div>
    </section>
  );
});

// Optimized Hero Banner Component with LCP improvements
const HeroBanner = React.memo(({ banners, currentIndex, onNavigate }) => {
  const currentBanner = banners[currentIndex] || banners[0] || {};
  const bannerRef = useRef(null);

  // Preload the first banner image for LCP optimization
  useEffect(() => {
    if (currentBanner.displayImage) {
      const link = document.createElement('link');
      link.rel = 'preload';
      link.as = 'image';
      link.href = currentBanner.displayImage;
      link.fetchPriority = 'high';
      document.head.appendChild(link);
    }
  }, [currentBanner.displayImage]);

  if (banners.length === 0) {
    return (
      <section className="home-hero">
        <div className="home-container">
          <div className="home-hero-content">
            <h1 className="home-hero-title">
              Premium Technology Solutions
            </h1>
            <p className="home-hero-subtitle">
              Discover our curated collection of high-performance computers and accessories
            </p>
            <Link to="/products" className="home-hero-cta">
              Shop All Products <ArrowRight size={20} />
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="home-hero" ref={bannerRef}>
      {/* Critical LCP Image - Optimized for performance */}
      <img
        src={currentBanner.displayImage}
        alt={currentBanner.title || 'Premium Technology Solutions'}
        className="home-hero-bg-image"
        fetchPriority="high"
        loading="eager"
        width="1920"
        height="600"
        decoding="sync"
      />
      <div className="home-hero-overlay"></div>
      <div className="home-container">
        <div className="home-hero-content">
          <h1 className="home-hero-title">
            {currentBanner.title || 'Premium Technology Solutions'}
          </h1>
          <p className="home-hero-subtitle">
            {currentBanner.description || 'Discover our curated collection of high-performance computers and accessories'}
          </p>
          <Link to="/products" className="home-hero-cta">
            Shop Now <ArrowRight size={20} />
          </Link>
        </div>
      </div>

      {banners.length > 1 && (
        <div className="home-hero-navigation">
          {banners.map((_, index) => (
            <button
              key={index}
              className={`home-hero-dot ${index === currentIndex ? 'home-hero-dot-active' : ''}`}
              onClick={() => onNavigate(index)}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>
      )}
    </section>
  );
});

// Trust Indicators Section
const TrustIndicators = React.memo(() => {
  const indicators = useMemo(() => [
    {
      icon: Award,
      title: 'Premium Quality',
      description: 'Curated selection of high-performance devices'
    },
    {
      icon: ThumbsUp,
      title: 'Trusted Brands',
      description: 'Leading technology manufacturers'
    },
    {
      icon: Star,
      title: 'Expert Support',
      description: 'Professional technical assistance'
    },
    {
      icon: TrendingUp,
      title: 'Best Value',
      description: 'Competitive pricing with quality guarantee'
    }
  ], []);

  return (
    <section className="home-trust-section">
      <div className="home-container">
        <div className="home-trust-grid">
          {indicators.map((indicator, index) => {
            const IconComponent = indicator.icon;
            return (
              <div key={index} className="home-trust-item">
                <div className="home-trust-icon">
                  <IconComponent size={24} />
                </div>
                <div className="home-trust-content">
                  <h3 className="home-trust-title">{indicator.title}</h3>
                  <p className="home-trust-description">{indicator.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
});

// Affiliate Announcement Component
const AffiliateAnnouncement = React.memo(() => {
  return (
    <section className="home-affiliate-section">
      <div className="home-container">
        <div className="home-affiliate-card">
          <div className="home-affiliate-content">
            <div className="home-affiliate-header">
              <div className="home-affiliate-badge">
                <TrendingUp size={16} />
                <span>Earn With Us</span>
              </div>
              <h3 className="home-affiliate-title">Join Our Affiliate Program</h3>
            </div>
            
            <p className="home-affiliate-description">
              Earn competitive commissions by referring customers to our premium tech products. 
              Join thousands of successful affiliates today.
            </p>
            
            <div className="home-affiliate-features">
              <div className="home-affiliate-feature">
                <DollarSign size={18} />
                <span>5% Commission Rate</span>
              </div>
              <div className="home-affiliate-feature">
                <Users size={18} />
                <span>Large Product Catalog</span>
              </div>
              <div className="home-affiliate-feature">
                <Award size={18} />
                <span>Premium Support</span>
              </div>
            </div>
            
            <div className="home-affiliate-actions">
              <Link to="/affiliates" className="home-affiliate-cta">
                Start Earning Today <ArrowRight size={16} />
              </Link>
              <Link to="/affiliates" className="home-affiliate-link">
                Learn More
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
});


const Home = () => {
  const [banners, setBanners] = useState([]);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [bestSelling, setBestSelling] = useState([]);
  const [popular, setPopular] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [currentBannerIndex, setCurrentBannerIndex] = useState(0);
  
  const bannerIntervalRef = useRef(null);
  const isMountedRef = useRef(true);
  const dataLoadedRef = useRef(false);

  const showToast = useCallback((message, type = 'success') => {
    if (isMountedRef.current) {
      setToast({ message, type });
    }
  }, []);

  const closeToast = useCallback(() => {
    if (isMountedRef.current) {
      setToast(null);
    }
  }, []);

  const startBannerRotation = useCallback(() => {
    if (bannerIntervalRef.current) {
      clearInterval(bannerIntervalRef.current);
    }

    if (banners.length > 1) {
      bannerIntervalRef.current = setInterval(() => {
        setCurrentBannerIndex(prevIndex => 
          prevIndex >= banners.length - 1 ? 0 : prevIndex + 1
        );
      }, 5000);
    }
  }, [banners.length]);

  const stopBannerRotation = useCallback(() => {
    if (bannerIntervalRef.current) {
      clearInterval(bannerIntervalRef.current);
      bannerIntervalRef.current = null;
    }
  }, []);

  const handleBannerNavigation = useCallback((index) => {
    setCurrentBannerIndex(index);
    startBannerRotation();
  }, [startBannerRotation]);

  const handleCategorySelect = useCallback((categoryId) => {
    window.location.href = `/products?category=${categoryId}`;
  }, []);

  // Optimized data loading with priority for LCP
  const loadHomepageData = useCallback(async () => {
    if (dataLoadedRef.current) return;
    
    try {
      setLoading(true);
      dataLoadedRef.current = true;
      
      // Load critical data first (banners for LCP)
      const bannersPromise = supabase
        .from('banners')
        .select('*')
        .order('created_at', { ascending: false });

      // Load featured products (secondary priority)
      const featuredPromise = supabase.from('products').select('*').eq('featured', true).limit(8);

      // Execute critical requests first
      const [bannersResult, featuredResult] = await Promise.allSettled([
        bannersPromise,
        featuredPromise
      ]);

      // Process banners immediately (LCP critical)
      if (bannersResult.status === 'fulfilled') {
        const bannersData = bannersResult.value.data || [];
        const processedBanners = bannersData.map(banner => {
          const images = banner.images || (banner.image_url ? [banner.image_url] : []);
          return {
            ...banner,
            images: images,
            displayImage: images[0] || banner.image_url || ''
          };
        }).filter(banner => banner.images.length > 0);
        setBanners(processedBanners);
      } else {
        console.error('Banners error:', bannersResult.reason);
        setBanners([]);
      }

      // Process featured products
      if (featuredResult.status === 'fulfilled') {
        const featuredData = featuredResult.value.data || [];
        setFeaturedProducts(featuredData.map(product => ({
          ...product,
          stock_quantity: product.stock_quantity || 0
        })));
      }

      // Load non-critical data after critical content is rendered
      setTimeout(async () => {
        const [bestSellingResult, popularResult] = await Promise.allSettled([
          supabase.from('products').select('*').order('sales_count', { ascending: false }).limit(8),
          supabase.from('products').select('*').order('view_count', { ascending: false }).limit(8)
        ]);

        if (bestSellingResult.status === 'fulfilled') {
          const bestSellingData = bestSellingResult.value.data || [];
          setBestSelling(bestSellingData.map(product => ({
            ...product,
            stock_quantity: product.stock_quantity || 0
          })));
        }

        if (popularResult.status === 'fulfilled') {
          const popularData = popularResult.value.data || [];
          setPopular(popularData.map(product => ({
            ...product,
            stock_quantity: product.stock_quantity || 0
          })));
        }
      }, 100); // Small delay to prioritize critical rendering

    } catch (error) {
      console.error('Error loading homepage data:', error);
      showToast('Failed to load some content. Please refresh the page.', 'error');
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  }, [showToast]);

  const addToCart = useCallback((product) => {
    if (product.stock_quantity === 0) {
      showToast('This product is currently out of stock', 'error');
      return;
    }

    try {
      const cart = JSON.parse(localStorage.getItem('deetech-cart')) || [];
      const existingItemIndex = cart.findIndex(item => item.id === product.id);
      
      if (existingItemIndex > -1) {
        const newQuantity = cart[existingItemIndex].quantity + 1;
        if (newQuantity > product.stock_quantity) {
          showToast(`Only ${product.stock_quantity} items available in stock`, 'error');
          return;
        }
        cart[existingItemIndex].quantity = newQuantity;
      } else {
        cart.push({
          id: product.id,
          name: product.name,
          price: parseFloat(product.price),
          image_url: product.image_url,
          quantity: 1,
          stock_quantity: product.stock_quantity
        });
      }
      
      localStorage.setItem('deetech-cart', JSON.stringify(cart));
      showToast(`${product.name} added to cart successfully`, 'success');
      
      requestAnimationFrame(() => {
        window.dispatchEvent(new CustomEvent('cartUpdated'));
        window.dispatchEvent(new Event('storage'));
      });
    } catch (error) {
      console.error('Error adding to cart:', error);
      showToast('Error adding product to cart', 'error');
    }
  }, [showToast]);

  useEffect(() => {
    isMountedRef.current = true;
    
    // Start loading immediately without artificial delays
    loadHomepageData();

    return () => {
      isMountedRef.current = false;
      stopBannerRotation();
    };
  }, [loadHomepageData, stopBannerRotation]);

  useEffect(() => {
    startBannerRotation();
    
    return () => {
      stopBannerRotation();
    };
  }, [startBannerRotation, stopBannerRotation]);

  if (loading) {
    return <LoadingState />;
  }

  return (
    <div className="home-page">
      {toast && (
        <ToastNotification 
          message={toast.message} 
          type={toast.type} 
          onClose={closeToast} 
        />
      )}
      
      {/* Premium Hero Banner - LCP Critical */}
      <HeroBanner 
        banners={banners}
        currentIndex={currentBannerIndex}
        onNavigate={handleBannerNavigation}
      />

      {/* Trust Indicators */}
      <TrustIndicators />

      {/* Category Grid */}
      <CategoryGrid onCategorySelect={handleCategorySelect} />

      {/* Product Sections - Only show if products exist */}
      {featuredProducts.length > 0 && (
        <ProductsGridSection 
          title="Featured Products"
          subtitle="Curated selection of premium devices"
          products={featuredProducts}
          viewAllLink="/products?sort=featured"
          onAddToCart={addToCart}
        />
      )}

      {bestSelling.length > 0 && (
        <ProductsGridSection 
          title="Best Sellers"
          subtitle="Most popular among our customers"
          products={bestSelling}
          viewAllLink="/products?sort=best-selling"
          onAddToCart={addToCart}
        />
      )}

      {popular.length > 0 && (
        <ProductsGridSection 
          title="Trending Now"
          subtitle="Currently trending products"
          products={popular}
          viewAllLink="/products?sort=popular"
          onAddToCart={addToCart}
        />
      )}

      {/* Affiliate Announcement */}
      <AffiliateAnnouncement />
    </div>
  );
};

export default React.memo(Home);