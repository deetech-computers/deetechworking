import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../config/supabase';

// Toast Notification Component
const ToastNotification = ({ message, type = 'success', onClose }) => {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className={`toast-notification ${type}`}>
      <div className="toast-content">
        <span className="toast-message">{message}</span>
        <button onClick={onClose} className="toast-close" aria-label="Close notification">×</button>
      </div>
    </div>
  );
};

// Product Card Component
const ProductCard = React.memo(({ product, onAddToCart }) => {
  const [imageError, setImageError] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);

  const handleAddToCart = useCallback(() => onAddToCart(product), [onAddToCart, product]);

  const imageSrc = useMemo(() => {
    if (imageError) return '/api/placeholder/300/200';
    if (!product.image_url || product.image_url.includes('/api/placeholder')) return '/api/placeholder/300/200';
    if (product.image_url.includes('postimg.cc') || product.image_url.includes('i.postimg.cc')) {
      return `${product.image_url}?quality=80&format=webp`;
    }
    return product.image_url;
  }, [imageError, product.image_url]);

  return (
    <div className="product-card">
      <div className="product-image-container">
        {!imageLoaded && !imageError && <div className="image-placeholder"><div className="loading-shimmer"></div></div>}
        <img
          src={imageSrc}
          alt={product.name}
          className={`product-image ${imageLoaded ? 'loaded' : 'loading'}`}
          onError={() => setImageError(true)}
          onLoad={() => setImageLoaded(true)}
          loading="lazy"
          width="300"
          height="200"
          decoding="async"
        />
        {product.stock_quantity === 0 && (
          <div className="out-of-stock-overlay">
            <span className="out-of-stock-badge">Out of Stock</span>
          </div>
        )}
      </div>
      <div className="product-info">
        <h3 className="product-title">{product.name}</h3>
        <p className="product-specs">{product.short_description}</p>
        <p className="product-price">GH₵ {parseFloat(product.price || 0).toFixed(2)}</p>
        <div className="product-stock-status">
          {product.stock_quantity > 0
            ? <span className="in-stock">✅ In Stock ({product.stock_quantity})</span>
            : <span className="out-of-stock">❌ Out of Stock</span>
          }
        </div>
        <div className="product-actions">
          <button
            className={`btn btn-small ${product.stock_quantity === 0 ? 'btn-disabled' : ''}`}
            onClick={handleAddToCart}
            disabled={product.stock_quantity === 0}
            aria-label={`Add ${product.name} to cart`}
          >
            {product.stock_quantity === 0 ? 'Out of Stock' : 'Add to Cart'}
          </button>
          <Link
            to={`/product/${product.id}`}
            className="btn btn-small btn-secondary"
            aria-label={`View details for ${product.name}`}
          >
            View Details
          </Link>
        </div>
      </div>
    </div>
  );
}, (prevProps, nextProps) =>
  prevProps.product.id === nextProps.product.id &&
  prevProps.product.stock_quantity === nextProps.product.stock_quantity &&
  prevProps.product.image_url === nextProps.product.image_url &&
  prevProps.product.price === nextProps.product.price &&
  prevProps.onAddToCart === nextProps.onAddToCart
);

// Loading State
const LoadingState = () => (
  <div className="container">
    <div className="loading-state">
      <div className="loading-spinner"></div>
      <p>Loading amazing products...</p>
    </div>
  </div>
);

