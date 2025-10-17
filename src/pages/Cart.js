import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Plus, Minus, ShoppingBag, AlertCircle, RefreshCw } from 'lucide-react';
import { supabase } from '../config/supabase';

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
  const navigate = useNavigate();

  useEffect(() => {
    loadCart();
    setupRealTimeStockMonitoring();
    
    // Listen for cart updates from other components
    const handleCartUpdate = () => {
      loadCart();
    };
    
    window.addEventListener('cartUpdated', handleCartUpdate);
    window.addEventListener('storage', handleCartUpdate);
    
    return () => {
      // Cleanup real-time subscription
      if (realTimeSubscription) {
        realTimeSubscription.unsubscribe();
      }
      window.removeEventListener('cartUpdated', handleCartUpdate);
      window.removeEventListener('storage', handleCartUpdate);
    };
  }, []);

  useEffect(() => {
    // Load stock information for all cart items
    if (cart.length > 0) {
      loadStockInfo();
    } else {
      setStockInfo({});
    }
  }, [cart]);

  const setupRealTimeStockMonitoring = () => {
    // Set up real-time subscription for stock changes
    const subscription = supabase
      .channel('cart-stock-monitoring')
      .on('postgres_changes', 
        { 
          event: '*', 
          schema: 'public', 
          table: 'products',
          filter: 'stock_quantity=gt.0' // Only listen for stock quantity changes
        }, 
        (payload) => {
          console.log('Real-time stock update detected:', payload);
          // Refresh stock info when product stock changes
          if (cart.length > 0) {
            refreshStockInfo();
          }
        }
      )
      .subscribe();

    setRealTimeSubscription(subscription);
  };

  const loadCart = () => {
    const cartData = JSON.parse(localStorage.getItem('deetech-cart')) || [];
    setCart(cartData);
  };

  const loadStockInfo = async () => {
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

      // Check for any products that are no longer active or available
      checkProductAvailability(products);
    } catch (error) {
      console.error('Error loading stock info:', error);
      setToast({
        message: 'Error loading product information',
        type: 'error'
      });
    }
  };

  const refreshStockInfo = async () => {
    setRefreshingStock(true);
    try {
      await loadStockInfo();
      setToast({
        message: 'Stock information updated',
        type: 'success'
      });
    } catch (error) {
      console.error('Error refreshing stock info:', error);
    } finally {
      setRefreshingStock(false);
    }
  };

  const checkProductAvailability = (products) => {
    const unavailableProducts = [];
    const updatedCart = [...cart];

    cart.forEach((cartItem, index) => {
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

      // Dispatch cart update event
      window.dispatchEvent(new CustomEvent('cartUpdated'));
    }
  };

  const updateQuantity = async (productId, newQuantity) => {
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
    
    // Dispatch custom event to update cart count everywhere
    window.dispatchEvent(new CustomEvent('cartUpdated'));
    window.dispatchEvent(new Event('storage'));

    // Show success message for quantity update
    setToast({
      message: `Quantity updated for ${productName}`,
      type: 'success'
    });
  };

  const removeFromCart = (productId) => {
    const product = cart.find(item => item.id === productId);
    const updatedCart = cart.filter(item => item.id !== productId);
    
    setCart(updatedCart);
    localStorage.setItem('deetech-cart', JSON.stringify(updatedCart));
    
    // Show removal notification
    setToast({
      message: `${product.name} removed from cart`,
      type: 'info'
    });
    
    // Dispatch custom event to update cart count everywhere
    window.dispatchEvent(new CustomEvent('cartUpdated'));
    window.dispatchEvent(new Event('storage'));
  };

  const clearCart = () => {
    setCart([]);
    localStorage.setItem('deetech-cart', JSON.stringify([]));
    setToast({
      message: 'Cart cleared',
      type: 'info'
    });
    window.dispatchEvent(new CustomEvent('cartUpdated'));
  };

  const getTotalPrice = () => {
    return cart.reduce((total, item) => total + (item.price * item.quantity), 0);
  };

  const getTotalItems = () => {
    return cart.reduce((total, item) => total + item.quantity, 0);
  };

  const proceedToCheckout = async () => {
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
  };

  const closeToast = () => {
    setToast(null);
  };

  // Handle click on product image or details
  const handleProductClick = (productId, productSlug) => {
    const productPath = productSlug ? `/product/${productSlug}` : `/product/${productId}`;
    navigate(productPath);
  };

  // Get available stock for a product
  const getAvailableStock = (productId) => {
    return stockInfo[productId]?.stock_quantity || 0;
  };

  // Check if product is low on stock
  const isLowStock = (productId, quantity) => {
    const availableStock = getAvailableStock(productId);
    const lowStockThreshold = stockInfo[productId]?.low_stock_threshold || 5;
    return availableStock > 0 && availableStock <= lowStockThreshold;
  };

  // Check if product is out of stock
  const isOutOfStock = (productId) => {
    const availableStock = getAvailableStock(productId);
    return availableStock === 0;
  };

  // Check if product is inactive
  const isInactive = (productId) => {
    return stockInfo[productId]?.is_active === false;
  };

  // Check if cart has any issues
  const hasCartIssues = () => {
    return cart.some(item => 
      isOutOfStock(item.id) || 
      isInactive(item.id) || 
      isLowStock(item.id, item.quantity)
    );
  };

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
          <Link to="/products" className="btn btn-large">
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
            className="btn btn-secondary btn-small"
            disabled={refreshingStock}
            title="Refresh stock information"
          >
            <RefreshCw size={16} className={refreshingStock ? 'spinning' : ''} />
            {refreshingStock ? 'Refreshing...' : 'Refresh Stock'}
          </button>
          <button 
            onClick={clearCart}
            className="btn btn-danger btn-small"
            title="Clear entire cart"
          >
            <Trash2 size={16} />
            Clear Cart
          </button>
        </div>
      </div>
      
      <div className="cart-layout">
        <div className="cart-items">
          {cart.map(item => {
            const availableStock = getAvailableStock(item.id);
            const outOfStock = isOutOfStock(item.id);
            const inactive = isInactive(item.id);
            const lowStock = isLowStock(item.id, item.quantity);
            const maxReached = item.quantity >= availableStock;

            return (
              <div key={item.id} className={`cart-item ${outOfStock || inactive ? 'unavailable' : ''}`}>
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
                  <div className="cart-item-quantity">
                    <button 
                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
                      className="quantity-btn"
                      aria-label={`Decrease quantity of ${item.name}`}
                      disabled={outOfStock || inactive}
                    >
                      <Minus size={16} />
                    </button>
                    <span className="quantity-display">{item.quantity}</span>
                    <button 
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                      className="quantity-btn"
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
                    className="remove-btn"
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
            className="btn btn-large checkout-btn"
            disabled={loading || cart.some(item => isOutOfStock(item.id) || isInactive(item.id))}
          >
            {loading ? (
              <>
                <RefreshCw size={16} className="spinning" />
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
          
          <Link to="/products" className="continue-shopping">
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Cart;