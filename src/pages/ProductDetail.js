import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { supabase } from '../config/supabase';
import { ArrowLeft, ShoppingCart, ChevronLeft, ChevronRight, ZoomIn, Copy, Check, Share2, Heart } from 'lucide-react';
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

// Image Gallery Component (unchanged)
const ImageGallery = ({ images }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);

  const nextImage = () => {
    setCurrentIndex((prevIndex) => 
      prevIndex === images.length - 1 ? 0 : prevIndex + 1
    );
  };

  const prevImage = () => {
    setCurrentIndex((prevIndex) => 
      prevIndex === 0 ? images.length - 1 : prevIndex - 1
    );
  };

  const goToImage = (index) => {
    setCurrentIndex(index);
  };

  if (!images || images.length === 0) {
    return (
      <div className="image-gallery">
        <div className="main-image-container">
          <img 
            src="/api/placeholder/500/400" 
            alt="No image available"
            className="main-product-image"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="image-gallery">
      {/* Main Image */}
      <div className="main-image-container">
        <div className="image-nav-buttons">
          {images.length > 1 && (
            <>
              <button onClick={prevImage} className="nav-btn prev-btn">
                <ChevronLeft size={24} />
              </button>
              <button onClick={nextImage} className="nav-btn next-btn">
                <ChevronRight size={24} />
              </button>
            </>
          )}
          <button 
            onClick={() => setIsZoomed(!isZoomed)}
            className="zoom-btn"
          >
            <ZoomIn size={20} />
          </button>
        </div>
        
        <img 
          src={images[currentIndex]} 
          alt={`Product view ${currentIndex + 1}`}
          className={`main-product-image ${isZoomed ? 'zoomed' : ''}`}
          onClick={() => setIsZoomed(!isZoomed)}
        />
        
        {images.length > 1 && (
          <div className="image-counter">
            {currentIndex + 1} / {images.length}
          </div>
        )}
      </div>

      {/* Thumbnail Strip */}
      {images.length > 1 && (
        <div className="thumbnail-strip">
          {images.map((image, index) => (
            <div 
              key={index}
              className={`thumbnail-container ${index === currentIndex ? 'active' : ''}`}
              onClick={() => goToImage(index)}
            >
              <img 
                src={image} 
                alt={`Thumbnail ${index + 1}`}
                className="thumbnail-image"
              />
            </div>
          ))}
        </div>
      )}

      {/* Zoom Modal */}
      {isZoomed && (
        <div className="zoom-modal" onClick={() => setIsZoomed(false)}>
          <div className="zoom-content">
            <img 
              src={images[currentIndex]} 
              alt={`Zoomed product view ${currentIndex + 1}`}
              className="zoomed-image"
            />
            <div className="zoom-controls">
              {images.length > 1 && (
                <>
                  <button onClick={prevImage} className="zoom-nav-btn">
                    <ChevronLeft size={32} />
                  </button>
                  <button onClick={nextImage} className="zoom-nav-btn">
                    <ChevronRight size={32} />
                  </button>
                </>
              )}
              <div className="zoom-counter">
                {currentIndex + 1} / {images.length}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Safe clipboard utility with fallbacks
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

const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [productImages, setProductImages] = useState([]);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [copiedProductId, setCopiedProductId] = useState(null);
  const [affiliateCode, setAffiliateCode] = useState('');
  const [isSharing, setIsSharing] = useState(false);
  const [wishlist, setWishlist] = useState([]);
  const [wishlistLoading, setWishlistLoading] = useState(false);

  // Get user from auth context
  const { user } = useAuth();

  useEffect(() => {
    if (id) {
      loadProduct();
      loadAffiliateCode();
      // Only load wishlist if user is logged in
      if (user) {
        loadWishlist();
      }
    }
  }, [id, user]);

  const loadProduct = async () => {
    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('id', id)
        .single();

      if (error) throw error;
      setProduct(data);

      // Process images - support both single image_url and multiple images array
      const images = [];
      if (data.image_url) {
        images.push(data.image_url);
      }
      if (data.images && Array.isArray(data.images)) {
        images.push(...data.images);
      }
      setProductImages(images);

      // Load related products
      if (data?.category) {
        const { data: related } = await supabase
          .from('products')
          .select('*')
          .eq('category', data.category)
          .neq('id', id)
          .limit(4);

        setRelatedProducts(related || []);
      }

      // Increment view count
      await supabase
        .from('products')
        .update({ view_count: (data.view_count || 0) + 1 })
        .eq('id', id);

    } catch (error) {
      console.error('Error loading product:', error);
      setToast({
        message: 'Failed to load product details',
        type: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const loadAffiliateCode = async () => {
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
  };

  const loadWishlist = async () => {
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
        
        if (error.status === 406) {
          console.log('406 error detected, trying alternative approach...');
          await tryAlternativeWishlistLoad(user.id);
          return;
        }
        
        setWishlist([]);
        return;
      }
      
      const wishlistIds = data?.map(item => 
        typeof item.product_id === 'string' ? parseInt(item.product_id) : item.product_id
      ) || [];
      
      console.log('Successfully loaded wishlist items:', wishlistIds.length);
      setWishlist(wishlistIds);
    } catch (error) {
      console.error('Unexpected error in loadWishlist:', error);
      setWishlist([]);
    }
  };

  const tryAlternativeWishlistLoad = async (userId) => {
    try {
      console.log('Trying alternative wishlist load method...');
      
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
  };

  const toggleWishlist = async () => {
    if (!product || wishlistLoading) return;
    
    setWishlistLoading(true);
    try {
      if (!user) {
        showToast('Please log in to manage your wishlist', 'error');
        navigate('/auth');
        return;
      }

      const productId = typeof product.id === 'string' ? parseInt(product.id) : product.id;
      const isCurrentlyInWishlist = isInWishlist();

      console.log(`Toggling wishlist: product ${productId}, currently in wishlist: ${isCurrentlyInWishlist}`);

      if (isCurrentlyInWishlist) {
        const { error } = await supabase
          .from('wishlist')
          .delete()
          .eq('user_id', user.id)
          .eq('product_id', productId);

        if (error) {
          console.error('Delete error:', error);
          if (error.code === 'PGRST116') {
            console.log('Item not found in wishlist during delete, updating local state only');
          } else {
            throw error;
          }
        }
        
        setWishlist(prev => prev.filter(id => id !== productId));
        showToast('Removed from wishlist', 'success');
      } else {
        const { error } = await supabase
          .from('wishlist')
          .insert({
            user_id: user.id,
            product_id: productId
          })
          .select();

        if (error) {
          if (error.code === '23505') {
            console.log('Item already in wishlist, updating local state');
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
      setWishlistLoading(false);
    }
  };

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
  };

  const closeToast = () => {
    setToast(null);
  };

  const addToCart = () => {
    if (!product) return;

    const cart = JSON.parse(localStorage.getItem('deetech-cart')) || [];
    const existingItem = cart.find(item => item.id === product.id);
    
    if (existingItem) {
      existingItem.quantity += quantity;
    } else {
      cart.push({
        id: product.id,
        name: product.name,
        price: parseFloat(product.price),
        image_url: productImages[0] || product.image_url,
        quantity: quantity
      });
    }
    
    localStorage.setItem('deetech-cart', JSON.stringify(cart));
    
    showToast(`🎉 ${quantity} ${product.name} added to cart!`, 'success');
    
    window.dispatchEvent(new CustomEvent('cartUpdated'));
    window.dispatchEvent(new Event('storage'));
  };

  const addRelatedToCart = (relatedProduct) => {
    const cart = JSON.parse(localStorage.getItem('deetech-cart')) || [];
    const existingItem = cart.find(item => item.id === relatedProduct.id);
    
    if (existingItem) {
      existingItem.quantity += 1;
    } else {
      cart.push({
        id: relatedProduct.id,
        name: relatedProduct.name,
        price: parseFloat(relatedProduct.price),
        image_url: relatedProduct.image_url,
        quantity: 1
      });
    }
    
    localStorage.setItem('deetech-cart', JSON.stringify(cart));
    
    showToast(`🎉 ${relatedProduct.name} added to cart!`, 'success');
    
    window.dispatchEvent(new CustomEvent('cartUpdated'));
    window.dispatchEvent(new Event('storage'));
  };

  // FIXED: Copy product link with safe clipboard
  const copyProductLink = async () => {
    if (!product) return;
    
    setIsSharing(true);
    const productUrl = `${window.location.origin}/product/${product.id}`;
    
    let shareText = `🏆 ${product.name}\n💵 GH₵ ${parseFloat(product.price).toLocaleString()}\n🔗 ${productUrl}`;
    
    if (affiliateCode) {
      shareText += `\n\n🎯 Use code "${affiliateCode}" for exclusive deals!`;
    }
    
    try {
      const success = await safeCopyToClipboard(shareText);
      
      if (success) {
        setCopiedProductId(product.id);
        showToast(
          affiliateCode 
            ? '✅ Link copied with your affiliate code!' 
            : '✅ Product link copied!', 
          'success'
        );
      } else {
        showToast('📋 Please copy the link manually from the prompt', 'info');
      }
      
      setTimeout(() => {
        setCopiedProductId(null);
        setIsSharing(false);
      }, 2000);
    } catch (error) {
      console.error('Failed to copy:', error);
      showToast('❌ Failed to copy link', 'error');
      setIsSharing(false);
    }
  };

  // FIXED: Share product with safe clipboard
  const shareProduct = async () => {
    if (!product) return;
    
    setIsSharing(true);
    const productUrl = `${window.location.origin}/product/${product.id}`;
    
    let shareText = `Check out this amazing product from DEETECH COMPUTERS!\n\n` +
                   `📦 ${product.name}\n` +
                   `💰 GH₵ ${parseFloat(product.price).toLocaleString()}\n` +
                   `📝 ${product.short_description || product.description?.substring(0, 120)}...\n\n` +
                   `${productUrl}`;
    
    if (affiliateCode) {
      shareText += `\n\nUse my code "${affiliateCode}" at checkout for great deals! 🚀`;
    }

    // Check if Web Share API is available
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${product.name} - DEETECH COMPUTERS`,
          text: shareText,
          url: productUrl,
        });
        showToast('✅ Product shared successfully!', 'success');
        setIsSharing(false);
      } catch (error) {
        if (error.name !== 'AbortError') {
          // Fallback to clipboard
          const success = await safeCopyToClipboard(shareText);
          if (success) {
            showToast(
              affiliateCode 
                ? '✅ Link copied with your affiliate code!' 
                : '✅ Product link copied!', 
              'success'
            );
          } else {
            showToast('📋 Please copy the link manually', 'info');
          }
        }
        setIsSharing(false);
      }
    } else {
      // Fallback to clipboard
      const success = await safeCopyToClipboard(shareText);
      if (success) {
        showToast(
          affiliateCode 
            ? '✅ Link copied with your affiliate code!' 
            : '✅ Product link copied!', 
          'success'
        );
      } else {
        showToast('📋 Please copy the link manually from the prompt', 'info');
      }
      setIsSharing(false);
    }
  };

  const increaseQuantity = () => {
    setQuantity(prev => prev + 1);
  };

  const decreaseQuantity = () => {
    setQuantity(prev => prev > 1 ? prev - 1 : 1);
  };

  const isInWishlist = () => {
    if (!product) return false;
    const productId = typeof product.id === 'string' ? parseInt(product.id) : product.id;
    return wishlist.includes(productId);
  };

  if (loading) {
    return (
      <div className="container">
        <div className="loading-state">
          <div className="loading-spinner"></div>
          <p>Loading product details...</p>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container">
        <div className="error-page">
          <h2>Product Not Found</h2>
          <p>The product you're looking for doesn't exist.</p>
          <Link to="/products" className="btn">
            Back to Products
          </Link>
        </div>
      </div>
    );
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
      
      <nav className="breadcrumb">
        <Link to="/" className="breadcrumb-link">Home</Link>
        <span className="breadcrumb-separator">/</span>
        <Link to="/products" className="breadcrumb-link">Products</Link>
        <span className="breadcrumb-separator">/</span>
        <span className="breadcrumb-current">{product.name}</span>
      </nav>

      {affiliateCode && (
        <div className="affiliate-notice">
          <div className="affiliate-badge">
            <Share2 size={16} />
            <span>Affiliate Mode: <strong>{affiliateCode}</strong></span>
          </div>
          <p className="affiliate-help">
            Share products and earn commissions with your unique code
          </p>
        </div>
      )}

      <div className="product-detail">
        <div className="product-images">
          <ImageGallery images={productImages} />
          
          {affiliateCode && (
            <div className="affiliate-share-section">
              <div className="share-header">
                <Share2 size={18} />
                <span>Share this product</span>
              </div>
              <div className="affiliate-share-buttons">
                <button
                  className={`share-btn copy-btn ${isSharing ? 'loading' : ''}`}
                  onClick={copyProductLink}
                  disabled={isSharing}
                  title="Copy product link with your affiliate code"
                >
                  {copiedProductId === product.id ? (
                    <Check size={16} />
                  ) : (
                    <Copy size={16} />
                  )}
                  <span>
                    {copiedProductId === product.id ? 'Copied!' : 'Copy Link'}
                  </span>
                </button>
                
                <button
                  className={`share-btn share-main-btn ${isSharing ? 'loading' : ''}`}
                  onClick={shareProduct}
                  disabled={isSharing}
                  title="Share product with your affiliate code"
                >
                  <Share2 size={16} />
                  <span>Share</span>
                </button>
              </div>
              
              {affiliateCode && (
                <div className="affiliate-code-preview">
                  <small>Your code: <code>{affiliateCode}</code> will be included</small>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="product-info-detail">
          <div className="product-header">
            <h1>{product.name}</h1>
            {user && (
              <button
                className={`wishlist-btn-detail ${isInWishlist() ? 'in-wishlist' : ''} ${wishlistLoading ? 'loading' : ''}`}
                onClick={toggleWishlist}
                disabled={wishlistLoading}
                title={isInWishlist() ? 'Remove from wishlist' : 'Add to wishlist'}
              >
                <Heart size={24} fill={isInWishlist() ? 'currentColor' : 'none'} />
                {wishlistLoading && <div className="wishlist-spinner"></div>}
              </button>
            )}
          </div>
          
          <p className="product-category">Category: {product.category}</p>
          <p className="product-description">{product.description}</p>
          
          <div className="product-specs-detail">
            <h3>Specifications</h3>
            {product.specifications ? (
              <div className="specs-list">
                {product.specifications.split(',').map((spec, index) => (
                  <div key={index} className="spec-item">
                    <span>{spec.trim()}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p>No specifications available.</p>
            )}
          </div>
          
          <div className="price-section">
            <p className="price-detail">GH₵ {parseFloat(product.price).toLocaleString()}</p>
            
            <div className="stock-info">
              {product.stock_quantity > 0 ? (
                <span className="in-stock">In Stock ({product.stock_quantity} available)</span>
              ) : (
                <span className="out-of-stock">Out of Stock</span>
              )}
            </div>
            
            <div className="quantity-selector">
              <label>Quantity:</label>
              <div className="quantity-controls">
                <button onClick={decreaseQuantity} className="quantity-btn">-</button>
                <input 
                  type="number" 
                  value={quantity}
                  onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                  min="1"
                  max={product.stock_quantity}
                  className="quantity-input"
                />
                <button onClick={increaseQuantity} className="quantity-btn">+</button>
              </div>
            </div>
            
            <div className="product-actions">
              <button 
                onClick={addToCart} 
                className="btn btn-large"
                disabled={product.stock_quantity === 0}
              >
                <ShoppingCart size={20} />
                {product.stock_quantity === 0 ? 'Out of Stock' : 'Add to Cart'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {relatedProducts.length > 0 && (
        <section className="related-products">
          <h2>Related Products</h2>
          <div className="products-grid">
            {relatedProducts.map(relatedProduct => (
              <div key={relatedProduct.id} className="product-card">
                <div className="product-image-container">
                  <img 
                    src={relatedProduct.image_url || '/api/placeholder/300/200'} 
                    alt={relatedProduct.name}
                    className="product-image"
                  />
                </div>
                <div className="product-info">
                  <h3 className="product-title">{relatedProduct.name}</h3>
                  <p className="product-specs">{relatedProduct.short_description}</p>
                  <p className="product-price">GH₵ {parseFloat(relatedProduct.price).toLocaleString()}</p>
                  <div className="product-actions">
                    <button 
                      className="btn btn-small"
                      onClick={() => addRelatedToCart(relatedProduct)}
                      disabled={relatedProduct.stock_quantity === 0}
                    >
                      {relatedProduct.stock_quantity === 0 ? 'Out of Stock' : 'Add to Cart'}
                    </button>
                    <Link 
                      to={`/product/${relatedProduct.id}`}
                      className="btn btn-small btn-secondary"
                    >
                      View Details
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default ProductDetail;