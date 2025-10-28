import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../config/supabase';
import { sendOrderConfirmation } from '../services/emailService';
import { Shield, Truck, Gift, BarChart3, Calendar, DollarSign, AlertCircle, Package, X } from 'lucide-react';
import CheckoutAffiliateInput from '../components/CheckoutAffiliateInput';
import '../App.css';
import '../styles/checkout.css';
import '../styles/checkoutaffiliateinput .css';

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

const Checkout = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(false);
  const [userInfo, setUserInfo] = useState({
    firstName: '',
    lastName: '',
    email: '',
    address: '',
    region: '',
    city: '',
    phone: ''
  });
  const [paymentMethod, setPaymentMethod] = useState('');
  const [paymentProof, setPaymentProof] = useState(null);
  const [affiliateCode, setAffiliateCode] = useState(null);
  const [affiliateInfo, setAffiliateInfo] = useState(null);
  const [isAutoApplied, setIsAutoApplied] = useState(false);
  const [affiliateStats, setAffiliateStats] = useState(null);
  const [stockVerification, setStockVerification] = useState({
    verified: false,
    issues: [],
    availableProducts: []
  });
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [toast, setToast] = useState(null);

  const regions = [
    'Greater Accra', 'Ashanti', 'Western', 'Central', 'Eastern',
    'Volta', 'Northern', 'Upper East', 'Upper West', 'Brong Ahafo',
    'Ahafo', 'Bono East', 'North East', 'Oti', 'Savannah', 'Western North'
  ];

  // Enhanced database error handling
  const handleDatabaseError = (error, operation) => {
    console.error(`Database ${operation} error:`, error);
    
    if (error.code === '23505') {
      throw new Error('This order already exists. Please check your orders.');
    } else if (error.code === '23503') {
      throw new Error('Invalid product or affiliate reference.');
    } else if (error.code === '42501') {
      throw new Error('Database permission error. Please contact support.');
    } else if (error.message.includes('network') || error.message.includes('fetch')) {
      throw new Error('Network error. Please check your connection and try again.');
    } else {
      throw new Error(`Database error: ${error.message}`);
    }
  };

  // Retry logic for transient failures
  const retryOperation = async (operation, maxRetries = 3) => {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        if (attempt === maxRetries) throw error;
        console.warn(`Attempt ${attempt} failed, retrying...`);
        await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
      }
    }
  };

  useEffect(() => {
    const cartData = JSON.parse(localStorage.getItem('deetech-cart')) || [];
    if (cartData.length === 0) {
      navigate('/cart');
      return;
    }
    setCart(cartData);

    // Pre-fill user info if logged in
    if (user) {
      setUserInfo(prev => ({
        ...prev,
        email: user.email,
        firstName: user.user_metadata?.firstName || '',
        lastName: user.user_metadata?.lastName || '',
        phone: user.user_metadata?.phone || ''
      }));
    }

    // Check for affiliate code in URL parameters first
    const urlAffiliateCode = searchParams.get('affiliate');
    if (urlAffiliateCode) {
      handleAutoApplyAffiliateCode(urlAffiliateCode);
    } else {
      // Load saved affiliate code from localStorage if no URL parameter
      const savedCode = localStorage.getItem('checkout_affiliate_code');
      if (savedCode) {
        validateAffiliateCode(savedCode);
      }
    }

    // Verify stock availability on component load
    verifyStockAvailability(cartData);
  }, [user, navigate, searchParams]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
  };

  const closeToast = () => {
    setToast(null);
  };

  // ENHANCED: Real-time stock verification with better error handling
  const verifyStockAvailability = async (cartItems) => {
    try {
      const productIds = cartItems.map(item => item.id);
      
      if (productIds.length === 0) return;

      const { data: products, error } = await retryOperation(() =>
        supabase
          .from('products')
          .select('id, stock_quantity, name, is_active, price, min_order_quantity, max_order_quantity')
          .in('id', productIds)
      );

      if (error) {
        handleDatabaseError(error, 'stock verification');
        return;
      }

      const issues = [];
      const availableProducts = [];

      cartItems.forEach(cartItem => {
        const product = products.find(p => p.id === cartItem.id);
        
        if (!product) {
          issues.push({
            type: 'not_found',
            productId: cartItem.id,
            productName: cartItem.name,
            message: 'Product no longer available'
          });
        } else if (!product.is_active) {
          issues.push({
            type: 'inactive',
            productId: cartItem.id,
            productName: cartItem.name,
            message: 'Product is no longer active'
          });
        } else if (product.stock_quantity < cartItem.quantity) {
          issues.push({
            type: 'insufficient_stock',
            productId: cartItem.id,
            productName: cartItem.name,
            requested: cartItem.quantity,
            available: product.stock_quantity,
            message: `Only ${product.stock_quantity} units available`
          });
        } else if (product.min_order_quantity && cartItem.quantity < product.min_order_quantity) {
          issues.push({
            type: 'min_quantity',
            productId: cartItem.id,
            productName: cartItem.name,
            requested: cartItem.quantity,
            minimum: product.min_order_quantity,
            message: `Minimum order quantity is ${product.min_order_quantity}`
          });
        } else if (product.max_order_quantity && cartItem.quantity > product.max_order_quantity) {
          issues.push({
            type: 'max_quantity',
            productId: cartItem.id,
            productName: cartItem.name,
            requested: cartItem.quantity,
            maximum: product.max_order_quantity,
            message: `Maximum order quantity is ${product.max_order_quantity}`
          });
        } else {
          availableProducts.push({
            ...cartItem,
            current_stock: product.stock_quantity,
            verified_price: product.price
          });
        }
      });

      setStockVerification({
        verified: issues.length === 0,
        issues,
        availableProducts
      });

      // Update cart with verified products only
      if (issues.length > 0) {
        const updatedCart = availableProducts.map(item => ({
          id: item.id,
          name: item.name,
          price: item.verified_price,
          quantity: item.quantity,
          image_url: item.image_url,
          category: item.category,
          slug: item.slug
        }));
        
        setCart(updatedCart);
        localStorage.setItem('deetech-cart', JSON.stringify(updatedCart));
        window.dispatchEvent(new CustomEvent('cartUpdated'));
      }

    } catch (error) {
      console.error('Error verifying stock:', error);
      setStockVerification({
        verified: false,
        issues: [{ type: 'error', message: 'Error verifying stock availability' }],
        availableProducts: []
      });
    }
  };

  const handleAutoApplyAffiliateCode = async (code) => {
    if (!code.trim()) return;

    try {
      const { data, error } = await retryOperation(() =>
        supabase
          .from('affiliates')
          .select('id, full_name, affiliate_code, is_active, total_referrals, total_commission')
          .eq('affiliate_code', code.toUpperCase())
          .eq('is_active', true)
          .single()
      );

      if (data && !error) {
        setAffiliateCode(code.toUpperCase());
        setAffiliateInfo(data);
        setIsAutoApplied(true);
        localStorage.setItem('checkout_affiliate_code', code.toUpperCase());
        
        // Load comprehensive affiliate stats
        await loadAffiliateStats(data.id);
        
        console.log(`Auto-applied affiliate code: ${code.toUpperCase()}`);
      } else {
        console.warn(`Invalid affiliate code in URL: ${code}`);
        setAffiliateInfo(null);
        setAffiliateStats(null);
        setIsAutoApplied(false);
      }
    } catch (error) {
      console.error('Error validating affiliate code from URL:', error);
      setAffiliateInfo(null);
      setAffiliateStats(null);
      setIsAutoApplied(false);
    }
  };

  const validateAffiliateCode = async (code) => {
    if (!code.trim()) {
      setAffiliateInfo(null);
      setAffiliateStats(null);
      setIsAutoApplied(false);
      return;
    }

    try {
      const { data, error } = await retryOperation(() =>
        supabase
          .from('affiliates')
          .select('id, full_name, affiliate_code, is_active, total_referrals, total_commission')
          .eq('affiliate_code', code.toUpperCase())
          .eq('is_active', true)
          .single()
      );

      if (data && !error) {
        setAffiliateInfo(data);
        setIsAutoApplied(false);
        await loadAffiliateStats(data.id);
      } else {
        setAffiliateInfo(null);
        setAffiliateStats(null);
        setIsAutoApplied(false);
      }
    } catch (error) {
      console.error('Error validating affiliate code:', error);
      setAffiliateInfo(null);
      setAffiliateStats(null);
      setIsAutoApplied(false);
    }
  };

  const loadAffiliateStats = async (affiliateId) => {
    try {
      const { data, error } = await retryOperation(() =>
        supabase
          .from('affiliate_earnings_summary')
          .select('*')
          .eq('affiliate_id', affiliateId)
          .single()
      );

      if (data && !error) {
        setAffiliateStats(data);
      }
    } catch (error) {
      console.error('Error loading affiliate stats:', error);
    }
  };

  const getTotalPrice = () => {
    return cart.reduce((total, item) => total + (item.price * item.quantity), 0);
  };

  const handleInputChange = (e) => {
    setUserInfo(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const handleFileChange = (e) => {
    setPaymentProof(e.target.files[0]);
  };

  const handleAffiliateCodeChange = (code) => {
    setAffiliateCode(code);
    if (code) {
      validateAffiliateCode(code);
    } else {
      setAffiliateInfo(null);
      setAffiliateStats(null);
      setIsAutoApplied(false);
    }
  };

  const handleRemoveAffiliateCode = () => {
    setAffiliateCode(null);
    setAffiliateInfo(null);
    setAffiliateStats(null);
    setIsAutoApplied(false);
    localStorage.removeItem('checkout_affiliate_code');
  };

  const validatePhoneNumber = (phone) => {
    const phoneRegex = /^(0[235][0-9]{8}|\+233[235][0-9]{8})$/;
    return phoneRegex.test(phone.replace(/\s/g, ''));
  };

  const formatPhoneNumber = (phone) => {
    const cleaned = phone.replace(/[^\d+]/g, '');
    
    if (cleaned.startsWith('+233') && cleaned.length === 13) {
      return '0' + cleaned.slice(4);
    }
    
    return cleaned;
  };

  // UPDATED: Send order confirmation email function
  const sendOrderConfirmationEmail = async (orderId, totalAmount) => {
    try {
      await sendOrderConfirmation(userInfo.email, {
        customerName: `${userInfo.firstName} ${userInfo.lastName}`,
        orderId: orderId,
        total: totalAmount,
        items: cart.map(item => ({
          name: item.name,
          quantity: item.quantity,
          price: item.price
        })),
        shippingAddress: `${userInfo.address}, ${userInfo.city}, ${userInfo.region}`,
        paymentMethod: paymentMethod,
        orderDate: new Date().toLocaleDateString()
      });
      console.log('Order confirmation email sent successfully');
    } catch (emailError) {
      console.warn('Failed to send order confirmation email:', emailError);
      // Don't throw error - email failure shouldn't block order completion
    }
  };

  // NEW: Validate form before showing checkout modal
  const validateForm = () => {
    // Check required fields
    if (!userInfo.firstName.trim()) {
      showToast('Please enter your first name', 'error');
      document.getElementById('firstName')?.focus();
      return false;
    }

    if (!userInfo.lastName.trim()) {
      showToast('Please enter your last name', 'error');
      document.getElementById('lastName')?.focus();
      return false;
    }

    if (!userInfo.email.trim()) {
      showToast('Please enter your email address', 'error');
      document.getElementById('email')?.focus();
      return false;
    }

    const formattedPhone = formatPhoneNumber(userInfo.phone);
    if (!validatePhoneNumber(formattedPhone)) {
      showToast('Please enter a valid Ghana phone number (e.g., 0241234567 or +233241234567)', 'error');
      document.getElementById('phone')?.focus();
      return false;
    }

    if (!userInfo.address.trim()) {
      showToast('Please enter your delivery address', 'error');
      document.getElementById('address')?.focus();
      return false;
    }

    if (!userInfo.region) {
      showToast('Please select your region', 'error');
      document.getElementById('region')?.focus();
      return false;
    }

    if (!userInfo.city.trim()) {
      showToast('Please enter your city', 'error');
      document.getElementById('city')?.focus();
      return false;
    }

    if (!paymentMethod) {
      showToast('Please select a payment method', 'error');
      return false;
    }

    if (!paymentProof) {
      showToast('Please upload payment proof', 'error');
      document.getElementById('paymentProof')?.focus();
      return false;
    }

    // Final stock verification
    if (!stockVerification.verified) {
      showToast('Some items in your cart have stock issues. Please review your cart.', 'error');
      return false;
    }

    return true;
  };

  // NEW: Handle checkout button click
  const handleCheckoutClick = () => {
    if (validateForm()) {
      setShowCheckoutModal(true);
    }
  };

  // UPDATED: Main checkout handler with transaction safety
  const handleSubmit = async () => {
    setLoading(true);

    try {
      const formattedPhone = formatPhoneNumber(userInfo.phone);

      // Upload payment proof with retry logic
      let publicUrl = null;
      try {
        const fileExt = paymentProof.name.split('.').pop();
        const fileName = `payment-proofs/${Date.now()}-${Math.random().toString(36).substr(2, 9)}.${fileExt}`;
        
        const { error: uploadError } = await retryOperation(() =>
          supabase.storage
            .from('deetech-files')
            .upload(fileName, paymentProof)
        );

        if (uploadError) {
          console.error('Storage upload error:', uploadError);
          if (uploadError.message.includes('bucket') || uploadError.message.includes('policy')) {
            throw new Error('Storage configuration error. Please contact support.');
          }
          throw new Error(`Failed to upload payment proof: ${uploadError.message}`);
        }

        const { data: urlData } = supabase.storage
          .from('deetech-files')
          .getPublicUrl(fileName);

        publicUrl = urlData.publicUrl;
        
      } catch (uploadError) {
        console.error('Payment proof upload failed:', uploadError);
        showToast(`Upload failed: ${uploadError.message}. Please try again or contact support.`, 'error');
        setLoading(false);
        return;
      }

      // Calculate commission if affiliate code is used
      const totalAmount = getTotalPrice();
      let commissionAmount = 0;
      let commissionPercentage = 5.00; // Default 5%

      if (affiliateCode && affiliateInfo) {
        commissionAmount = totalAmount * (commissionPercentage / 100);
      }

      // Create order data
      const orderData = {
        customer_email: userInfo.email,
        customer_name: `${userInfo.firstName} ${userInfo.lastName}`,
        customer_phone: formattedPhone,
        delivery_address: userInfo.address,
        region: userInfo.region,
        city: userInfo.city,
        total_amount: totalAmount,
        payment_method: paymentMethod,
        payment_proof_url: publicUrl,
        items: cart,
        status: 'pending',
        user_id: user?.id || null,
        affiliate_code: affiliateCode || null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      console.log('Creating order with data:', orderData);

      // Use database function for transaction safety
      const { data: order, error: orderError } = await supabase.rpc(
        'process_complete_order',
        {
          p_order_data: orderData,
          p_cart_items: cart,
          p_affiliate_id: affiliateInfo?.id || null,
          p_commission_amount: commissionAmount
        }
      );

      if (orderError) {
        handleDatabaseError(orderError, 'order creation');
        return;
      }

      console.log('Order created successfully:', order);

      // If RPC function not available, fall back to individual operations
      if (!order) {
        await processOrderWithFallback(orderData, commissionAmount);
      } else {
        // ✅ NEW: Send order confirmation email
        await sendOrderConfirmationEmail(order.id, totalAmount);

        // Success - clear local storage and navigate
        localStorage.removeItem('deetech-cart');
        localStorage.removeItem('checkout_affiliate_code');
        window.dispatchEvent(new Event('storage'));

        // Close modal and show success toast
        setShowCheckoutModal(false);
        showToast('Order placed successfully! Redirecting...', 'success');

        // Navigate to thank you page after a short delay
        setTimeout(() => {
          navigate('/thank-you', { 
            state: { 
              orderId: order.id,
              affiliateCode: affiliateCode,
              commissionAmount: commissionAmount,
              affiliateName: affiliateInfo?.full_name,
              totalAmount: totalAmount
            } 
          });
        }, 2000);
      }

    } catch (error) {
      console.error('Checkout error:', error);
      showToast(`Error placing order: ${error.message}. Please try again.`, 'error');
    } finally {
      setLoading(false);
    }
  };

  // UPDATED: FALLBACK: Process order if RPC function is not available
  const processOrderWithFallback = async (orderData, commissionAmount) => {
    try {
      // Create order
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert([orderData])
        .select()
        .single();

      if (orderError) {
        handleDatabaseError(orderError, 'order creation');
        return;
      }

      // Reduce stock quantities safely
      await reduceStockQuantities(cart, order.id);

      // Handle affiliate tracking
      if (affiliateCode && affiliateInfo && order) {
        await createReferralWithComprehensiveTracking({
          affiliateId: affiliateInfo.id,
          orderId: order.id,
          customerEmail: userInfo.email,
          customerName: `${userInfo.firstName} ${userInfo.lastName}`,
          affiliateCode: affiliateCode,
          orderAmount: orderData.total_amount,
          commissionAmount: commissionAmount,
          commissionPercentage: 5.00,
          paymentMethod: paymentMethod
        });
      }

      // ✅ NEW: Send order confirmation email
      await sendOrderConfirmationEmail(order.id, orderData.total_amount);

      // Success - clear local storage and navigate
      localStorage.removeItem('deetech-cart');
      localStorage.removeItem('checkout_affiliate_code');
      window.dispatchEvent(new Event('storage'));

      // Close modal and show success toast
      setShowCheckoutModal(false);
      showToast('Order placed successfully! Redirecting...', 'success');

      // Navigate to thank you page after a short delay
      setTimeout(() => {
        navigate('/thank-you', { 
          state: { 
            orderId: order.id,
            affiliateCode: affiliateCode,
            commissionAmount: commissionAmount,
            affiliateName: affiliateInfo?.full_name,
            totalAmount: orderData.total_amount
          } 
        });
      }, 2000);

    } catch (error) {
      console.error('Fallback order processing failed:', error);
      throw error;
    }
  };

  // UPDATED: Safe stock reduction using database function
  const reduceStockQuantities = async (cartItems, orderId) => {
    try {
      console.log('Starting safe stock reduction for order:', orderId);

      // Try using the database RPC function first
      const { data, error } = await supabase.rpc(
        'process_order_stock_reduction',
        {
          p_order_id: orderId,
          p_cart_items: cartItems
        }
      );

      if (error) {
        console.warn('RPC stock reduction failed, falling back to manual method:', error);
        // Fall back to manual stock reduction
        await manualStockReduction(cartItems, orderId);
      } else if (!data.success) {
        throw new Error(`Stock issues: ${data.products?.join(', ') || 'Unknown stock error'}`);
      }

      console.log('Stock reduction completed successfully');

    } catch (error) {
      console.error('Error in reduceStockQuantities:', error);
      throw error;
    }
  };

  // FALLBACK: Manual stock reduction if RPC is not available
  const manualStockReduction = async (cartItems, orderId) => {
    try {
      for (const item of cartItems) {
        // Use row locking to prevent race conditions
        const { data: product, error: fetchError } = await supabase
          .from('products')
          .select('stock_quantity, name')
          .eq('id', item.id)
          .single();

        if (fetchError) {
          throw new Error(`Failed to verify stock for ${item.name}`);
        }

        const newStockQuantity = product.stock_quantity - item.quantity;

        if (newStockQuantity < 0) {
          throw new Error(`Insufficient stock for ${item.name}. Available: ${product.stock_quantity}, Requested: ${item.quantity}`);
        }

        // Update product stock
        const { error: updateError } = await supabase
          .from('products')
          .update({ 
            stock_quantity: newStockQuantity,
            updated_at: new Date().toISOString(),
            is_active: newStockQuantity > 0
          })
          .eq('id', item.id)
          .eq('stock_quantity', product.stock_quantity); // Optimistic concurrency control

        if (updateError) {
          throw new Error(`Failed to update stock for ${item.name}. Please try again.`);
        }

        // Record stock history
        await supabase
          .from('stock_history')
          .insert([{
            product_id: item.id,
            old_quantity: product.stock_quantity,
            new_quantity: newStockQuantity,
            change_amount: item.quantity,
            change_type: 'purchase',
            notes: `Order ${orderId} - ${item.quantity} units sold`,
            order_id: orderId,
            admin_id: user?.id || null,
            created_at: new Date().toISOString()
          }]);
      }
    } catch (error) {
      console.error('Manual stock reduction failed:', error);
      throw error;
    }
  };

  // UPDATED: Comprehensive referral creation with retry logic
  const createReferralWithComprehensiveTracking = async (referralData) => {
    try {
      const { data: referral, error: referralError } = await retryOperation(() =>
        supabase
          .from('referrals')
          .insert([{
            affiliate_id: referralData.affiliateId,
            order_id: referralData.orderId,
            customer_email: referralData.customerEmail,
            customer_name: referralData.customerName,
            affiliate_code: referralData.affiliateCode,
            order_amount: referralData.orderAmount,
            commission_amount: referralData.commissionAmount,
            commission_percentage: referralData.commissionPercentage,
            status: 'pending',
            payment_method: referralData.paymentMethod,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          }])
          .select()
          .single()
      );

      if (referralError) {
        handleDatabaseError(referralError, 'referral creation');
        return;
      }

      // Update affiliate statistics
      await updateAffiliateStatistics(referralData.affiliateId, referralData.commissionAmount);

      console.log('Comprehensive referral tracking completed successfully');

    } catch (error) {
      console.error('Error in createReferralWithComprehensiveTracking:', error);
      throw error;
    }
  };

  // UPDATED: Update affiliate statistics with retry logic
  const updateAffiliateStatistics = async (affiliateId, commissionAmount) => {
    try {
      const { error: updateError } = await retryOperation(() =>
        supabase.rpc('update_affiliate_stats', {
          p_affiliate_id: affiliateId,
          p_commission_amount: commissionAmount
        })
      );

      if (updateError) {
        // Fall back to manual update if RPC fails
        await manualAffiliateUpdate(affiliateId, commissionAmount);
      }

    } catch (error) {
      console.error('Error updating affiliate statistics:', error);
      throw error;
    }
  };

  // FALLBACK: Manual affiliate statistics update
  const manualAffiliateUpdate = async (affiliateId, commissionAmount) => {
    const { data: currentAffiliate, error: fetchError } = await supabase
      .from('affiliates')
      .select('total_referrals, total_commission, pending_commission')
      .eq('id', affiliateId)
      .single();

    if (fetchError) {
      throw new Error(`Failed to fetch affiliate data: ${fetchError.message}`);
    }

    const newTotalReferrals = (currentAffiliate.total_referrals || 0) + 1;
    const newPendingCommission = parseFloat(currentAffiliate.pending_commission || 0) + parseFloat(commissionAmount || 0);

    const { error: updateError } = await supabase
      .from('affiliates')
      .update({
        total_referrals: newTotalReferrals,
        pending_commission: newPendingCommission,
        updated_at: new Date().toISOString()
      })
      .eq('id', affiliateId);

    if (updateError) {
      throw new Error(`Failed to update affiliate: ${updateError.message}`);
    }
  };

  const getPaymentInstructions = () => {
    switch (paymentMethod) {
      case 'MTN':
        return {
          number: '0591755964',
          name: 'Daniel Adjei Mensah (DEETECH COMPUTERS)',
          instructions: 'Send exact amount via MTN Mobile Money'
        };
      case 'Telecel':
        return {
          merchantId: '451444',
          name: 'Deetek 360 Enterprise (DEETECH)',
          instructions: 'Use merchant ID for payment'
        };
      case 'Hubtel':
        return {
          code: '*713*5964#',
          name: 'DEETEK 360 Enterprise (DEETECH computers)',
          instructions: 'Dial the code to make payment'
        };
      case 'Bank':
        return {
          bank: 'CALBANK',
          name: 'DEETEK 360 Enterprise (DEETECH computers)',
          accountNumber: '1400009398769',
          instructions: 'Transfer to bank account'
        };
      default:
        return null;
    }
  };

  const paymentInstructions = getPaymentInstructions();
  const commissionAmount = affiliateInfo ? (getTotalPrice() * 0.05) : 0;
  const totalAmount = getTotalPrice();

  return (
    <div className="container">
      {toast && (
        <ToastNotification 
          message={toast.message} 
          type={toast.type} 
          onClose={closeToast} 
        />
      )}
      
      <h1>Checkout</h1>
      
      {/* Stock Verification Status */}
      {!stockVerification.verified && stockVerification.issues.length > 0 && (
        <div className="stock-verification-warning">
          <AlertCircle size={20} />
          <div>
            <h4>Cart Updated</h4>
            <p>Some items were removed or updated due to stock availability:</p>
            <ul>
              {stockVerification.issues.map((issue, index) => (
                <li key={index}>
                  <strong>{issue.productName}</strong>: {issue.message}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {stockVerification.verified && (
        <div className="stock-verification-success">
          <Package size={20} />
          <div>
            <h4>Stock Verified</h4>
            <p>All items in your cart are available and ready for purchase.</p>
          </div>
        </div>
      )}
      
      <div className="checkout-layout">
        <div className="checkout-form-section">
          <form className="checkout-form">
            {/* Customer Information Section */}
            <div className="form-section">
              <h2>
                <Shield size={20} />
                Customer Information
              </h2>
              
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="firstName">First Name *</label>
                  <input
                    type="text"
                    id="firstName"
                    name="firstName"
                    value={userInfo.firstName}
                    onChange={handleInputChange}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="lastName">Last Name *</label>
                  <input
                    type="text"
                    id="lastName"
                    name="lastName"
                    value={userInfo.lastName}
                    onChange={handleInputChange}
                    required
                  />
                </div>
              </div>
              
              <div className="form-group">
                <label htmlFor="email">Email Address *</label>
                <input
                    type="email"
                    id="email"
                    name="email"
                    value={userInfo.email}
                    onChange={handleInputChange}
                    required
                  />
              </div>
              
              <div className="form-group">
                <label htmlFor="phone">Phone Number *</label>
                <input
                  type="tel"
                  id="phone"
                  name="phone"
                  value={userInfo.phone}
                  onChange={handleInputChange}
                  placeholder="e.g., 0241234567 or +233241234567"
                  required
                />
              </div>
            </div>

            {/* Enhanced Affiliate Code Section */}
            <div className="form-section">
              <h2>
                <Gift size={20} />
                Support a Friend (Optional)
              </h2>
              
              {isAutoApplied ? (
                <div className="auto-applied-affiliate">
                  <div className="affiliate-success-message">
                    <Gift size={16} />
                    <span>
                      <strong>{affiliateInfo.full_name}'s</strong> affiliate code has been automatically applied!
                    </span>
                  </div>
                  <button 
                    type="button"
                    className="btn btn-small btn-secondary"
                    onClick={handleRemoveAffiliateCode}
                  >
                    Remove Code
                  </button>
                </div>
              ) : (
                <CheckoutAffiliateInput 
                  onAffiliateCodeChange={handleAffiliateCodeChange}
                  initialValue={affiliateCode}
                />
              )}
              
              {affiliateInfo && (
                <div className="affiliate-confirmation">
                  <div className="affiliate-success-message">
                    <Gift size={16} />
                    <span>
                      Supporting <strong>{affiliateInfo.full_name}</strong> with 
                      <strong> GH₵ {commissionAmount.toFixed(2)}</strong> commission!
                    </span>
                  </div>
                  
                  {affiliateStats && (
                    <div className="affiliate-stats-preview">
                      <div className="stats-grid-mini">
                        <div className="stat-item">
                          <BarChart3 size={14} />
                          <span>Total Referrals: {affiliateStats.lifetime_referrals || 0}</span>
                        </div>
                        <div className="stat-item">
                          <DollarSign size={14} />
                          <span>Lifetime Earnings: GH₵ {(affiliateStats.lifetime_commission || 0).toFixed(2)}</span>
                        </div>
                        <div className="stat-item">
                          <Calendar size={14} />
                          <span>Active since: {new Date(affiliateStats.created_at).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="form-section">
              <h2>
                <Truck size={20} />
                Delivery Information
              </h2>
              
              <div className="form-group">
                <label htmlFor="address">Delivery Address *</label>
                <input
                  type="text"
                  id="address"
                  name="address"
                  value={userInfo.address}
                  onChange={handleInputChange}
                  placeholder="Full delivery address"
                  required
                />
              </div>
              
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="region">Region *</label>
                  <select
                    id="region"
                    name="region"
                    value={userInfo.region}
                    onChange={handleInputChange}
                    required
                  >
                    <option value="">Select Region</option>
                    {regions.map(region => (
                      <option key={region} value={region}>{region}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="city">City *</label>
                  <input
                    type="text"
                    id="city"
                    name="city"
                    value={userInfo.city}
                    onChange={handleInputChange}
                    required
                  />
                </div>
              </div>

              <div className="free-delivery-banner">
                <Truck size={24} />
                <div>
                  <strong>Free Delivery</strong>
                  <p>Enjoy free delivery on all orders across Ghana</p>
                </div>
              </div>
            </div>

            <div className="form-section">
              <h2>Choose Payment Method</h2>
              
              <div className="payment-options">
                <label className="payment-option">
                  <input
                    type="radio"
                    name="payment"
                    value="MTN"
                    checked={paymentMethod === 'MTN'}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    required
                  />
                  <div className="payment-content">
                    <span className="payment-name">MTN Mobile Money</span>
                    <span className="payment-desc">Pay with MTN MoMo</span>
                  </div>
                </label>
                
                <label className="payment-option">
                  <input
                    type="radio"
                    name="payment"
                    value="Telecel"
                    checked={paymentMethod === 'Telecel'}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  />
                  <div className="payment-content">
                    <span className="payment-name">Telecel Cash</span>
                    <span className="payment-desc">Pay with Telecel</span>
                  </div>
                </label>
                
                <label className="payment-option">
                  <input
                    type="radio"
                    name="payment"
                    value="Hubtel"
                    checked={paymentMethod === 'Hubtel'}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  />
                  <div className="payment-content">
                    <span className="payment-name">Hubtel</span>
                    <span className="payment-desc">Mobile Money & Card</span>
                  </div>
                </label>
                
                <label className="payment-option">
                  <input
                    type="radio"
                    name="payment"
                    value="Bank"
                    checked={paymentMethod === 'Bank'}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  />
                  <div className="payment-content">
                    <span className="payment-name">Bank Transfer</span>
                    <span className="payment-desc">Direct bank transfer</span>
                  </div>
                </label>
              </div>

              {paymentInstructions && (
                <div className="payment-instructions">
                  <h4>Payment Instructions:</h4>
                  <div className="instructions-content">
                    <p><strong>{paymentInstructions.instructions}</strong></p>
                    {paymentInstructions.number && (
                      <p>Number: <strong>{paymentInstructions.number}</strong></p>
                    )}
                    {paymentInstructions.merchantId && (
                      <p>Merchant ID: <strong>{paymentInstructions.merchantId}</strong></p>
                    )}
                    {paymentInstructions.code && (
                      <p>Code: <strong>{paymentInstructions.code}</strong></p>
                    )}
                    {paymentInstructions.bank && (
                      <>
                        <p>Bank: <strong>{paymentInstructions.bank}</strong></p>
                        <p>Account: <strong>{paymentInstructions.accountNumber}</strong></p>
                      </>
                    )}
                    <p>Name: <strong>{paymentInstructions.name}</strong></p>
                    <p>Amount: <strong>GH₵ {totalAmount.toFixed(2)}</strong></p>
                  </div>
                </div>
              )}

              <div className="form-group">
                <label htmlFor="paymentProof">Upload Payment Proof *</label>
                <input
                  type="file"
                  id="paymentProof"
                  accept="image/*,.pdf"
                  onChange={handleFileChange}
                  required
                />
                <small>Upload screenshot of payment confirmation or transaction ID</small>
              </div>
            </div>

            {/* DESKTOP Checkout Button - Hidden on Mobile */}
            <div className="desktop-checkout-btn-container">
              <button 
                type="button"
                className="btn btn-large checkout-submit-btn"
                disabled={loading || !stockVerification.verified}
                onClick={handleCheckoutClick}
              >
                Review & Place Order - GH₵ {totalAmount.toFixed(2)}
              </button>

              {!stockVerification.verified && (
                <div className="checkout-disabled-message">
                  <AlertCircle size={16} />
                  Cannot proceed with checkout due to stock issues. Please review your cart.
                </div>
              )}
            </div>
          </form>
        </div>

        <div className="order-summary">
          <h3>Order Summary</h3>
          
          <div className="order-items">
            {cart.map(item => (
              <div key={item.id} className="order-item">
                <img 
                  src={item.image_url || '/api/placeholder/60/60'} 
                  alt={item.name}
                />
                <div className="item-details">
                  <h4>{item.name}</h4>
                  <p>Qty: {item.quantity}</p>
                </div>
                <div className="item-total">
                  GH₵ {(item.price * item.quantity).toFixed(2)}
                </div>
              </div>
            ))}
          </div>
          
          <div className="order-totals">
            <div className="total-row">
              <span>Subtotal:</span>
              <span>GH₵ {totalAmount.toFixed(2)}</span>
            </div>
            
            {affiliateInfo && (
              <div className="total-row affiliate-commission">
                <span>Affiliate Support:</span>
                <span className="commission">+GH₵ {commissionAmount.toFixed(2)}</span>
                <small>5% commission for {affiliateInfo.full_name}</small>
              </div>
            )}
            
            <div className="total-row">
              <span>Delivery:</span>
              <span className="free">FREE</span>
            </div>
            
            <div className="total-row grand-total">
              <span>Total:</span>
              <span>GH₵ {totalAmount.toFixed(2)}</span>
            </div>
          </div>

          {affiliateInfo && (
            <div className="affiliate-notice">
              <Gift size={16} />
              <p>
                {isAutoApplied ? (
                  <>
                    Supporting <strong>{affiliateInfo.full_name}</strong> through their referral link!
                    They'll receive <strong>GH₵ {commissionAmount.toFixed(2)}</strong> commission once your order is confirmed.
                  </>
                ) : (
                  <>
                    Thank you for supporting <strong>{affiliateInfo.full_name}</strong>! 
                    They'll receive <strong>GH₵ {commissionAmount.toFixed(2)}</strong> commission once your order is confirmed.
                  </>
                )}
              </p>
              
              {affiliateStats && (
                <div className="affiliate-performance">
                  <div className="performance-stats">
                    <span>This will be their {affiliateStats.lifetime_referrals + 1} referral</span>
                    <span>Total earned: GH₵ {(parseFloat(affiliateStats.lifetime_commission || 0) + commissionAmount).toFixed(2)}</span>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="stock-status-summary">
            <h4>Stock Status</h4>
            {stockVerification.verified ? (
              <div className="stock-status-verified">
                <Package size={16} />
                <span>All items are available and ready for purchase</span>
              </div>
            ) : (
              <div className="stock-status-issues">
                <AlertCircle size={16} />
                <span>Some items need attention before checkout</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Checkout Pop-out Modal */}
      {showCheckoutModal && (
        <div className="checkout-modal-overlay">
          <div className="checkout-modal">
            <div className="checkout-modal-header">
              <h2>Confirm Your Order</h2>
              <button 
                className="close-modal-btn"
                onClick={() => setShowCheckoutModal(false)}
                disabled={loading}
              >
                <X size={20} />
              </button>
            </div>
            
            <div className="checkout-modal-content">
              <div className="order-review-section">
                <h3>Order Details</h3>
                <div className="review-items">
                  {cart.map(item => (
                    <div key={item.id} className="review-item">
                      <span className="item-name">{item.name}</span>
                      <span className="item-quantity">Qty: {item.quantity}</span>
                      <span className="item-price">GH₵ {(item.price * item.quantity).toFixed(2)}</span>
                    </div>
                  ))}
                </div>
                
                <div className="review-totals">
                  <div className="total-line">
                    <span>Subtotal:</span>
                    <span>GH₵ {totalAmount.toFixed(2)}</span>
                  </div>
                  <div className="total-line">
                    <span>Delivery:</span>
                    <span className="free">FREE</span>
                  </div>
                  <div className="total-line grand-total">
                    <span>Total:</span>
                    <span>GH₵ {totalAmount.toFixed(2)}</span>
                  </div>
                </div>
              </div>
              
              <div className="customer-review-section">
                <h3>Delivery Information</h3>
                <div className="review-info">
                  <p><strong>Name:</strong> {userInfo.firstName} {userInfo.lastName}</p>
                  <p><strong>Phone:</strong> {userInfo.phone}</p>
                  <p><strong>Email:</strong> {userInfo.email}</p>
                  <p><strong>Address:</strong> {userInfo.address}, {userInfo.city}, {userInfo.region}</p>
                  <p><strong>Payment Method:</strong> {paymentMethod}</p>
                </div>
              </div>
              
              {affiliateInfo && (
                <div className="affiliate-review-section">
                  <h3>Affiliate Support</h3>
                  <div className="affiliate-review">
                    <p>Supporting <strong>{affiliateInfo.full_name}</strong></p>
                    <p>Commission: <strong>GH₵ {commissionAmount.toFixed(2)}</strong></p>
                  </div>
                </div>
              )}
            </div>
            
            <div className="checkout-modal-actions">
              <button 
                className="btn btn-secondary"
                onClick={() => setShowCheckoutModal(false)}
                disabled={loading}
              >
                Cancel
              </button>
              <button 
                className="btn btn-primary"
                onClick={handleSubmit}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <div className="loading-spinner-small"></div>
                    Processing Order...
                  </>
                ) : (
                  `Confirm & Pay GH₵ ${totalAmount.toFixed(2)}`
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sticky Mobile Checkout Bar - Only shows on mobile */}
      <div className="checkout-sticky-bar">
        <div className="sticky-summary">
          <div className="total-amount">
            <span>Total Amount:</span>
            <strong>GH₵ {totalAmount.toFixed(2)}</strong>
          </div>
          <div className="stock-status">
            {stockVerification.verified ? (
              <div className="status-verified">
                <Package size={14} />
                <span>Ready to order</span>
              </div>
            ) : (
              <div className="status-issues">
                <AlertCircle size={14} />
                <span>Stock issues</span>
              </div>
            )}
          </div>
        </div>
        <button 
          type="button"
          className="sticky-checkout-btn"
          disabled={loading || !stockVerification.verified}
          onClick={handleCheckoutClick}
        >
          {loading ? (
            <>
              <div className="loading-spinner-small"></div>
              Processing...
            </>
          ) : (
            `Review Order - GH₵ ${totalAmount.toFixed(2)}`
          )}
        </button>
      </div>
    </div>
  );
};

export default Checkout;