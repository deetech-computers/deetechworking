import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Plus, Minus, ShoppingBag, AlertCircle, RefreshCw } from 'lucide-react';
import { supabase } from '../config/supabase';
import '../App.css';
import '../styles/cart.css';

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

const Cart = () => {
  const [cart, setCart] = useState([]);
  const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState(false);
  const [stockInfo, setStockInfo] = useState({});
  const [refreshingStock, setRefreshingStock] = useState(false);
  const [realTimeSubscription, setRealTimeSubscription] = useState(null);
  const [needsStockCheck, setNeedsStockCheck] = useState(false);
  const navigate = useNavigate();

  // Cart operations
  const loadCart = useCallback(() => {
    const cartData = JSON.parse(localStorage.getItem('deetech-cart')) || [];
    setCart(cartData);
  }, []);

  // Product availability check - SEPARATED from loadStockInfo to prevent loops
  const checkProductAvailability = useCallback((products, currentCart) => {
    const unavailableProducts = [];
    const updatedCart = [...currentCart];

    currentCart.forEach((cartItem, index) => {
      const product = products.find(p => p.id === cartItem.id);
      
      if (!product) {
        // Product no longer exists in database
        unavailableProducts.push(cartItem.name);
        updatedCart.splice(index, 1);
      } else if (!product.is_active) {
        // Product is inactive
        unavailableProducts.push(`${cartItem.name} (no longer available)`);
        updatedCart.splice(index, 1);
      } else if (product.stock_quantity === 0) {
        // Product is out of stock
        unavailableProducts.push(`${cartItem.name} (out of stock)`);
      } else if (cartItem.quantity > product.stock_quantity) {
        // Adjust quantity to available stock
        updatedCart[index] = {
          ...cartItem,
          quantity: product.stock_quantity
        };
        unavailableProducts.push(`${cartItem.name} quantity adjusted to ${product.stock_quantity} (limited stock)`);
      }
    });

    // Update cart if any changes were made
    if (unavailableProducts.length > 0) {
      setCart(updatedCart);
      localStorage.setItem('deetech-cart', JSON.stringify(updatedCart));
      
      // Show notification about changes
      if (unavailableProducts.length > 0) {
        setToast({
          message: `Cart updated: ${unavailableProducts.join(', ')}`,
          type: 'info'
        });
      }

      // Dispatch single cart update event
      window.dispatchEvent(new CustomEvent('cartUpdated'));
      return true; // Indicates cart was updated
    }
    return false; // No changes made
  }, []);

  // Memoized stock loading functions - FIXED: Removed checkProductAvailability call
  const loadStockInfo = useCallback(async (shouldCheckAvailability = false) => {
    try {
      const productIds = cart.map(item => item.id);
      
      if (productIds.length === 0) return;

      const { data: products, error } = await supabase
        .from('products')
        .select('id, stock_quantity, name, is_active, low_stock_threshold')
        .in('id', productIds);

      if (error) throw error;

      const stockData = {};
      products.forEach(product => {
        stockData[product.id] = {
          stock_quantity: product.stock_quantity,
          name: product.name,
          is_active: product.is_active,
          low_stock_threshold: product.low_stock_threshold || 5
        };
      });

      setStockInfo(stockData);

      // Only check availability when explicitly requested to prevent loops
      if (shouldCheckAvailability) {
        checkProductAvailability(products, cart);
      }
    } catch (error) {
      console.error('Error loading stock info:', error);
      setToast({
        message: 'Error loading product information',
        type: 'error'
      });
    }
  }, [cart, checkProductAvailability]);

  const refreshStockInfo = useCallback(async () => {
    setRefreshingStock(true);
    try {
      // Pass true to check availability when manually refreshing
      await loadStockInfo(true);
      setToast({
        message: 'Stock information updated',
        type: 'success'
      });
    } catch (error) {
      console.error('Error refreshing stock info:', error);
    } finally {
      setRefreshingStock(false);
    }
  }, [loadStockInfo]);

  // Memoized helper functions
  const getAvailableStock = useCallback((productId) => {
    return stockInfo[productId]?.stock_quantity || 0;
  }, [stockInfo]);

  const isLowStock = useCallback((productId, quantity) => {
    const availableStock = getAvailableStock(productId);
    const lowStockThreshold = stockInfo[productId]?.low_stock_threshold || 5;
    return availableStock > 0 && availableStock <= lowStockThreshold;
  }, [getAvailableStock, stockInfo]);

  const isOutOfStock = useCallback((productId) => {
    const availableStock = getAvailableStock(productId);
    return availableStock === 0;
  }, [getAvailableStock]);

  const isInactive = useCallback((productId) => {
    return stockInfo[productId]?.is_active === false;
  }, [stockInfo]);

  const hasCartIssues = useCallback(() => {
    return cart.some(item => 
      isOutOfStock(item.id) || 
      isInactive(item.id) || 
      isLowStock(item.id, item.quantity)
    );
  }, [cart, isOutOfStock, isInactive, isLowStock]);

  const updateQuantity = useCallback(async (productId, newQuantity) => {
    if (newQuantity < 1) {
      removeFromCart(productId);
      return;
    }

    // Check stock before updating quantity
    const productStock = stockInfo[productId]?.stock_quantity;
    const productName = stockInfo[productId]?.name;

    if (productStock !== undefined && newQuantity > productStock) {
      setToast({
        message: `Only ${productStock} units available for ${productName}`,
        type: 'error'
      });
      return;
    }

    const updatedCart = cart.map(item =>
      item.id === productId ? { ...item, quantity: newQuantity } : item
    );
    
    setCart(updatedCart);
    localStorage.setItem('deetech-cart', JSON.stringify(updatedCart));
    
    // Dispatch single cart update event
    window.dispatchEvent(new CustomEvent('cartUpdated'));

    // Show success message for quantity update
    setToast({
      message: `Quantity updated for ${productName}`,
      type: 'success'
    });
  }, [cart, stockInfo]);

  const removeFromCart = useCallback((productId) => {
    const product = cart.find(item => item.id === productId);
    const updatedCart = cart.filter(item => item.id !== productId);
    
    setCart(updatedCart);
    localStorage.setItem('deetech-cart', JSON.stringify(updatedCart));
    
    // Show removal notification
    setToast({
      message: `${product.name} removed from cart`,
      type: 'info'
    });
    
    // Dispatch single cart update event
    window.dispatchEvent(new CustomEvent('cartUpdated'));
  }, [cart]);

  const clearCart = useCallback(() => {
    setCart([]);
    localStorage.setItem('deetech-cart', JSON.stringify([]));
    setToast({
      message: 'Cart cleared',
      type: 'info'
    });
    window.dispatchEvent(new CustomEvent('cartUpdated'));
  }, []);

  // Checkout process
  const proceedToCheckout = useCallback(async () => {
    if (cart.length === 0) {
      setToast({
        message: 'Your cart is empty',
        type: 'error'
      });
      return;
    }

    setLoading(true);

    try {
      // Final stock verification before checkout
      const productIds = cart.map(item => item.id);
      const { data: products, error } = await supabase
        .from('products')
        .select('id, stock_quantity, name, is_active')
        .in('id', productIds);

      if (error) throw error;

      const outOfStockItems = [];
      const inactiveItems = [];
      const insufficientStockItems = [];
      const verifiedCart = [];

      cart.forEach(cartItem => {
        const product = products.find(p => p.id === cartItem.id);
        
        if (!product) {
          outOfStockItems.push(cartItem.name);
        } else if (!product.is_active) {
          inactiveItems.push(cartItem.name);
        } else if (product.stock_quantity < cartItem.quantity) {
          insufficientStockItems.push({
            name: product.name,
            requested: cartItem.quantity,
            available: product.stock_quantity
          });
        } else {
          verifiedCart.push(cartItem);
        }
      });

      // Handle unavailable items
      if (outOfStockItems.length > 0 || inactiveItems.length > 0) {
        const unavailableItems = [...outOfStockItems, ...inactiveItems];
        setToast({
          message: `Some items are no longer available: ${unavailableItems.join(', ')}`,
          type: 'error'
        });
        
        // Update cart with only available items
        setCart(verifiedCart);
        localStorage.setItem('deetech-cart', JSON.stringify(verifiedCart));
        window.dispatchEvent(new CustomEvent('cartUpdated'));
        setLoading(false);
        return;
      }

      if (insufficientStockItems.length > 0) {
        const message = insufficientStockItems.map(item => 
          `${item.name}: ${item.requested} requested, ${item.available} available`
        ).join('; ');
        
        setToast({
          message: `Insufficient stock: ${message}`,
          type: 'error'
        });
        setLoading(false);
        return;
      }

      // All checks passed, proceed to checkout
      navigate('/checkout');
    } catch (error) {
      console.error('Error verifying stock:', error);
      setToast({
        message: 'Error verifying product availability. Please try again.',
        type: 'error'
      });
    } finally {
      setLoading(false);
    }
  }, [cart, navigate]);

  // Event handlers
  const handleProductClick = useCallback((productId, productSlug) => {
    const productPath = productSlug ? `/product/${productSlug}` : `/product/${productId}`;
    navigate(productPath);
  }, [navigate]);

  const closeToast = useCallback(() => {
    setToast(null);
  }, []);

  // Calculations
  const getTotalPrice = useCallback(() => {
    return cart.reduce((total, item) => total + (item.price * item.quantity), 0);
  }, [cart]);

  const getTotalItems = useCallback(() => {
    return cart.reduce((total, item) => total + item.quantity, 0);
  }, [cart]);

  // Effects - FIXED: Separated concerns to prevent infinite loops
  useEffect(() => {
    loadCart();
  }, [loadCart]);

  useEffect(() => {
    // Set up real-time subscription for stock changes
    const subscription = supabase
      .channel('cart-stock-monitoring')
      .on('postgres_changes', 
        { 
          event: '*', 
          schema: 'public', 
          table: 'products'
        }, 
        (payload) => {
          console.log('Real-time stock update detected:', payload);
          // Set flag to check stock on next render
          setNeedsStockCheck(true);
        }
      )
      .subscribe();

    setRealTimeSubscription(subscription);

    // Listen for cart updates from other components
    const handleCartUpdate = () => {
      loadCart();
    };
    
    window.addEventListener('cartUpdated', handleCartUpdate);
    
    return () => {
      // Cleanup real-time subscription
      if (subscription) {
        subscription.unsubscribe();
      }
      window.removeEventListener('cartUpdated', handleCartUpdate);
    };
  }, [loadCart]);

  // Load stock info when cart changes - WITHOUT availability check to prevent loops
  useEffect(() => {
    if (cart.length > 0) {
      loadStockInfo(false); // Pass false to prevent availability check
    } else {
      setStockInfo({});
    }
  }, [cart, loadStockInfo]);

  // Handle stock check when needed (from real-time updates)
  useEffect(() => {
    if (needsStockCheck && cart.length > 0) {
      loadStockInfo(true); // Pass true to check availability
      setNeedsStockCheck(false);
    }
  }, [needsStockCheck, cart.length, loadStockInfo]);

  if (cart.length === 0) {
    return (
      <div className="container">
        {toast && (
          <ToastNotification 
            message={toast.message} 
            type={toast.type} 
            onClose={closeToast} 
          />
        )}
        <div className="empty-cart">
          <ShoppingBag size={64} />
          <h2>Your Cart is Empty</h2>
          <p>Add some products to your cart to get started.</p>
          <Link to="/products" className="cart-continue-shopping cart-btn-large">
  Continue Shopping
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
      
      <div className="cart-header">
        <h1>Shopping Cart</h1>
     <div className="cart-actions">
  <button 
    onClick={refreshStockInfo}
    className="cart-refresh-btn cart-btn-secondary cart-btn-small"
    disabled={refreshingStock}
    title="Refresh stock information"
  >
    <RefreshCw size={16} className={refreshingStock ? 'cart-spinning' : ''} />
    {refreshingStock ? 'Refreshing...' : 'Refresh Stock'}
  </button>
  <button 
    onClick={clearCart}
    className="cart-clear-btn cart-btn-danger cart-btn-small"
    title="Clear entire cart"
  >
    <Trash2 size={16} />
    Clear Cart
  </button>
</div>
      </div>
      
      <div className="cart-layout">
        <div className="cart-items">
          {cart.map((item, index) => {
            const availableStock = getAvailableStock(item.id);
            const outOfStock = isOutOfStock(item.id);
            const inactive = isInactive(item.id);
            const lowStock = isLowStock(item.id, item.quantity);
            const maxReached = item.quantity >= availableStock;

            return (
              <div 
                key={`${item.id}-${index}-${item.quantity}`} 
                className={`cart-item ${outOfStock || inactive ? 'unavailable' : ''}`}
              >
                {/* Clickable Product Image */}
                <div 
                  className="cart-item-image clickable"
                  onClick={() => handleProductClick(item.id, item.slug)}
                  title={`View ${item.name} details`}
                >
                  <img 
                    src={item.image_url || '/api/placeholder/100/100'} 
                    alt={item.name}
                  />
                  {(outOfStock || inactive) && (
                    <div className="stock-badge unavailable-badge">
                      <AlertCircle size={16} />
                      {inactive ? 'Not Available' : 'Out of Stock'}
                    </div>
                  )}
                </div>
                
                {/* Clickable Product Details */}
                <div 
                  className="cart-item-details clickable"
                  onClick={() => handleProductClick(item.id, item.slug)}
                  title={`View ${item.name} details`}
                >
                  <h3>{item.name}</h3>
                  <p className="item-category">{item.category}</p>
                  <p className="item-price">GH₵ {item.price.toFixed(2)}</p>
                  
                  {/* Stock Information */}
                  <div className="stock-info">
                    {inactive ? (
                      <span className="stock-status unavailable">
                        <AlertCircle size={14} />
                        Product no longer available
                      </span>
                    ) : outOfStock ? (
                      <span className="stock-status out-of-stock">
                        <AlertCircle size={14} />
                        Out of Stock
                      </span>
                    ) : lowStock ? (
                      <span className="stock-status low-stock">
                        <AlertCircle size={14} />
                        Only {availableStock} left in stock
                      </span>
                    ) : (
                      <span className="stock-status in-stock">
                        {availableStock} in stock
                      </span>
                    )}
                  </div>

                  {item.short_description && (
                    <p className="item-description">{item.short_description}</p>
                  )}
                </div>
                
                {/* Quantity Controls */}
                <div className="cart-item-controls">
                 <div className="cart-quantity-controls">
  <button 
    onClick={() => updateQuantity(item.id, item.quantity - 1)}
    className="cart-quantity-btn cart-quantity-decrease"
    aria-label={`Decrease quantity of ${item.name}`}
    disabled={outOfStock || inactive}
  >
    <Minus size={16} />
  </button>
  <span className="cart-quantity-display">{item.quantity}</span>
  <button 
    onClick={() => updateQuantity(item.id, item.quantity + 1)}
    className="cart-quantity-btn cart-quantity-increase"
    aria-label={`Increase quantity of ${item.name}`}
    disabled={outOfStock || inactive || maxReached}
  >
    <Plus size={16} />
  </button>
</div>
                  
                  {/* Item Total */}
                  <div className="cart-item-total">
                    GH₵ {(item.price * item.quantity).toFixed(2)}
                  </div>
                  
                  {/* Remove Button */}
                  <button 
  onClick={() => removeFromCart(item.id)}
  className="cart-remove-btn"
  title={`Remove ${item.name} from cart`}
  aria-label={`Remove ${item.name} from cart`}
>
  <Trash2 size={18} />
</button>
                </div>
              </div>
            );
          })}
        </div>
        
        <div className="cart-summary">
          <h3>Order Summary</h3>
          
          <div className="summary-row">
            <span>Items ({getTotalItems()} {getTotalItems() === 1 ? 'item' : 'items'}):</span>
            <span>GH₵ {getTotalPrice().toFixed(2)}</span>
          </div>
          
          <div className="summary-row">
            <span>Delivery:</span>
            <span className="free-delivery">FREE</span>
          </div>
          
          <div className="summary-row total">
            <span>Total:</span>
            <span>GH₵ {getTotalPrice().toFixed(2)}</span>
          </div>

          {/* Stock Warning */}
          {hasCartIssues() && (
            <div className="stock-warning">
              <AlertCircle size={16} />
              <span>
                {cart.some(item => isOutOfStock(item.id) || isInactive(item.id)) 
                  ? 'Remove unavailable items to checkout' 
                  : 'Some items have limited stock. Complete your purchase soon.'
                }
              </span>
            </div>
          )}
          
 <button 
  onClick={proceedToCheckout} 
  className="cart-checkout-btn cart-btn-large"
  disabled={loading || cart.some(item => isOutOfStock(item.id) || isInactive(item.id))}
>
  {loading ? (
    <>
      <RefreshCw size={16} className="cart-spinning" />
      Checking Stock...
    </>
  ) : (
    'Proceed to Checkout'
  )}
</button>
          
          {cart.some(item => isOutOfStock(item.id) || isInactive(item.id)) && (
            <div className="checkout-disabled-message">
              Remove unavailable items to proceed with checkout
            </div>
          )}
          
          <Link to="/products" className="cart-continue-shopping-link">
  Continue Shopping
</Link>
        </div>
      </div>
    </div>
  );
};

export default Cart;