// Category Carousel
const CategoryCarousel = React.memo(({ onCategorySelect }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  const categories = useMemo(() => [
    { id: 'laptops', name: 'Laptops & Computers', icon: '💻', description: 'High-performance laptops and desktop computers', color: '#2563eb' },
    { id: 'phones', name: 'Phones & Tablets', icon: '📱', description: 'Smartphones, tablets and mobile devices', color: '#059669' },
    { id: 'monitors', name: 'Monitors & Displays', icon: '🖥️', description: 'Computer monitors and display solutions', color: '#7c3aed' },
    { id: 'accessories', name: 'Accessories', icon: '⌨️', description: 'Keyboards, mice, and computer accessories', color: '#ea580c' },
    { id: 'storage', name: 'Storage Devices', icon: '💾', description: 'Hard drives, SSDs, and storage solutions', color: '#dc2626' },
    { id: 'printers', name: 'Printers & Scanners', icon: '🖨️', description: 'Printing and scanning equipment', color: '#0891b2' }
  ], []);

  const getVisibleCategoriesCount = () => (typeof window === 'undefined' ? 4 : window.innerWidth < 768 ? 2 : 4);
  const [visibleCategories, setVisibleCategories] = useState(getVisibleCategoriesCount());
  const totalSlides = Math.ceil(categories.length / visibleCategories);

  useEffect(() => {
    const handleResize = () => setVisibleCategories(getVisibleCategoriesCount());
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const nextSlide = useCallback(() => {
    if (isAnimating) return;
    setIsAnimating(true);
    setCurrentIndex(prev => (prev + 1) % totalSlides);
    setTimeout(() => setIsAnimating(false), 500);
  }, [isAnimating, totalSlides]);

  const prevSlide = useCallback(() => {
    if (isAnimating) return;
    setIsAnimating(true);
    setCurrentIndex(prev => (prev - 1 + totalSlides) % totalSlides);
    setTimeout(() => setIsAnimating(false), 500);
  }, [isAnimating, totalSlides]);

  const goToSlide = useCallback((index) => {
    if (isAnimating) return;
    setIsAnimating(true);
    setCurrentIndex(index);
    setTimeout(() => setIsAnimating(false), 500);
  }, [isAnimating]);

  useEffect(() => {
    const interval = setInterval(nextSlide, 5000);
    return () => clearInterval(interval);
  }, [nextSlide]);

  const visibleItems = useMemo(() => {
    const start = currentIndex * visibleCategories;
    return categories.slice(start, start + visibleCategories);
  }, [currentIndex, categories, visibleCategories]);

  const filledItems = [...visibleItems];
  while (filledItems.length < visibleCategories) filledItems.push(null);

  return (
    <section className="category-carousel-section">
      <div className="container">
        <div className="section-header">
          <h2 className="section-title">Shop by Category</h2>
          <p>Browse our specialized product categories</p>
        </div>

        <div className="carousel-container">
          {totalSlides > 1 && (
            <>
              <button className="carousel-arrow carousel-arrow-prev" onClick={prevSlide} aria-label="Previous categories">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M15 18L9 12L15 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </button>
              <button className="carousel-arrow carousel-arrow-next" onClick={nextSlide} aria-label="Next categories">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M9 18L15 12L9 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </button>
            </>
          )}
        </div>

        <div className="carousel-track">
          <div className={`carousel-slide ${isAnimating ? 'animating' : ''}`}>
            {filledItems.map((category, idx) => category ? (
              <div key={category.id} className="category-card" onClick={() => onCategorySelect(category.id)} style={{ '--accent-color': category.color }}>
                <div className="category-card-header">
                  <div className="category-icon-wrapper"><span className="category-icon">{category.icon}</span></div>
                  <h3 className="category-name">{category.name}</h3>
                </div>
                <p className="category-description">{category.description}</p>
                <div className="category-cta">
                  <span className="browse-text">Browse Products</span>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="arrow-icon"><path d="M5 12H19M19 12L12 5M19 12L12 19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                </div>
              </div>
            ) : <div key={`empty-${idx}`} className="category-card empty-card" aria-hidden="true"></div>)}
          </div>
        </div>

        {totalSlides > 1 && (
          <div className="carousel-indicators">
            {Array.from({ length: totalSlides }).map((_, idx) => (
              <button key={idx} className={`indicator ${idx === currentIndex ? 'active' : ''}`} onClick={() => goToSlide(idx)} aria-label={`Go to slide ${idx + 1}`}/>
            ))}
          </div>
        )}
      </div>
    </section>
  );
});

// --- Products Carousel ---
const ProductsCarousel = React.memo(({ title, products, viewAllLink, onAddToCart }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  const getVisibleProductsCount = () => (typeof window === 'undefined' ? 3 : window.innerWidth < 768 ? 1 : 3);
  const [visibleProducts, setVisibleProducts] = useState(getVisibleProductsCount());
  const totalSlides = Math.ceil(products.length / visibleProducts);

  useEffect(() => {
    const handleResize = () => { setVisibleProducts(getVisibleProductsCount()); setCurrentIndex(0); };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const nextSlide = useCallback(() => { if (!isAnimating && products.length) { setIsAnimating(true); setCurrentIndex(prev => (prev + 1) % totalSlides); setTimeout(() => setIsAnimating(false), 500); } }, [isAnimating, totalSlides, products.length]);
  const prevSlide = useCallback(() => { if (!isAnimating && products.length) { setIsAnimating(true); setCurrentIndex(prev => (prev - 1 + totalSlides) % totalSlides); setTimeout(() => setIsAnimating(false), 500); } }, [isAnimating, totalSlides, products.length]);
  const goToSlide = useCallback((index) => { if (!isAnimating && products.length) { setIsAnimating(true); setCurrentIndex(index); setTimeout(() => setIsAnimating(false), 500); } }, [isAnimating, products.length]);

  useEffect(() => {
    if (!products.length) return;
    const interval = setInterval(nextSlide, 6000);
    return () => clearInterval(interval);
  }, [nextSlide, products.length]);

  const visibleItems = useMemo(() => {
    const startIndex = currentIndex * visibleProducts;
    const items = products.slice(startIndex, startIndex + visibleProducts);
    while (items.length < visibleProducts) items.push(null);
    return items;
  }, [currentIndex, products, visibleProducts]);

  if (!products.length) {
    return (
      <section className="products-carousel-section">
        <div className="container">
          <div className="section-header"><h2 className="section-title">{title}</h2><Link to={viewAllLink} className="view-all-link">View All →</Link></div>
          <div className="empty-section"><p>No {title.toLowerCase()} available at the moment.</p><Link to="/products" className="btn">Browse All Products</Link></div>
        </div>
      </section>
    );
  }

  return (
    <section className="products-carousel-section">
      <div className="container">
        <div className="section-header"><h2 className="section-title">{title}</h2><Link to={viewAllLink} className="view-all-link">View All →</Link></div>
        <div className="products-carousel-container">
          {totalSlides > 1 && (
            <>
              <button className="products-carousel-arrow products-carousel-arrow-prev" onClick={prevSlide} aria-label={`Previous ${title}`}>‹</button>
              <button className="products-carousel-arrow products-carousel-arrow-next" onClick={nextSlide} aria-label={`Next ${title}`}>›</button>
            </>
          )}
        </div>
        <div className="products-carousel-track">
          <div className={`products-carousel-slide ${isAnimating ? 'animating' : ''}`}>
            {visibleItems.map((product, i) =>
              product ? <ProductCard key={product.id} product={product} onAddToCart={onAddToCart} />
              : <div key={`empty-${i}`} className="product-card-empty" aria-hidden="true" />
            )}
          </div>
        </div>
        {totalSlides > 1 && (
          <div className="products-carousel-indicators">
            {Array.from({ length: totalSlides }).map((_, idx) => <button key={idx} className={`products-indicator ${idx === currentIndex ? 'active' : ''}`} onClick={() => goToSlide(idx)} aria-label={`Go to ${title} slide ${idx + 1}`} />)}
          </div>
        )}
      </div>
    </section>
  );
});

// --- Banner Components ---
const BannerNavigation = React.memo(({ banners, currentIndex, onNavigate }) => {
  if (banners.length <= 1) return null;
  return (
    <div className="banner-navigation">
      {banners.map((_, idx) => <button key={idx} className={`banner-dot ${idx === currentIndex ? 'active' : ''}`} onClick={() => onNavigate(idx)} aria-label={`Go to banner ${idx + 1}`} aria-current={idx === currentIndex ? 'true' : 'false'} />)}
    </div>
  );
});

const BannerArrows = React.memo(({ banners, currentIndex, onNavigate }) => {
  if (banners.length <= 1) return null;
  const prev = () => onNavigate(currentIndex === 0 ? banners.length - 1 : currentIndex - 1);
  const next = () => onNavigate(currentIndex === banners.length - 1 ? 0 : currentIndex + 1);
  return (
    <>
      <button className="banner-arrow banner-arrow-prev" onClick={prev} aria-label="Previous banner">‹</button>
      <button className="banner-arrow banner-arrow-next" onClick={next} aria-label="Next banner">›</button>
    </>
  );
});

// --- Home Page ---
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

  const showToast = useCallback((message, type = 'success') => { if (isMountedRef.current) setToast({ message, type }); }, []);
  const closeToast = useCallback(() => { if (isMountedRef.current) setToast(null); }, []);

  const startBannerRotation = useCallback(() => {
    if (bannerIntervalRef.current) clearInterval(bannerIntervalRef.current);
    if (banners.length > 1) bannerIntervalRef.current = setInterval(() => setCurrentBannerIndex(prev => prev >= banners.length - 1 ? 0 : prev + 1), 5000);
  }, [banners.length]);

  const stopBannerRotation = useCallback(() => { if (bannerIntervalRef.current) { clearInterval(bannerIntervalRef.current); bannerIntervalRef.current = null; } }, []);
  const handleBannerNavigation = useCallback((index) => { setCurrentBannerIndex(index); startBannerRotation(); }, [startBannerRotation]);

  const handleCategorySelect = useCallback((categoryId) => { window.location.href = `/products?category=${categoryId}`; }, []);

  const preloadBannerImages = useCallback((banners) => {
    if (!banners || banners.length <= 1) return;
    banners.slice(0, 3).forEach(b => { if (b.displayImage) { const link = document.createElement('link'); link.rel = 'preload'; link.as = 'image'; link.href = b.displayImage; document.head.appendChild(link); new Image().src = b.displayImage; } });
  }, []);

  const loadHomepageData = useCallback(async () => {
    if (dataLoadedRef.current) return;
    try {
      setLoading(true);
      dataLoadedRef.current = true;

      const { data: bannersData, error: bannersError } = await supabase.from('banners').select('*').order('created_at', { ascending: false });
      if (bannersError) { console.error('Banners error:', bannersError); showToast('Failed to load banners', 'error'); setBanners([]); }
      else {
        const processedBanners = (bannersData || []).map(b => { const images = b.images || (b.image_url ? [b.image_url] : []); return { ...b, images, displayImage: images[0] || b.image_url || '' }; }).filter(b => b.images.length > 0);
        setBanners(processedBanners);
        preloadBannerImages(processedBanners);
      }

      const [featuredResult, bestSellingResult, popularResult] = await Promise.allSettled([
        supabase.from('products').select('*').eq('featured', true).limit(8),
        supabase.from('products').select('*').order('sales_count', { ascending: false }).limit(8),
        supabase.from('products').select('*').order('view_count', { ascending: false }).limit(8)
      ]);

      const featuredData = featuredResult.status === 'fulfilled' ? (featuredResult.value.data || []) : [];
      const bestSellingData = bestSellingResult.status === 'fulfilled' ? (bestSellingResult.value.data || []) : [];
      const popularData = popularResult.status === 'fulfilled' ? (popularResult.value.data || []) : [];

      setFeaturedProducts(featuredData.map(p => ({ ...p, stock_quantity: p.stock_quantity || 0 })));
      setBestSelling(bestSellingData.map(p => ({ ...p, stock_quantity: p.stock_quantity || 0 })));
      setPopular(popularData.map(p => ({ ...p, stock_quantity: p.stock_quantity || 0 })));

      [featuredResult, bestSellingResult, popularResult].forEach((r, i) => { if (r.status === 'rejected') console.error(`Error loading products section ${i}:`, r.reason); });
    } catch (error) {
      console.error('Error loading homepage data:', error);
      showToast('Failed to load some content. Please refresh the page.', 'error');
    } finally { if (isMountedRef.current) setLoading(false); }
  }, [showToast, preloadBannerImages]);

  const addToCart = useCallback((product) => {
    if (product.stock_quantity === 0) { showToast('❌ This product is out of stock', 'error'); return; }
    try {
      const cart = JSON.parse(localStorage.getItem('deetech-cart')) || [];
      const idx = cart.findIndex(item => item.id === product.id);
      if (idx > -1) {
        const newQty = cart[idx].quantity + 1;
        if (newQty > product.stock_quantity) { showToast(`Only ${product.stock_quantity} items available in stock`, 'error'); return; }
        cart[idx].quantity = newQty;
      } else cart.push({ id: product.id, name: product.name, price: parseFloat(product.price), image_url: product.image_url, quantity: 1, stock_quantity: product.stock_quantity });
      localStorage.setItem('deetech-cart', JSON.stringify(cart));
      showToast(`🎉 ${product.name} added to cart!`, 'success');
      requestAnimationFrame(() => { window.dispatchEvent(new CustomEvent('cartUpdated')); window.dispatchEvent(new Event('storage')); });
    } catch (error) { console.error('Error adding to cart:', error); showToast('Error adding product to cart', 'error'); }
  }, [showToast]);

  useEffect(() => {
    isMountedRef.current = true;
    const loadTimer = setTimeout(loadHomepageData, 100);
    return () => { isMountedRef.current = false; clearTimeout(loadTimer); stopBannerRotation(); };
  }, [loadHomepageData, stopBannerRotation]);

  useEffect(() => { startBannerRotation(); return () => stopBannerRotation(); }, [startBannerRotation, stopBannerRotation]);

  const handleBannerMouseEnter = useCallback(() => stopBannerRotation(), [stopBannerRotation]);
  const handleBannerMouseLeave = useCallback(() => startBannerRotation(), [startBannerRotation]);

  const currentBanner = banners[currentBannerIndex] || banners[0] || {};

  if (loading) return <LoadingState />;

  return (
    <div className="home-page">
      {toast && <ToastNotification message={toast.message} type={toast.type} onClose={closeToast} />}
      <section
        className="banner"
        style={{ backgroundImage: currentBanner.displayImage ? `url(${currentBanner.displayImage})` : 'linear-gradient(135deg, var(--primary-color), var(--primary-dark))' }}
        onMouseEnter={handleBannerMouseEnter}
        onMouseLeave={handleBannerMouseLeave}
        aria-live="polite"
        aria-atomic="true"
        aria-label="Promotional banner"
      >
        <div className="banner-content">
          <h1>{currentBanner.title || 'Quality Computers & Accessories'}</h1>
          <p>{currentBanner.description || 'Get the latest technology at affordable prices'}</p>
          <Link to="/products" className="btn btn-large">Shop Now</Link>
        </div>
        <BannerArrows banners={banners} currentIndex={currentBannerIndex} onNavigate={handleBannerNavigation} />
        <BannerNavigation banners={banners} currentIndex={currentBannerIndex} onNavigate={handleBannerNavigation} />
      </section>

      <CategoryCarousel onCategorySelect={handleCategorySelect} />

      <div className="container">
        <ProductsCarousel title="Featured Products" products={featuredProducts} viewAllLink="/products?sort=featured" onAddToCart={addToCart} />
        <ProductsCarousel title="Best Selling" products={bestSelling} viewAllLink="/products?sort=best-selling" onAddToCart={addToCart} />
        <ProductsCarousel title="Most Popular" products={popular} viewAllLink="/products?sort=popular" onAddToCart={addToCart} />
      </div>
    </div>
  );
};

export default React.memo(Home);
