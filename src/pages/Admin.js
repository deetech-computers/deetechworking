import React, { useState, useEffect } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../config/supabase';
import '../App.css';
import '../styles/admin.css';


import { 
  Package, Image, BarChart3, Settings, X, Edit, Plus, Save, ArrowLeft, 
  Link as LinkIcon, Upload, ShoppingCart, Users, Eye, Truck, DollarSign,
  TrendingUp // Add this import
} from 'lucide-react';
import AdminAffiliates from './AdminAffiliates';
import AdminUsers from './AdminUsers';

// Confirmation Modal Component
const ConfirmationModal = ({ isOpen, onClose, onConfirm, title, message }) => {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="confirmation-modal">
        <div className="modal-header">
          <h3>{title}</h3>
          <button onClick={onClose} className="close-btn">
            <X size={20} />
          </button>
        </div>
        <div className="modal-body">
          <p>{message}</p>
        </div>
        <div className="modal-actions">
          <button onClick={onClose} className="btn btn-secondary">
            Cancel
          </button>
          <button onClick={onConfirm} className="btn btn-danger">
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
};

// Product Form Component
const ProductForm = ({ product, onSave, onCancel }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    short_description: '',
    price: '',
    category: '',
    specifications: '',
    featured: false,
    stock_quantity: 0,
    image_url: '',
    images: []
  });
  const [loading, setLoading] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [useImageUpload, setUseImageUpload] = useState(false);
  const [imageUrls, setImageUrls] = useState(['']);

  const categories = ['laptops', 'phones', 'monitors', 'accessories', 'storage', 'printers'];

  useEffect(() => {
    if (product) {
      setFormData({
        name: product.name || '',
        description: product.description || '',
        short_description: product.short_description || '',
        price: product.price || '',
        category: product.category || '',
        specifications: product.specifications || '',
        featured: product.featured || false,
        stock_quantity: product.stock_quantity || 0,
        image_url: product.image_url || '',
        images: product.images || []
      });
      
      let urls = [];
      if (product.images && Array.isArray(product.images) && product.images.length > 0) {
        urls = [...product.images];
      } else if (product.image_url) {
        urls = [product.image_url];
      } else {
        urls = [''];
      }
      
      setImageUrls(urls);
    } else {
      setFormData({
        name: '',
        description: '',
        short_description: '',
        price: '',
        category: '',
        specifications: '',
        featured: false,
        stock_quantity: 0,
        image_url: '',
        images: []
      });
      setImageUrls(['']);
      setImageFile(null);
      setUseImageUpload(false);
    }
  }, [product]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      let finalImageUrl = '';
      let finalImagesArray = [];

      if (useImageUpload && imageFile) {
        const fileExt = imageFile.name.split('.').pop();
        const fileName = `products/${Date.now()}-${Math.random().toString(36).substr(2, 9)}.${fileExt}`;
        
        const { error: uploadError } = await supabase.storage
          .from('deetech-files')
          .upload(fileName, imageFile);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('deetech-files')
          .getPublicUrl(fileName);

        finalImageUrl = publicUrl;
        finalImagesArray = [publicUrl];
      } else {
        const validUrls = imageUrls.filter(url => url && url.trim() !== '');
        if (validUrls.length > 0) {
          finalImageUrl = validUrls[0];
          finalImagesArray = validUrls;
        }
      }

      const productData = {
        ...formData,
        price: parseFloat(formData.price) || 0,
        stock_quantity: parseInt(formData.stock_quantity) || 0,
        image_url: finalImageUrl,
        images: finalImagesArray,
        updated_at: new Date().toISOString()
      };

      if (product) {
        const { error } = await supabase
          .from('products')
          .update(productData)
          .eq('id', product.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('products')
          .insert([{
            ...productData,
            created_at: new Date().toISOString()
          }]);

        if (error) throw error;
      }

      onSave();
    } catch (error) {
      console.error('Error saving product:', error);
      alert('Error saving product: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleImageUrlChange = (index, value) => {
    const newImageUrls = [...imageUrls];
    newImageUrls[index] = value;
    setImageUrls(newImageUrls);
    
    if (index === 0 && value.trim() !== '') {
      setFormData(prev => ({
        ...prev,
        image_url: value
      }));
    }
  };

  const addImageUrlField = () => {
    setImageUrls([...imageUrls, '']);
  };

  const removeImageUrlField = (index) => {
    if (imageUrls.length > 1) {
      const newImageUrls = imageUrls.filter((_, i) => i !== index);
      setImageUrls(newImageUrls);
      
      if (index === 0 && newImageUrls.length > 0) {
        setFormData(prev => ({
          ...prev,
          image_url: newImageUrls[0] || ''
        }));
      }
    }
  };

  const clearAllImageUrls = () => {
    setImageUrls(['']);
    setFormData(prev => ({
      ...prev,
      image_url: ''
    }));
  };

  const handleImageMethodChange = (useUpload) => {
    setUseImageUpload(useUpload);
    if (!useUpload) {
      setImageFile(null);
    }
    if (useUpload) {
      setImageUrls(['']);
    }
  };

  const handleImageError = (e) => {
    e.target.style.display = 'none';
    const errorElement = e.target.nextSibling;
    if (errorElement && errorElement.classList.contains('preview-error')) {
      errorElement.style.display = 'block';
    }
  };

  return (
    <div className="product-form-container">
      <div className="form-header">
        <button onClick={onCancel} className="btn btn-secondary">
          <ArrowLeft size={20} />
          Back to Products
        </button>
        <h1>{product ? 'Edit Product' : 'Add New Product'}</h1>
      </div>

      <form onSubmit={handleSubmit} className="product-form">
        <div className="form-row">
          <div className="form-group">
            <label>Product Name *</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              required
              placeholder="Enter product name"
            />
          </div>
          <div className="form-group">
            <label>Category *</label>
            <select
              name="category"
              value={formData.category}
              onChange={handleInputChange}
              required
            >
              <option value="">Select Category</option>
              {categories.map(cat => (
                <option key={cat} value={cat}>
                  {cat.charAt(0).toUpperCase() + cat.slice(1)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>Price (GH₵) *</label>
            <input
              type="number"
              name="price"
              value={formData.price}
              onChange={handleInputChange}
              step="0.01"
              min="0"
              required
              placeholder="0.00"
            />
          </div>
          <div className="form-group">
            <label>Stock Quantity *</label>
            <input
              type="number"
              name="stock_quantity"
              value={formData.stock_quantity}
              onChange={handleInputChange}
              min="0"
              required
              placeholder="0"
            />
          </div>
        </div>

        <div className="form-group">
          <label>Short Description *</label>
          <input
            type="text"
            name="short_description"
            value={formData.short_description}
            onChange={handleInputChange}
            required
            placeholder="Brief description for product cards"
          />
        </div>

        <div className="form-group">
          <label>Full Description</label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleInputChange}
            rows="4"
            placeholder="Detailed product description"
          />
        </div>

        <div className="form-group">
          <label>Specifications (comma-separated)</label>
          <textarea
            name="specifications"
            value={formData.specifications}
            onChange={handleInputChange}
            rows="3"
            placeholder="Spec 1, Spec 2, Spec 3, ..."
          />
          <small>Enter each specification separated by commas</small>
        </div>

        <div className="form-section">
          <h3>Product Images</h3>
          
          <div className="image-method-selection">
            <label className="method-option">
              <input
                type="radio"
                name="imageMethod"
                checked={!useImageUpload}
                onChange={() => handleImageMethodChange(false)}
              />
              <div className="method-content">
                <LinkIcon size={20} />
                <span>Use Image URLs</span>
                <small>Paste multiple image URLs</small>
              </div>
            </label>
            
            <label className="method-option">
              <input
                type="radio"
                name="imageMethod"
                checked={useImageUpload}
                onChange={() => handleImageMethodChange(true)}
              />
              <div className="method-content">
                <Upload size={20} />
                <span>Upload Image File</span>
                <small>Upload single image from device</small>
              </div>
            </label>
          </div>

          {!useImageUpload && (
            <div className="image-urls-section">
              <div className="section-header">
                <label>Image URLs ({imageUrls.filter(url => url.trim() !== '').length} images)</label>
                {imageUrls.length > 1 && (
                  <button
                    type="button"
                    onClick={clearAllImageUrls}
                    className="btn btn-small btn-danger"
                  >
                    Clear All
                  </button>
                )}
              </div>
              
              {imageUrls.map((url, index) => (
                <div key={index} className="url-input-group">
                  <input
                    type="url"
                    value={url}
                    onChange={(e) => handleImageUrlChange(index, e.target.value)}
                    placeholder="https://example.com/image.jpg"
                    className="url-input"
                  />
                  {imageUrls.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeImageUrlField(index)}
                      className="btn btn-small btn-danger"
                      title="Remove this image"
                    >
                      <X size={16} />
                    </button>
                  )}
                  {url && url.trim() !== '' && (
                    <div className="url-preview">
                      <img 
                        src={url} 
                        alt={`Preview ${index + 1}`}
                        onError={handleImageError}
                      />
                      <div className="preview-error" style={{display: 'none'}}>
                        Invalid image URL
                      </div>
                    </div>
                  )}
                </div>
              ))}
              
              <div className="url-actions">
                <button
                  type="button"
                  onClick={addImageUrlField}
                  className="btn btn-secondary btn-small"
                >
                  <Plus size={16} />
                  Add Another Image URL
                </button>
                <small>
                  First URL will be used as main product image. All URLs will be saved for the product gallery.
                  {imageUrls.filter(url => url.trim() !== '').length > 0 && 
                    ` (${imageUrls.filter(url => url.trim() !== '').length} images will be saved)`
                  }
                </small>
              </div>
            </div>
          )}

          {useImageUpload && (
            <div className="file-upload-section">
              <label>Upload Product Image</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setImageFile(e.target.files[0])}
                required={!product && !imageFile}
              />
              
              {formData.image_url && !imageFile && (
                <div className="image-preview">
                  <img src={formData.image_url} alt="Current product" />
                  <small>Current image</small>
                </div>
              )}
              
              {imageFile && (
                <div className="image-preview">
                  <img src={URL.createObjectURL(imageFile)} alt="New product preview" />
                  <small>New image preview</small>
                </div>
              )}
              
              <small>Upload product image (will use your Supabase storage)</small>
            </div>
          )}
        </div>

        <div className="form-group checkbox-group">
          <label>
            <input
              type="checkbox"
              name="featured"
              checked={formData.featured}
              onChange={handleInputChange}
            />
            Featured Product
          </label>
          <small>Show this product in featured section on homepage</small>
        </div>

        <div className="form-actions">
          <button type="button" onClick={onCancel} className="btn btn-secondary">
            Cancel
          </button>
          <button type="submit" className="btn" disabled={loading}>
            <Save size={20} />
            {loading ? 'Saving...' : (product ? 'Update Product' : 'Create Product')}
          </button>
        </div>
      </form>
    </div>
  );
};

// Order Details Modal Component
const OrderDetailsModal = ({ order, onClose, onStatusUpdate }) => {
  // Safe order ID display
  const getOrderDisplayId = (order) => {
    if (!order.id) return 'N/A';
    const idString = String(order.id);
    return `#${idString.slice(-8)}`;
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content large">
        <div className="modal-header">
          <h3>Order Details - {getOrderDisplayId(order)}</h3>
          <button onClick={onClose} className="close-btn">×</button>
        </div>
        
        <div className="modal-body">
          <div className="order-details-grid">
            <div className="detail-section">
              <h4>Customer Information</h4>
              <div className="detail-item">
                <span className="label">Name:</span>
                <span className="value">{order.customer_name}</span>
              </div>
              <div className="detail-item">
                <span className="label">Email:</span>
                <span className="value">{order.customer_email}</span>
              </div>
              <div className="detail-item">
                <span className="label">Phone:</span>
                <span className="value">{order.customer_phone}</span>
              </div>
            </div>

            <div className="detail-section">
              <h4>Delivery Information</h4>
              <div className="detail-item">
                <span className="label">Address:</span>
                <span className="value">{order.delivery_address}</span>
              </div>
              <div className="detail-item">
                <span className="label">Region:</span>
                <span className="value">{order.region}</span>
              </div>
              <div className="detail-item">
                <span className="label">City:</span>
                <span className="value">{order.city}</span>
              </div>
            </div>

            <div className="detail-section">
              <h4>Order Information</h4>
              <div className="detail-item">
                <span className="label">Status:</span>
                <span className="value">
                  <select
                    value={order.status}
                    onChange={(e) => onStatusUpdate(order.id, e.target.value)}
                    className="status-select"
                  >
                    <option value="pending">Pending</option>
                    <option value="processing">Processing</option>
                    <option value="shipped">Shipped</option>
                    <option value="delivered">Delivered</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </span>
              </div>
              <div className="detail-item">
                <span className="label">Payment Method:</span>
                <span className="value">{order.payment_method}</span>
              </div>
              <div className="detail-item">
                <span className="label">Order Date:</span>
                <span className="value">{new Date(order.created_at).toLocaleString()}</span>
              </div>
            </div>

            {order.referrals && order.referrals.length > 0 && (
              <div className="detail-section">
                <h4>Affiliate Information</h4>
                <div className="detail-item">
                  <span className="label">Affiliate:</span>
                  <span className="value">{order.referrals[0].affiliates?.full_name}</span>
                </div>
                <div className="detail-item">
                  <span className="label">Commission:</span>
                  <span className="value">GH₵ {parseFloat(order.referrals[0].commission_amount || 0).toFixed(2)}</span>
                </div>
                <div className="detail-item">
                  <span className="label">Referral Status:</span>
                  <span className="value">{order.referrals[0].status}</span>
                </div>
              </div>
            )}
          </div>

          <div className="order-items-section">
            <h4>Order Items</h4>
            <div className="order-items-list">
              {order.items && order.items.map((item, index) => (
                <div key={index} className="order-item-detail">
                  <img src={item.image_url || '/api/placeholder/60/60'} alt={item.name} />
                  <div className="item-info">
                    <h5>{item.name}</h5>
                    <p>Quantity: {item.quantity}</p>
                    <p>Price: GH₵ {parseFloat(item.price || 0).toFixed(2)}</p>
                  </div>
                  <div className="item-total">
                    GH₵ {(item.price * item.quantity).toFixed(2)}
                  </div>
                </div>
              ))}
            </div>
            
            <div className="order-total">
              <strong>Total: GH₵ {parseFloat(order.total_amount || 0).toFixed(2)}</strong>
            </div>
          </div>

          {order.payment_proof_url && (
            <div className="payment-proof-section">
              <h4>Payment Proof</h4>
              <a href={order.payment_proof_url} target="_blank" rel="noopener noreferrer">
                <img src={order.payment_proof_url} alt="Payment proof" className="payment-proof-image" />
              </a>
            </div>
          )}
        </div>
        
        <div className="modal-actions">
          <button onClick={onClose} className="btn btn-secondary">
            Close
          </button>
        </div>
      </div>
    </div>
  );
};






// Order Management Component - FIXED VERSION
const AdminOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showOrderDetails, setShowOrderDetails] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [orderToCancel, setOrderToCancel] = useState(null);

  const orderStatuses = [
    'pending',
    'processing', 
    'shipped',
    'delivered',
    'completed',
    'cancelled'
  ];

  const statusColors = {
    pending: 'orange',
    processing: 'blue',
    shipped: 'purple',
    delivered: 'green',
    completed: 'green',
    cancelled: 'red'
  };

  useEffect(() => {
    loadOrders();
  }, []);

  // FIXED: Load orders with proper error handling for referrals
  const loadOrders = async () => {
    try {
      setLoading(true);
      console.log('🔍 Loading orders...');

      // First, load orders without referrals to test basic connection
      const { data: ordersData, error: ordersError } = await supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false });

      if (ordersError) {
        console.error('❌ Error loading orders:', ordersError);
        throw ordersError;
      }

      console.log(`✅ Loaded ${ordersData?.length || 0} orders`);

      // If we have orders, try to load referrals separately
      if (ordersData && ordersData.length > 0) {
        console.log('🔍 Attempting to load referrals...');
        
        // Try to load all referrals at once to avoid multiple requests
        const { data: allReferrals, error: referralsError } = await supabase
          .from('referrals')
          .select(`
            *,
            affiliates (
              id,
              full_name,
              affiliate_code
            )
          `);

        if (referralsError) {
          console.warn('⚠️ Could not load referrals with join:', referralsError);
          // Fallback: load orders without referrals
          setOrders(ordersData);
        } else {
          console.log(`✅ Loaded ${allReferrals?.length || 0} referrals`);
          
          // Combine orders with their referrals
          const ordersWithReferrals = ordersData.map(order => ({
            ...order,
            referrals: allReferrals?.filter(ref => ref.order_id === order.id) || []
          }));

          setOrders(ordersWithReferrals);
        }
      } else {
        setOrders(ordersData || []);
      }

    } catch (error) {
      console.error('💥 Error loading orders:', error);
      // Final fallback: load just orders without referrals
      try {
        const { data: simpleOrders, error: simpleError } = await supabase
          .from('orders')
          .select('*')
          .order('created_at', { ascending: false });

        if (!simpleError) {
          setOrders(simpleOrders || []);
        }
      } catch (fallbackError) {
        console.error('💥 Fallback also failed:', fallbackError);
        setOrders([]);
      }
    } finally {
      setLoading(false);
    }
  };

  // ALTERNATIVE: Safe individual referral loading (if bulk fails)
  const loadOrdersWithIndividualReferrals = async () => {
    try {
      setLoading(true);
      
      // Load orders first
      const { data: ordersData, error: ordersError } = await supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false });

      if (ordersError) throw ordersError;

      // Load referrals for each order individually with error handling
      const ordersWithReferrals = await Promise.all(
        ordersData.map(async (order) => {
          try {
            // Use a simpler query to avoid 406 errors
            const { data: referralsData, error: refError } = await supabase
              .from('referrals')
              .select('*')
              .eq('order_id', order.id);

            if (refError) {
              console.warn(`⚠️ Error loading referrals for order ${order.id}:`, refError);
              return { ...order, referrals: [] };
            }

            // If we have referrals, load affiliate data separately
            if (referralsData && referralsData.length > 0) {
              const referralsWithAffiliates = await Promise.all(
                referralsData.map(async (referral) => {
                  try {
                    const { data: affiliate, error: affError } = await supabase
                      .from('affiliates')
                      .select('full_name, affiliate_code')
                      .eq('id', referral.affiliate_id)
                      .single();

                    if (affError) {
                      console.warn(`⚠️ Error loading affiliate for referral ${referral.id}:`, affError);
                      return { ...referral, affiliates: null };
                    }

                    return { ...referral, affiliates: affiliate };
                  } catch (error) {
                    console.error(`❌ Error processing affiliate for referral ${referral.id}:`, error);
                    return { ...referral, affiliates: null };
                  }
                })
              );

              return { ...order, referrals: referralsWithAffiliates };
            }

            return { ...order, referrals: referralsData || [] };
          } catch (error) {
            console.error(`❌ Error processing order ${order.id}:`, error);
            return { ...order, referrals: [] };
          }
        })
      );

      setOrders(ordersWithReferrals);
    } catch (error) {
      console.error('💥 Error loading orders with individual referrals:', error);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  // FIXED: Update order status with commission handling
  const updateOrderStatus = async (orderId, newStatus) => {
    try {
      console.log(`🔄 Updating order ${orderId} to ${newStatus}`);
      
      const { error } = await supabase
        .from('orders')
        .update({ 
          status: newStatus,
          updated_at: new Date().toISOString()
        })
        .eq('id', orderId);

      if (error) throw error;

      // Handle commission payments when order is completed
      if (newStatus === 'completed') {
        await handleOrderCompletion(orderId);
      }

      // Handle commission reversal when order is cancelled
      if (newStatus === 'cancelled') {
        await handleOrderCancellation(orderId);
      }

      // Reload orders to reflect changes
      await loadOrders();
      
      console.log(`✅ Order ${orderId} updated to ${newStatus}`);
    } catch (error) {
      console.error('❌ Error updating order status:', error);
      alert('Error updating order status: ' + error.message);
    }
  };

  // FIXED: Handle order completion and commission payment
  const handleOrderCompletion = async (orderId) => {
    try {
      // Find the order to get referrals
      const order = orders.find(o => o.id === orderId);
      if (!order || !order.referrals || order.referrals.length === 0) {
        console.log('ℹ️ No referrals found for this order');
        return;
      }

      const referral = order.referrals[0];
      
      // Check if commission was already processed
      if (referral.commission_paid) {
        console.log('ℹ️ Commission already paid for this referral');
        return;
      }

      console.log(`💰 Processing commission for referral ${referral.id}`);
      
      // Update referral status to mark as paid
      const { error: referralError } = await supabase
        .from('referrals')
        .update({
          status: 'paid',
          commission_paid: true,
          commission_paid_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('id', referral.id);

      if (referralError) throw referralError;

      // Update affiliate's total commission
      const { data: affiliate, error: affiliateError } = await supabase
        .from('affiliates')
        .select('total_commission, total_referrals')
        .eq('id', referral.affiliate_id)
        .single();

      if (affiliateError) throw affiliateError;

      const newTotalCommission = parseFloat(affiliate.total_commission || 0) + parseFloat(referral.commission_amount || 0);
      const newTotalReferrals = (affiliate.total_referrals || 0) + 1;

      const { error: updateError } = await supabase
        .from('affiliates')
        .update({
          total_commission: newTotalCommission,
          total_referrals: newTotalReferrals,
          updated_at: new Date().toISOString()
        })
        .eq('id', referral.affiliate_id);

      if (updateError) throw updateError;

      console.log(`✅ Commission processed for affiliate ${referral.affiliate_id}`);
    } catch (error) {
      console.error('❌ Error processing commission:', error);
      // Don't throw here - we don't want to block order status update
    }
  };

  // FIXED: Handle order cancellation and commission reversal
  const handleOrderCancellation = async (orderId) => {
    try {
      const order = orders.find(o => o.id === orderId);
      if (!order || !order.referrals || order.referrals.length === 0) return;

      const referral = order.referrals[0];
      
      // Check if commission was already paid and needs reversal
      if (referral.commission_paid && !referral.commission_reversed) {
        console.log(`🔄 Reversing commission for referral ${referral.id}`);
        
        const { error: reversalError } = await supabase
          .from('referrals')
          .update({
            commission_reversed: true,
            commission_reversed_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          })
          .eq('id', referral.id);

        if (reversalError) throw reversalError;

        // Reverse the affiliate commission
        const { data: affiliate, error: affiliateError } = await supabase
          .from('affiliates')
          .select('total_commission')
          .eq('id', referral.affiliate_id)
          .single();

        if (affiliateError) throw affiliateError;

        const newTotalCommission = Math.max(0, parseFloat(affiliate.total_commission || 0) - parseFloat(referral.commission_amount || 0));

        const { error: updateError } = await supabase
          .from('affiliates')
          .update({
            total_commission: newTotalCommission,
            updated_at: new Date().toISOString()
          })
          .eq('id', referral.affiliate_id);

        if (updateError) throw updateError;

        console.log(`✅ Commission reversed for affiliate ${referral.affiliate_id}`);
      }
    } catch (error) {
      console.error('❌ Error reversing commission:', error);
      // Don't throw here - we don't want to block order cancellation
    }
  };

  // FIXED: Safe status badge with fallbacks
  const getStatusBadge = (status) => {
    const color = statusColors[status] || 'gray';
    const label = status ? status.charAt(0).toUpperCase() + status.slice(1) : 'Unknown';
    
    return (
      <span className={`status-badge ${color}`}>
        {label}
      </span>
    );
  };

  // FIXED: Safe referral status badge
  const getReferralStatusBadge = (referrals) => {
    if (!referrals || referrals.length === 0) return null;
    
    const ref = referrals[0];
    if (!ref.status) return null;
    
    const statusConfig = {
      pending: { color: 'orange', label: 'Pending', icon: '⏳' },
      approved: { color: 'green', label: 'Approved', icon: '✅' },
      paid: { color: 'blue', label: 'Paid', icon: '💰' },
      cancelled: { color: 'red', label: 'Cancelled', icon: '❌' }
    };
    
    const config = statusConfig[ref.status] || { color: 'gray', label: ref.status, icon: '❓' };
    
    return (
      <span className={`status-badge small ${config.color}`}>
        {config.icon} {config.label}
      </span>
    );
  };

  // FIXED: Safe affiliate info with fallbacks
  const getAffiliateInfo = (referrals) => {
    if (!referrals || referrals.length === 0) {
      return { name: null, code: null };
    }
    
    const ref = referrals[0];
    return {
      name: ref.affiliates?.full_name || 'Unknown Affiliate',
      code: ref.affiliates?.affiliate_code || 'N/A'
    };
  };

  // FIXED: Safe commission amount
  const getCommissionAmount = (referrals) => {
    if (!referrals || referrals.length === 0) return 0;
    return parseFloat(referrals[0].commission_amount || 0);
  };

  // FIXED: Safe order ID display
  const getOrderDisplayId = (order) => {
    return order.id ? `#${order.id}` : 'Unknown';
  };

  // FIXED: Filter orders with safe access
  const filteredOrders = orders.filter(order => {
    const matchesSearch = 
      order.customer_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.customer_email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (order.id && String(order.id).includes(searchTerm));

    const matchesStatus = statusFilter === 'all' || order.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // View order details
  const viewOrderDetails = (order) => {
    setSelectedOrder(order);
    setShowOrderDetails(true);
  };

  // Close order details
  const closeOrderDetails = () => {
    setShowOrderDetails(false);
    setSelectedOrder(null);
  };

  // Handle cancel order
  const handleCancelOrder = (order) => {
    setOrderToCancel(order);
    setShowCancelModal(true);
  };

  // Confirm cancel order
  const confirmCancelOrder = async () => {
    if (orderToCancel) {
      await updateOrderStatus(orderToCancel.id, 'cancelled');
    }
    setShowCancelModal(false);
    setOrderToCancel(null);
  };

  // Cancel the cancellation
  const cancelCancelOrder = () => {
    setShowCancelModal(false);
    setOrderToCancel(null);
  };

  // Get next status for progression
  const getNextStatus = (currentStatus) => {
    const statusFlow = {
      'pending': 'processing',
      'processing': 'shipped', 
      'shipped': 'delivered',
      'delivered': 'completed'
    };
    return statusFlow[currentStatus];
  };

  // Check if order can be cancelled
  const canCancelOrder = (order) => {
    return !['cancelled', 'completed', 'delivered'].includes(order.status);
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Loading orders...</p>
      </div>
    );
  }

  return (
    <div className="admin-orders">
      <div className="admin-header">
        <h1>Order Management</h1>
        <div className="order-stats">
          <span>Total: {orders.length}</span>
          <span>Pending: {orders.filter(o => o.status === 'pending').length}</span>
          <span>Processing: {orders.filter(o => o.status === 'processing').length}</span>
          <span>Completed: {orders.filter(o => o.status === 'completed').length}</span>
          <span>Cancelled: {orders.filter(o => o.status === 'cancelled').length}</span>
        </div>
      </div>

      <div className="admin-controls">
        <div className="search-box">
          <input
            type="text"
            placeholder="Search by customer name, email, or order ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>
        
        <div className="filter-group">
          <select 
            value={statusFilter} 
            onChange={(e) => setStatusFilter(e.target.value)}
            className="filter-select"
          >
            <option value="all">All Status</option>
            {orderStatuses.map(status => (
              <option key={status} value={status}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </option>
            ))}
          </select>
          
          <button 
            onClick={loadOrders}
            className="btn btn-secondary"
            title="Refresh orders"
          >
            Refresh
          </button>
        </div>
      </div>

      <div className="admin-table-container">
        {filteredOrders.length > 0 ? (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Date</th>
                <th>Affiliate</th>
                <th>Commission</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map((order) => {
                const affiliateInfo = getAffiliateInfo(order.referrals);
                const commissionAmount = getCommissionAmount(order.referrals);
                
                return (
                  <tr key={order.id}>
                    <td>
                      <div 
                        className="order-id clickable" 
                        onClick={() => viewOrderDetails(order)}
                        title="View order details"
                      >
                        {getOrderDisplayId(order)}
                      </div>
                    </td>
                    <td>
                      <div className="customer-info">
                        <div className="name">{order.customer_name || 'Unknown'}</div>
                        <div className="email">{order.customer_email || 'No email'}</div>
                        {order.customer_phone && (
                          <div className="phone">{order.customer_phone}</div>
                        )}
                      </div>
                    </td>
                    <td>
                      <div className="amount">
                        GH₵ {parseFloat(order.total_amount || 0).toFixed(2)}
                      </div>
                    </td>
                    <td>
                      {getStatusBadge(order.status)}
                    </td>
                    <td>
                      <div className="date">
                        {order.created_at ? new Date(order.created_at).toLocaleDateString() : 'Unknown'}
                      </div>
                    </td>
                    <td>
                      {affiliateInfo.name ? (
                        <div className="affiliate-info">
                          <div className="name">{affiliateInfo.name}</div>
                          <small className="code">{affiliateInfo.code}</small>
                        </div>
                      ) : (
                        <span className="no-affiliate">-</span>
                      )}
                    </td>
                    <td>
                      {order.referrals && order.referrals.length > 0 ? (
                        <div className="commission-info">
                          <div className="amount">GH₵ {commissionAmount.toFixed(2)}</div>
                          {getReferralStatusBadge(order.referrals)}
                        </div>
                      ) : (
                        <span className="no-commission">-</span>
                      )}
                    </td>
                    <td>
                      <div className="action-buttons">
                        <button 
                          onClick={() => viewOrderDetails(order)}
                          className="btn-icon"
                          title="View Details"
                        >
                          👁️
                        </button>
                        
                        {order.status !== 'cancelled' && order.status !== 'completed' && (
                          <select
                            value={order.status}
                            onChange={(e) => updateOrderStatus(order.id, e.target.value)}
                            className="status-select"
                          >
                            {orderStatuses.map(status => (
                              <option key={status} value={status}>
                                {status.charAt(0).toUpperCase() + status.slice(1)}
                              </option>
                            ))}
                          </select>
                        )}
                        
                        {getNextStatus(order.status) && (
                          <button
                            onClick={() => updateOrderStatus(order.id, getNextStatus(order.status))}
                            className="btn btn-small btn-primary"
                            title={`Mark as ${getNextStatus(order.status)}`}
                          >
                            Next
                          </button>
                        )}
                        
                        {order.status === 'delivered' && (
                          <button
                            onClick={() => updateOrderStatus(order.id, 'completed')}
                            className="btn btn-small btn-success"
                            title="Complete Order & Pay Commission"
                          >
                            Complete
                          </button>
                        )}
                        
                        {canCancelOrder(order) && (
                          <button
                            onClick={() => handleCancelOrder(order)}
                            className="btn btn-small btn-danger"
                            title="Cancel Order"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <div className="no-data">
            <div className="no-data-icon">📦</div>
            <p>No orders found matching your criteria</p>
            <button 
              onClick={loadOrders}
              className="btn btn-primary"
            >
              Refresh Orders
            </button>
          </div>
        )}
      </div>

      {/* Order Details Modal */}
      {showOrderDetails && selectedOrder && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2>Order Details {getOrderDisplayId(selectedOrder)}</h2>
              <button onClick={closeOrderDetails} className="btn-close">×</button>
            </div>
            <div className="modal-body">
              {/* Add your order details content here */}
              <p>Order details implementation...</p>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Confirmation Modal */}
      {showCancelModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2>Cancel Order</h2>
              <button onClick={cancelCancelOrder} className="btn-close">×</button>
            </div>
            <div className="modal-body">
              <p>
                Are you sure you want to cancel order {orderToCancel ? getOrderDisplayId(orderToCancel) : ''}? 
                This action cannot be undone and will cancel any associated affiliate commissions.
              </p>
            </div>
            <div className="modal-footer">
              <button onClick={cancelCancelOrder} className="btn btn-secondary">
                Keep Order
              </button>
              <button onClick={confirmCancelOrder} className="btn btn-danger">
                Cancel Order
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};



// Admin Dashboard Component
const AdminDashboard = () => {
  const [stats, setStats] = useState({
    totalProducts: 0,
    totalOrders: 0,
    totalRevenue: 0,
    pendingOrders: 0,
    totalAffiliates: 0,
    activeAffiliates: 0,
    cancelledOrders: 0,
    totalUsers: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      setLoading(true);
      
      // Total products
      const { count: productCount, error: productError } = await supabase
        .from('products')
        .select('*', { count: 'exact', head: true });

      if (productError) console.error('Error loading products:', productError);

      // Orders data
      const { data: orders, error: ordersError } = await supabase
        .from('orders')
        .select('*');

      if (ordersError) console.error('Error loading orders:', ordersError);

      // Affiliates data
      const { data: affiliates, error: affiliatesError } = await supabase
        .from('affiliates')
        .select('*');

      if (affiliatesError) console.error('Error loading affiliates:', affiliatesError);

      // Get user count - FIXED: Use orders and affiliates to estimate user count
      let totalUsers = 0;
      try {
        // Try to get unique customers from orders
        if (orders && orders.length > 0) {
          const uniqueEmails = new Set(orders.map(order => order.customer_email));
          totalUsers = uniqueEmails.size;
        }
        
        // Also count affiliates as they are users too
        if (affiliates && affiliates.length > 0) {
          const affiliateEmails = new Set();
          // If you have user emails in affiliates, add them
          totalUsers = Math.max(totalUsers, affiliates.length);
        }
      } catch (userError) {
        console.error('Error calculating user count:', userError);
        // Fallback: use orders count as rough estimate
        totalUsers = orders ? Math.floor(orders.length * 1.5) : 0;
      }

      const totalOrders = orders ? orders.length : 0;
      const totalRevenue = orders ? orders.reduce((sum, order) => sum + parseFloat(order.total_amount || 0), 0) : 0;
      const pendingOrders = orders ? orders.filter(order => order.status === 'pending').length : 0;
      const cancelledOrders = orders ? orders.filter(order => order.status === 'cancelled').length : 0;
      const totalAffiliates = affiliates ? affiliates.length : 0;
      const activeAffiliates = affiliates ? affiliates.filter(a => a.is_active).length : 0;

      setStats({
        totalProducts: productCount || 0,
        totalOrders,
        totalRevenue,
        pendingOrders,
        cancelledOrders,
        totalAffiliates,
        activeAffiliates,
        totalUsers
      });

    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="container">
        <div className="loading-admin">
          <div className="loading-spinner"></div>
          <p>Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
  <div>
  <h1>Admin Dashboard</h1>
  
  <div className="admin-stats-grid">
    <div className="stat-card">
      <div className="stat-icon">
        <Package size={24} />
      </div>
      <div className="stat-info">
        <h3>Total Products</h3>
        <span className="stat-number">{stats.totalProducts}</span>
      </div>
    </div>
    
    <div className="stat-card">
      <div className="stat-icon">
        <ShoppingCart size={24} />
      </div>
      <div className="stat-info">
        <h3>Total Orders</h3>
        <span className="stat-number">{stats.totalOrders}</span>
      </div>
    </div>
    
    <div className="stat-card">
      <div className="stat-icon">
        <DollarSign size={24} />
      </div>
      <div className="stat-info">
        <h3>Total Revenue</h3>
        <span className="stat-number">GH₵ {stats.totalRevenue.toFixed(2)}</span>
      </div>
    </div>
    
    <div className="stat-card">
      <div className="stat-icon">
        <Truck size={24} />
      </div>
      <div className="stat-info">
        <h3>Pending Orders</h3>
        <span className="stat-number">{stats.pendingOrders}</span>
      </div>
    </div>

    <div className="stat-card">
      <div className="stat-icon">
        <X size={24} />
      </div>
      <div className="stat-info">
        <h3>Cancelled Orders</h3>
        <span className="stat-number">{stats.cancelledOrders}</span>
      </div>
    </div>

    <div className="stat-card">
      <div className="stat-icon">
        <Users size={24} />
      </div>
      <div className="stat-info">
        <h3>Total Affiliates</h3>
        <span className="stat-number">{stats.totalAffiliates}</span>
      </div>
    </div>

    <div className="stat-card">
      <div className="stat-icon">
        <Users size={24} />
      </div>
      <div className="stat-info">
        <h3>Total Customers</h3>
        <span className="stat-number">{stats.totalUsers}</span>
      </div>
    </div>
  </div>

  <div className="admin-actions">
    <Link to="/admin/products" className="admin-action-card">
      <Package size={32} />
      <h3>Manage Products</h3>
      <p>Add, edit, or remove products</p>
    </Link>
    
    <Link to="/admin/orders" className="admin-action-card">
      <ShoppingCart size={32} />
      <h3>Manage Orders</h3>
      <p>Process and track orders</p>
    </Link>
    
    <Link to="/admin/affiliates" className="admin-action-card">
      <Users size={32} />
      <h3>Manage Affiliates</h3>
      <p>Track commissions and referrals</p>
    </Link>
    
    <Link to="/admin/users" className="admin-action-card">
      <Users size={32} />
      <h3>View Customers</h3>
      <p>View customer information</p>
    </Link>
    
    <Link to="/admin/banner" className="admin-action-card">
      <Image size={32} />
      <h3>Manage Banner</h3>
      <p>Update homepage banner</p>
    </Link>

    {/* CORRECTED: Use admin-action-card instead of admin-nav-link */}
    <Link to="/admin/stock" className="admin-action-card">
      <TrendingUp size={32} />
      <h3>Stock Management</h3>
      <p>Manage inventory and stock levels</p>
    </Link>
  </div>
</div>
  );
};


const AdminProducts = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [productToDelete, setProductToDelete] = useState(null);
  const [view, setView] = useState('list');
  const [editingProduct, setEditingProduct] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setProducts(data || []);
    } catch (error) {
      console.error('Error loading products:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateProduct = () => {
    setEditingProduct(null);
    setView('create');
  };

  const handleEditProduct = (product) => {
    setEditingProduct(product);
    setView('edit');
  };

  const handleSaveProduct = () => {
    setView('list');
    setSuccessMessage(`Product ${editingProduct ? 'updated' : 'created'} successfully!`);
    loadProducts();
  };

  const handleCancelEdit = () => {
    setView('list');
    setEditingProduct(null);
  };

  const handleDeleteClick = (productId, productName) => {
    setProductToDelete({ id: productId, name: productName });
    setShowDeleteModal(true);
  };

  const handleDeleteConfirm = async () => {
    if (!productToDelete) return;

    try {
      const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', productToDelete.id);

      if (error) throw error;
      
      loadProducts();
      setShowDeleteModal(false);
      setProductToDelete(null);
      setSuccessMessage(`Product "${productToDelete.name}" deleted successfully`);
    } catch (error) {
      console.error('Error deleting product:', error);
      setSuccessMessage('Error deleting product');
    }
  };

  const handleDeleteCancel = () => {
    setShowDeleteModal(false);
    setProductToDelete(null);
  };

  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => {
        setSuccessMessage('');
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [successMessage]);

  if (view === 'create' || view === 'edit') {
    return (
      <ProductForm
        product={editingProduct}
        onSave={handleSaveProduct}
        onCancel={handleCancelEdit}
      />
    );
  }

  if (loading) return <div className="loading">Loading products...</div>;

  return (
    <div>
      <div className="admin-header">
        <h1>Manage Products</h1>
        <button onClick={handleCreateProduct} className="btn">
          <Plus size={20} />
          Add New Product
        </button>
      </div>

      {successMessage && (
        <div className="success-message-banner">
          {successMessage}
        </div>
      )}

      <div className="products-summary">
        <p>Total Products: <strong>{products.length}</strong></p>
        <p>Featured Products: <strong>{products.filter(p => p.featured).length}</strong></p>
      </div>

      <div className="admin-products-list">
        {products.map(product => (
          <div key={product.id} className="admin-product-card">
            <div className="product-image">
              <img 
                src={product.image_url || '/api/placeholder/100/100'} 
                alt={product.name}
                onError={(e) => {
                  e.target.src = '/api/placeholder/100/100';
                }}
              />
              {product.featured && <span className="featured-badge">Featured</span>}
              {product.images && product.images.length > 1 && (
                <span className="images-badge">{product.images.length} images</span>
              )}
            </div>
            
            <div className="product-details">
              <h3>{product.name}</h3>
              <p className="product-price">GH₵ {parseFloat(product.price || 0).toFixed(2)}</p>
              <p className="product-category">{product.category}</p>
              <p className="product-stock">Stock: {product.stock_quantity}</p>
              <p className="product-desc">{product.short_description}</p>
            </div>
            
            <div className="product-actions">
              <button 
                onClick={() => handleEditProduct(product)}
                className="btn btn-small"
              >
                <Edit size={16} />
                Edit
              </button>
              <button 
                onClick={() => handleDeleteClick(product.id, product.name)}
                className="btn btn-small btn-danger"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {products.length === 0 && (
        <div className="empty-state">
          <Package size={48} />
          <h3>No Products Found</h3>
          <p>Get started by adding your first product.</p>
          <button onClick={handleCreateProduct} className="btn">
            <Plus size={20} />
            Add First Product
          </button>
        </div>
      )}

      <ConfirmationModal
        isOpen={showDeleteModal}
        onClose={handleDeleteCancel}
        onConfirm={handleDeleteConfirm}
        title="Delete Product"
        message={`Are you sure you want to delete "${productToDelete ? productToDelete.name : ''}"? This action cannot be undone.`}
      />
    </div>
  );
};

const AdminBanner = () => {
  const [banners, setBanners] = useState([]);
  const [currentBanner, setCurrentBanner] = useState({
    id: null,
    title: '',
    description: '',
    images: [],
    imageMethod: 'upload'
  });
  const [imageUrls, setImageUrls] = useState(['']);
  const [saving, setSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [view, setView] = useState('list'); // 'list', 'create', 'edit'

  useEffect(() => {
    loadBanners();
  }, []);

  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => {
        setSuccessMessage('');
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [successMessage]);

  const loadBanners = async () => {
    try {
      const { data, error } = await supabase
        .from('banners')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setBanners(data || []);
    } catch (error) {
      console.error('Error loading banners:', error);
      setSuccessMessage('Error loading banners');
    }
  };

  const handleCreateNew = () => {
    setCurrentBanner({
      id: null,
      title: '',
      description: '',
      images: [],
      imageMethod: 'upload'
    });
    setImageUrls(['']);
    setView('create');
  };

  const handleEditBanner = (banner) => {
    const images = banner.images || (banner.image_url ? [banner.image_url] : []);
    
    setCurrentBanner({
      id: banner.id,
      title: banner.title || '',
      description: banner.description || '',
      images: images,
      imageMethod: images.length > 0 ? 'url' : 'upload'
    });
    
    if (images.length > 0) {
      setImageUrls([...images, '']);
    } else {
      setImageUrls(['']);
    }
    
    setView('edit');
  };

  const handleCancel = () => {
    setView('list');
    setCurrentBanner({
      id: null,
      title: '',
      description: '',
      images: [],
      imageMethod: 'upload'
    });
    setImageUrls(['']);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      let finalImages = [];

      if (currentBanner.imageMethod === 'upload' && currentBanner.images.length > 0) {
        // Handle multiple file uploads
        for (const image of currentBanner.images) {
          if (image instanceof File) {
            const fileExt = image.name.split('.').pop();
            const fileName = `banners/${Date.now()}-${Math.random().toString(36).substr(2, 9)}.${fileExt}`;
            
            const { error: uploadError } = await supabase.storage
              .from('deetech-files')
              .upload(fileName, image);

            if (uploadError) throw uploadError;

            const { data: urlData } = supabase.storage
              .from('deetech-files')
              .getPublicUrl(fileName);

            finalImages.push(urlData.publicUrl);
          } else if (typeof image === 'string') {
            // Keep existing URLs
            finalImages.push(image);
          }
        }
      } else if (currentBanner.imageMethod === 'url') {
        // Handle multiple URLs
        const validUrls = imageUrls.filter(url => url && url.trim() !== '');
        for (const url of validUrls) {
          // Validate URL format
          try {
            new URL(url.trim());
            finalImages.push(url.trim());
          } catch (error) {
            throw new Error(`Please enter a valid URL: ${url}`);
          }
        }
      }

      const bannerData = {
        title: currentBanner.title,
        description: currentBanner.description,
        images: finalImages,
        image_url: finalImages[0] || '', // Keep for backward compatibility
        updated_at: new Date().toISOString()
      };

      let error;

      if (currentBanner.id) {
        // Update existing banner
        const { error: updateError } = await supabase
          .from('banners')
          .update(bannerData)
          .eq('id', currentBanner.id);
        error = updateError;
      } else {
        // Create new banner
        const { error: insertError } = await supabase
          .from('banners')
          .insert([{
            ...bannerData,
            created_at: new Date().toISOString()
          }]);
        error = insertError;
      }

      if (error) throw error;
      
      setSuccessMessage(`Banner ${currentBanner.id ? 'updated' : 'created'} successfully with ${finalImages.length} images!`);
      setView('list');
      loadBanners();
      
    } catch (error) {
      console.error('Error saving banner:', error);
      setSuccessMessage(error.message || 'Error saving banner');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteBanner = async (bannerId) => {
    if (!window.confirm('Are you sure you want to delete this banner?')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('banners')
        .delete()
        .eq('id', bannerId);

      if (error) throw error;
      
      setSuccessMessage('Banner deleted successfully!');
      loadBanners();
    } catch (error) {
      console.error('Error deleting banner:', error);
      setSuccessMessage('Error deleting banner');
    }
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length > 0) {
      setCurrentBanner(prev => ({ 
        ...prev, 
        images: [...prev.images, ...files] 
      }));
    }
  };

  const removeUploadedImage = (index) => {
    setCurrentBanner(prev => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index)
    }));
  };

  const handleImageMethodChange = (method) => {
    setCurrentBanner(prev => ({ 
      ...prev, 
      imageMethod: method,
      images: method === 'upload' ? [] : imageUrls.filter(url => url.trim() !== '')
    }));
  };

  const handleUrlChange = (index, value) => {
    const newImageUrls = [...imageUrls];
    newImageUrls[index] = value;
    setImageUrls(newImageUrls);
    
    // Update banner images with valid URLs
    const validUrls = newImageUrls.filter(url => url && url.trim() !== '');
    setCurrentBanner(prev => ({ ...prev, images: validUrls }));
  };

  const addUrlField = () => {
    setImageUrls([...imageUrls, '']);
  };

  const removeUrlField = (index) => {
    if (imageUrls.length > 1) {
      const newImageUrls = imageUrls.filter((_, i) => i !== index);
      setImageUrls(newImageUrls);
      
      // Update banner images
      const validUrls = newImageUrls.filter(url => url && url.trim() !== '');
      setCurrentBanner(prev => ({ ...prev, images: validUrls }));
    }
  };

  const clearAllUrls = () => {
    setImageUrls(['']);
    setCurrentBanner(prev => ({ ...prev, images: [] }));
  };

  const getImagePreviews = () => {
    if (currentBanner.imageMethod === 'upload') {
      return currentBanner.images.map(image => 
        image instanceof File ? URL.createObjectURL(image) : image
      );
    } else {
      return currentBanner.images.filter(url => url && url.trim() !== '');
    }
  };

  const previewImages = getImagePreviews();

  if (view === 'create' || view === 'edit') {
    return (
      <div>
        <div className="form-header">
          <button onClick={handleCancel} className="btn btn-secondary">
            <ArrowLeft size={20} />
            Back to Banners
          </button>
          <h1>{currentBanner.id ? 'Edit Banner' : 'Create New Banner'}</h1>
        </div>

        {successMessage && (
          <div className={`message-banner ${successMessage.includes('Error') ? 'error' : 'success'}`}>
            {successMessage}
          </div>
        )}
        
        <form onSubmit={handleSave} className="banner-form">
          <div className="form-group">
            <label>Banner Title</label>
            <input
              type="text"
              value={currentBanner.title}
              onChange={(e) => setCurrentBanner(prev => ({ ...prev, title: e.target.value }))}
              placeholder="Enter banner title"
              required
            />
          </div>

          <div className="form-group">
            <label>Banner Description</label>
            <input
              type="text"
              value={currentBanner.description}
              onChange={(e) => setCurrentBanner(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Enter banner description"
              required
            />
          </div>

          <div className="form-group">
            <label>Image Method</label>
            <div className="image-method-selection">
              <label className="method-option">
                <input
                  type="radio"
                  name="imageMethod"
                  value="upload"
                  checked={currentBanner.imageMethod === 'upload'}
                  onChange={() => handleImageMethodChange('upload')}
                />
                <div className="method-content">
                  <Upload size={20} />
                  <span>Upload Images</span>
                  <small>Upload multiple images from your device</small>
                </div>
              </label>
              
              <label className="method-option">
                <input
                  type="radio"
                  name="imageMethod"
                  value="url"
                  checked={currentBanner.imageMethod === 'url'}
                  onChange={() => handleImageMethodChange('url')}
                />
                <div className="method-content">
                  <LinkIcon size={20} />
                  <span>Direct URLs</span>
                  <small>Use multiple image URLs</small>
                </div>
              </label>
            </div>
          </div>

          {currentBanner.imageMethod === 'upload' && (
            <div className="form-group">
              <label>Upload Banner Images ({currentBanner.images.length} selected)</label>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageChange}
              />
              <small>Supported formats: JPG, PNG, WebP. Max 10 images, 5MB each</small>
              
              {currentBanner.images.length > 0 && (
                <div className="uploaded-images-list">
                  <h4>Selected Images:</h4>
                  {currentBanner.images.map((image, index) => (
                    <div key={index} className="uploaded-image-item">
                      <span>{image.name || 'Image ' + (index + 1)}</span>
                      <button
                        type="button"
                        onClick={() => removeUploadedImage(index)}
                        className="btn btn-small btn-danger"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {currentBanner.imageMethod === 'url' && (
            <div className="form-group">
              <label>Image URLs ({imageUrls.filter(url => url.trim() !== '').length} images)</label>
              
              <div className="urls-section">
                {imageUrls.map((url, index) => (
                  <div key={index} className="url-input-group">
                    <input
                      type="url"
                      value={url}
                      onChange={(e) => handleUrlChange(index, e.target.value)}
                      placeholder="https://example.com/image.jpg"
                      className="url-input"
                    />
                    {imageUrls.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeUrlField(index)}
                        className="btn btn-small btn-danger"
                        title="Remove this URL"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                ))}
                
                <div className="url-actions">
                  <button
                    type="button"
                    onClick={addUrlField}
                    className="btn btn-secondary btn-small"
                  >
                    <Plus size={14} />
                    Add Another URL
                  </button>
                  
                  {imageUrls.length > 1 && (
                    <button
                      type="button"
                      onClick={clearAllUrls}
                      className="btn btn-danger btn-small"
                    >
                      Clear All URLs
                    </button>
                  )}
                </div>
              </div>
              
              <small>Enter direct URLs to your images (Supabase storage or any image hosting service)</small>
            </div>
          )}

          {previewImages.length > 0 && (
            <div className="form-group">
              <label>Preview ({previewImages.length} images)</label>
              <div className="images-preview-grid">
                {previewImages.map((preview, index) => (
                  <div key={index} className="image-preview-item">
                    <img 
                      src={preview} 
                      alt={`Banner preview ${index + 1}`}
                      onError={(e) => {
                        e.target.style.display = 'none';
                        console.error('Failed to load image preview');
                      }}
                    />
                    <div className="image-number">{index + 1}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="form-actions">
            <button type="button" onClick={handleCancel} className="btn btn-secondary">
              Cancel
            </button>
            <button 
              type="submit" 
              className="btn" 
              disabled={saving || currentBanner.images.length === 0}
            >
              {saving ? 'Saving...' : (currentBanner.id ? 'Update Banner' : 'Create Banner')}
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div>
      <div className="admin-header">
        <h1>Manage Banners</h1>
        <button onClick={handleCreateNew} className="btn">
          <Plus size={20} />
          Create New Banner
        </button>
      </div>

      {successMessage && (
        <div className={`message-banner ${successMessage.includes('Error') ? 'error' : 'success'}`}>
          {successMessage}
        </div>
      )}

      <div className="banners-list">
        {banners.length > 0 ? (
          banners.map(banner => {
            const images = banner.images || (banner.image_url ? [banner.image_url] : []);
            return (
              <div key={banner.id} className="banner-card">
                <div className="banner-preview">
                  {images.length > 0 ? (
                    <img src={images[0]} alt={banner.title} />
                  ) : (
                    <div className="no-image">No Image</div>
                  )}
                  {images.length > 1 && (
                    <div className="images-count">+{images.length - 1} more</div>
                  )}
                </div>
                <div className="banner-details">
                  <h3>{banner.title}</h3>
                  <p>{banner.description}</p>
                  <div className="banner-meta">
                    <span>{images.length} images</span>
                    <span>Updated: {new Date(banner.updated_at).toLocaleDateString()}</span>
                  </div>
                </div>
                <div className="banner-actions">
                  <button 
                    onClick={() => handleEditBanner(banner)}
                    className="btn btn-small"
                  >
                    <Edit size={16} />
                    Edit
                  </button>
                  <button 
                    onClick={() => handleDeleteBanner(banner.id)}
                    className="btn btn-small btn-danger"
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <div className="empty-state">
            <Image size={48} />
            <h3>No Banners Created</h3>
            <p>Get started by creating your first banner.</p>
            <button onClick={handleCreateNew} className="btn">
              <Plus size={20} />
              Create First Banner
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

// Stock Management Component
const StockManagement = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState('all'); // all, low, out, active, inactive
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [showStockModal, setShowStockModal] = useState(false);
  const [stockChange, setStockChange] = useState({
    type: 'restock', // restock, adjustment, return
    amount: 0,
    notes: ''
  });
  const [stockHistory, setStockHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [updatingThresholds, setUpdatingThresholds] = useState(new Set());

  useEffect(() => {
    loadProducts();
    
    // Set up real-time subscription for stock changes
    const subscription = supabase
      .channel('stock-changes')
      .on('postgres_changes', 
        { 
          event: '*', 
          schema: 'public', 
          table: 'products' 
        }, 
        (payload) => {
          console.log('Stock change detected:', payload);
          loadProducts(); // Reload products when changes occur
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const loadProducts = async () => {
    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('name');

      if (error) throw error;
      setProducts(data || []);
    } catch (error) {
      console.error('Error loading products:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadStockHistory = async (productId) => {
    try {
      const { data, error } = await supabase
        .from('stock_history')
        .select(`
          *,
          users:admin_id (email, first_name, last_name)
        `)
        .eq('product_id', productId)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      setStockHistory(data || []);
    } catch (error) {
      console.error('Error loading stock history:', error);
    }
  };

  const updateStock = async (productId, changeType, amount, notes = '') => {
    try {
      // Get current product
      const { data: product, error: productError } = await supabase
        .from('products')
        .select('stock_quantity, low_stock_threshold')
        .eq('id', productId)
        .single();

      if (productError) throw productError;

      const oldQuantity = product.stock_quantity;
      let newQuantity = oldQuantity;

      switch (changeType) {
        case 'restock':
        case 'return':
          newQuantity = oldQuantity + amount;
          break;
        case 'adjustment':
          newQuantity = amount; // Set to specific amount
          break;
        case 'purchase':
          newQuantity = oldQuantity - amount;
          break;
        default:
          throw new Error('Invalid change type');
      }

      if (newQuantity < 0) {
        alert('Cannot set stock to negative quantity');
        return;
      }

      // Update product stock
      const { error: updateError } = await supabase
        .from('products')
        .update({ 
          stock_quantity: newQuantity,
          updated_at: new Date().toISOString(),
          is_active: newQuantity > 0 // Auto-activate if stock > 0
        })
        .eq('id', productId);

      if (updateError) throw updateError;

      // Record in stock history
      const { error: historyError } = await supabase
        .from('stock_history')
        .insert([{
          product_id: productId,
          old_quantity: oldQuantity,
          new_quantity: newQuantity,
          change_amount: Math.abs(newQuantity - oldQuantity),
          change_type: changeType,
          notes: notes,
          admin_id: (await supabase.auth.getUser()).data.user?.id,
          created_at: new Date().toISOString()
        }]);

      if (historyError) throw historyError;

      // Check and update stock alerts
      await checkStockAlerts(productId, newQuantity, product.low_stock_threshold);

      alert(`Stock updated successfully! New quantity: ${newQuantity}`);
      setShowStockModal(false);
      setStockChange({ type: 'restock', amount: 0, notes: '' });
      loadProducts();

    } catch (error) {
      console.error('Error updating stock:', error);
      alert('Error updating stock: ' + error.message);
    }
  };

  const checkStockAlerts = async (productId, newQuantity, threshold = 5) => {
    try {
      const finalThreshold = threshold || 5;

      if (newQuantity <= finalThreshold) {
        // Create or update stock alert
        const { error } = await supabase
          .from('stock_alerts')
          .upsert({
            product_id: productId,
            current_stock: newQuantity,
            threshold: finalThreshold,
            is_active: true,
            notified: false,
            updated_at: new Date().toISOString()
          }, {
            onConflict: 'product_id',
            ignoreDuplicates: false
          });

        if (error) {
          console.error('Error creating/updating stock alert:', error);
          // Fallback: try insert then update
          await handleStockAlertFallback(productId, newQuantity, finalThreshold, true);
        }
      } else {
        // Deactivate alert if stock is now above threshold
        const { error } = await supabase
          .from('stock_alerts')
          .update({ 
            is_active: false,
            updated_at: new Date().toISOString()
          })
          .eq('product_id', productId);

        if (error && !error.message.includes('PGRST116')) {
          console.error('Error deactivating stock alert:', error);
        }
      }
    } catch (error) {
      console.error('Error checking stock alerts:', error);
    }
  };

  const handleStockAlertFallback = async (productId, newQuantity, threshold, isActive) => {
    try {
      // Try to insert first
      const { error: insertError } = await supabase
        .from('stock_alerts')
        .insert([{
          product_id: productId,
          current_stock: newQuantity,
          threshold: threshold,
          is_active: isActive,
          notified: false,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }]);

      if (insertError && insertError.code === '23505') { // Unique violation
        // If insert fails due to duplicate, try update
        const { error: updateError } = await supabase
          .from('stock_alerts')
          .update({
            current_stock: newQuantity,
            threshold: threshold,
            is_active: isActive,
            notified: false,
            updated_at: new Date().toISOString()
          })
          .eq('product_id', productId);

        if (updateError) {
          console.error('Error updating stock alert in fallback:', updateError);
        }
      } else if (insertError) {
        console.error('Error inserting stock alert in fallback:', insertError);
      }
    } catch (error) {
      console.error('Error in stock alert fallback:', error);
    }
  };

  const updateThreshold = async (productId, newThreshold) => {
    setUpdatingThresholds(prev => new Set(prev).add(productId));
    
    try {
      const { error } = await supabase
        .from('products')
        .update({ 
          low_stock_threshold: newThreshold,
          updated_at: new Date().toISOString()
        })
        .eq('id', productId);

      if (error) throw error;
      
      // Reload products to get updated data
      await loadProducts();
    } catch (error) {
      console.error('Error updating threshold:', error);
      alert('Error updating threshold: ' + error.message);
    } finally {
      setUpdatingThresholds(prev => {
        const newSet = new Set(prev);
        newSet.delete(productId);
        return newSet;
      });
    }
  };

  const toggleProductStatus = async (productId, currentStatus) => {
    try {
      const { error } = await supabase
        .from('products')
        .update({ 
          is_active: !currentStatus,
          updated_at: new Date().toISOString()
        })
        .eq('id', productId);

      if (error) throw error;

      loadProducts();
      alert(`Product ${!currentStatus ? 'activated' : 'deactivated'} successfully`);
    } catch (error) {
      console.error('Error toggling product status:', error);
      alert('Error updating product status: ' + error.message);
    }
  };

  const openStockModal = (product, changeType = 'restock') => {
    setSelectedProduct(product);
    setStockChange({
      type: changeType,
      amount: changeType === 'adjustment' ? product.stock_quantity : 0,
      notes: ''
    });
    setShowStockModal(true);
  };

  const viewStockHistory = (product) => {
    setSelectedProduct(product);
    setShowHistory(true);
    loadStockHistory(product.id);
  };

  const handleImageError = (e) => {
    // Hide the broken image and show a fallback
    e.target.style.display = 'none';
  };

  const getImageUrl = (imageUrl) => {
    if (!imageUrl || imageUrl === '' || imageUrl === '""') {
      return null;
    }
    return imageUrl;
  };

  const filteredProducts = products.filter(product => {
    const matchesSearch = 
      product.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.category?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesFilter = 
      filter === 'all' ? true :
      filter === 'low' ? (product.stock_quantity <= (product.low_stock_threshold || 5) && product.stock_quantity > 0) :
      filter === 'out' ? product.stock_quantity === 0 :
      filter === 'active' ? product.is_active :
      filter === 'inactive' ? !product.is_active : true;

    return matchesSearch && matchesFilter;
  });

  const getStockStatus = (product) => {
    if (product.stock_quantity === 0) {
      return { text: 'Out of Stock', color: 'red', icon: '❌' };
    } else if (product.stock_quantity <= (product.low_stock_threshold || 5)) {
      return { text: 'Low Stock', color: 'orange', icon: '⚠️' };
    } else {
      return { text: 'In Stock', color: 'green', icon: '✅' };
    }
  };

  const getStockQuantityClass = (quantity, threshold = 5) => {
    if (quantity === 0) return 'out';
    if (quantity <= threshold) return 'low';
    return 'good';
  };

  if (loading) return (
    <div className="stock-management">
      <div className="stock-loading">
        <div className="spinner"></div>
        <p>Loading stock data...</p>
      </div>
    </div>
  );

  return (
    <div className="stock-management"> {/* ← ADDED SCOPING WRAPPER HERE */}
      <div className="admin-header">
        <h1>Stock Management</h1>
        <div className="stock-stats">
          <span>Total: {products.length}</span>
          <span className="text-green">In Stock: {products.filter(p => p.stock_quantity > 0).length}</span>
          <span className="text-orange">Low Stock: {products.filter(p => p.stock_quantity <= (p.low_stock_threshold || 5) && p.stock_quantity > 0).length}</span>
          <span className="text-red">Out of Stock: {products.filter(p => p.stock_quantity === 0).length}</span>
        </div>
      </div>

      <div className="admin-controls">
        <div className="search-box">
          <input
            type="text"
            placeholder="Search products..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>
        
        <div className="filter-group">
          <select 
            value={filter} 
            onChange={(e) => setFilter(e.target.value)}
            className="filter-select"
          >
            <option value="all">All Products</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
            <option value="low">Low Stock</option>
            <option value="out">Out of Stock</option>
          </select>
        </div>
      </div>

      <div className="admin-table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Category</th>
              <th>Current Stock</th>
              <th>Status</th>
              <th>Low Stock Threshold</th>
              <th>Last Updated</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredProducts.map((product) => {
              const stockStatus = getStockStatus(product);
              const imageUrl = getImageUrl(product.image_url);
              const isUpdating = updatingThresholds.has(product.id);
              
              return (
                <tr key={product.id}>
                  <td>
                    <div className="product-info">
                      {imageUrl ? (
                        <img 
                          src={imageUrl} 
                          alt={product.name}
                          className="product-thumb"
                          onError={handleImageError}
                        />
                      ) : (
                        <div className="product-thumb image-fallback">
                          📷
                        </div>
                      )}
                      <div className="product-text-info">
                        <div className="product-name">{product.name}</div>
                        <div className="product-price">GH₵ {parseFloat(product.price || 0).toFixed(2)}</div>
                      </div>
                    </div>
                  </td>
                  <td>{product.category}</td>
                  <td>
                    <div className={`stock-quantity ${getStockQuantityClass(product.stock_quantity, product.low_stock_threshold)}`}>
                      <strong>{product.stock_quantity}</strong>
                    </div>
                  </td>
                  <td>
                    <span className={`status-badge ${stockStatus.color}`}>
                      {stockStatus.icon} {stockStatus.text}
                    </span>
                    <br />
                    <small>
                      {product.is_active ? '🟢 Active' : '🔴 Inactive'}
                    </small>
                  </td>
                  <td>
                    <input
                      type="number"
                      value={product.low_stock_threshold || 5}
                      onChange={(e) => {
                        const newThreshold = parseInt(e.target.value) || 5;
                        updateThreshold(product.id, newThreshold);
                      }}
                      className="threshold-input"
                      min="1"
                      disabled={isUpdating}
                    />
                    {isUpdating && <div className="updating-indicator">...</div>}
                  </td>
                  <td>
                    {new Date(product.updated_at).toLocaleDateString()}
                    <br />
                    <small>{new Date(product.updated_at).toLocaleTimeString()}</small>
                  </td>
                  <td>
                    <div className="action-buttons">
                      <button
                        onClick={() => openStockModal(product, 'restock')}
                        className="btn btn-small btn-success"
                        title="Restock"
                      >
                        ➕ Restock
                      </button>
                      <button
                        onClick={() => openStockModal(product, 'adjustment')}
                        className="btn btn-small"
                        title="Adjust Stock"
                      >
                        ✏️ Adjust
                      </button>
                      <button
                        onClick={() => viewStockHistory(product)}
                        className="btn btn-small btn-secondary"
                        title="View History"
                      >
                        📊 History
                      </button>
                      <button
                        onClick={() => toggleProductStatus(product.id, product.is_active)}
                        className={`btn btn-small ${product.is_active ? 'btn-warning' : 'btn-success'}`}
                        title={product.is_active ? 'Deactivate' : 'Activate'}
                      >
                        {product.is_active ? '⏸️ Deactivate' : '▶️ Activate'}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        
        {filteredProducts.length === 0 && (
          <div className="stock-empty-state">
            <div className="icon">📦</div>
            <h3>No Products Found</h3>
            <p>No products match your search criteria</p>
          </div>
        )}
      </div>

      {/* Stock Update Modal */}
      {showStockModal && selectedProduct && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>
                {stockChange.type === 'restock' ? 'Restock Product' : 
                 stockChange.type === 'adjustment' ? 'Adjust Stock' : 'Update Stock'}
              </h3>
              <button onClick={() => setShowStockModal(false)} className="close-btn">×</button>
            </div>
            
            <div className="modal-body">
              <div className="product-info-modal">
                {getImageUrl(selectedProduct.image_url) ? (
                  <img 
                    src={getImageUrl(selectedProduct.image_url)} 
                    alt={selectedProduct.name} 
                    onError={handleImageError}
                  />
                ) : (
                  <div className="no-image">No Image</div>
                )}
                <div className="product-modal-details">
                  <h4>{selectedProduct.name}</h4>
                  <p>Current Stock: <strong>{selectedProduct.stock_quantity}</strong></p>
                  <p>Category: {selectedProduct.category}</p>
                </div>
              </div>

              <div className="form-group">
                <label>
                  {stockChange.type === 'restock' ? 'Quantity to Add' : 
                   stockChange.type === 'adjustment' ? 'New Stock Quantity' : 'Amount'}
                </label>
                <input
                  type="number"
                  value={stockChange.amount}
                  onChange={(e) => setStockChange(prev => ({
                    ...prev,
                    amount: parseInt(e.target.value) || 0
                  }))}
                  min="0"
                  required
                />
              </div>

              <div className="form-group">
                <label>Notes (Optional)</label>
                <textarea
                  value={stockChange.notes}
                  onChange={(e) => setStockChange(prev => ({
                    ...prev,
                    notes: e.target.value
                  }))}
                  placeholder="Add notes about this stock change..."
                  rows="3"
                />
              </div>

              {stockChange.type === 'adjustment' && (
                <div className="info-message">
                  ⚠️ This will set the stock quantity to the specified amount.
                </div>
              )}
            </div>
            
            <div className="modal-actions">
              <button onClick={() => setShowStockModal(false)} className="btn btn-secondary">
                Cancel
              </button>
              <button 
                onClick={() => updateStock(
                  selectedProduct.id, 
                  stockChange.type, 
                  stockChange.amount,
                  stockChange.notes
                )}
                className="btn btn-primary"
                disabled={stockChange.amount < 0}
              >
                Confirm {stockChange.type === 'restock' ? 'Restock' : 'Adjustment'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stock History Modal */}
      {showHistory && selectedProduct && (
        <div className="modal-overlay">
          <div className="modal-content large">
            <div className="modal-header">
              <h3>Stock History - {selectedProduct.name}</h3>
              <button onClick={() => setShowHistory(false)} className="close-btn">×</button>
            </div>
            
            <div className="modal-body">
              <div className="stock-history-list">
                {stockHistory.map((record) => (
                  <div key={record.id} className="history-item">
                    <div className="history-main">
                      <span className={`change-type ${record.change_type}`}>
                        {record.change_type}
                      </span>
                      <span className="change-amount">
                        {record.change_type === 'restock' || record.change_type === 'return' ? '+' : '-'}
                        {record.change_amount}
                      </span>
                      <span className="stock-range">
                        {record.old_quantity} → {record.new_quantity}
                      </span>
                    </div>
                    <div className="history-details">
                      <span className="date">
                        {new Date(record.created_at).toLocaleString()}
                      </span>
                      {record.users && (
                        <span className="admin">
                          by {record.users.first_name} {record.users.last_name}
                        </span>
                      )}
                      {record.notes && (
                        <span className="notes">Note: {record.notes}</span>
                      )}
                    </div>
                  </div>
                ))}
                
                {stockHistory.length === 0 && (
                  <div className="no-history">
                    <div className="icon">📊</div>
                    No stock history found for this product.
                  </div>
                )}
              </div>
            </div>
            
            <div className="modal-actions">
              <button onClick={() => setShowHistory(false)} className="btn btn-secondary">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Main Admin Component
const Admin = () => {
  const location = useLocation();
  const { user, isAdmin } = useAuth();

  if (!isAdmin()) {
    return (
      <div className="container">
        <div className="access-denied">
          <h2>Access Denied</h2>
          <p>You don't have permission to access the admin panel.</p>
        </div>
      </div>
    );
  }


  return (
    <div className="admin-layout">
      <div className="admin-sidebar">
        <div className="admin-brand">
          <Settings size={24} />
          <span>Admin Panel</span>
        </div>
        
        <nav className="admin-nav">
          <Link 
            to="/admin" 
            className={`admin-nav-link ${location.pathname === '/admin' ? 'active' : ''}`}
          >
            <BarChart3 size={20} />
            Dashboard
          </Link>
          <Link 
            to="/admin/products" 
            className={`admin-nav-link ${location.pathname.includes('/products') ? 'active' : ''}`}
          >
            <Package size={20} />
            Products
          </Link>
          <Link 
            to="/admin/orders" 
            className={`admin-nav-link ${location.pathname.includes('/orders') ? 'active' : ''}`}
          >
            <ShoppingCart size={20} />
            Orders
          </Link>
          <Link 
            to="/admin/affiliates" 
            className={`admin-nav-link ${location.pathname.includes('/affiliates') ? 'active' : ''}`}
          >
            <Users size={20} />
            Affiliates
          </Link>
          <Link 
            to="/admin/banner" 
            className={`admin-nav-link ${location.pathname.includes('/banner') ? 'active' : ''}`}
          >
            <Image size={20} />
            Banner
          </Link>
          <Link 
            to="/admin/users" 
            className={`admin-nav-link ${location.pathname.includes('/users') ? 'active' : ''}`}
          >
            <Users size={20} />
            Users
          </Link>
          {/* Add Stock Management link */}
          <Link 
            to="/admin/stock" 
            className={`admin-nav-link ${location.pathname.includes('/stock') ? 'active' : ''}`}
          >
            <TrendingUp size={20} />
            Stock Management
          </Link>
        </nav>
      </div>


      <div className="admin-content">
        <Routes>
          <Route path="/" element={<AdminDashboard />} />
          <Route path="/products" element={<AdminProducts />} />
          <Route path="/orders" element={<AdminOrders />} />
          <Route path="/affiliates" element={<AdminAffiliates />} />
          <Route path="/banner" element={<AdminBanner />} />
          <Route path="/users" element={<AdminUsers />} />
	<Route path="/stock" element={<StockManagement />} /> {/* Add this line */}
        </Routes>
      </div>
    </div>
  );
};

export default Admin;