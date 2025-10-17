import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../config/supabase';
import { User, Package, Settings, Save, TrendingUp, Heart } from 'lucide-react';
import AffiliateDashboard from './AffiliateDashboard';
import Wishlist from './Wishlist';

const Account = () => {
  const { user, updateProfile } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');
  const [userData, setUserData] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    address: '',
    region: '',
    city: ''
  });
  const [orders, setOrders] = useState([]);
  const [saving, setSaving] = useState(false);
  const [isAffiliate, setIsAffiliate] = useState(false);

  useEffect(() => {
    if (user) {
      loadUserData();
      loadOrders();
      checkAffiliateStatus();
    }
  }, [user]);

  const loadUserData = () => {
    setUserData({
      firstName: user.user_metadata?.firstName || '',
      lastName: user.user_metadata?.lastName || '',
      phone: user.user_metadata?.phone || '',
      address: user.user_metadata?.address || '',
      region: user.user_metadata?.region || '',
      city: user.user_metadata?.city || ''
    });
  };

  const loadOrders = async () => {
    try {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setOrders(data || []);
    } catch (error) {
      console.error('Error loading orders:', error);
      showToast('Error loading orders', 'error');
    }
  };

  const checkAffiliateStatus = async () => {
    try {
      const { data, error } = await supabase
        .from('affiliates')
        .select('id, is_active')
        .eq('user_id', user.id)
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      // User is affiliate if record exists and is_active is true
      setIsAffiliate(!!data && data.is_active === true);
    } catch (error) {
      console.error('Error checking affiliate status:', error);
      setIsAffiliate(false);
    }
  };

  const showToast = (message, type = 'success') => {
    // Create toast element
    const toast = document.createElement('div');
    toast.className = `toast-notification ${type}`;
    toast.innerHTML = `
      <div class="toast-content">
        <div class="toast-message">${message}</div>
      </div>
    `;

    // Add to page
    document.body.appendChild(toast);

    // Remove after 3 seconds
    setTimeout(() => {
      toast.style.animation = 'fadeOut 0.3s ease-out';
      setTimeout(() => {
        if (toast.parentNode) {
          toast.parentNode.removeChild(toast);
        }
      }, 300);
    }, 3000);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      const { error } = await updateProfile(userData);
      if (error) throw error;
      showToast('Profile updated successfully!', 'success');
    } catch (error) {
      console.error('Error updating profile:', error);
      showToast('Error updating profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleInputChange = (e) => {
    setUserData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  if (!user) {
    return (
      <div className="container">
        <div className="auth-required">
          <h2>Authentication Required</h2>
          <p>Please log in to view your account.</p>
          <a href="/login" className="btn">Login</a>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="account-page">
        <div className="account-header">
          <User size={40} />
          <div>
            <h1>My Account</h1>
            <p>Welcome back, {userData.firstName || user.email}!</p>
            {isAffiliate && (
              <div className="affiliate-badge">
                <TrendingUp size={16} />
                Affiliate Member
              </div>
            )}
          </div>
        </div>

        <div className="account-layout">
          <div className="account-sidebar">
            <button 
              className={`sidebar-tab ${activeTab === 'profile' ? 'active' : ''}`}
              onClick={() => setActiveTab('profile')}
            >
              <User size={20} />
              Profile
            </button>
            <button 
              className={`sidebar-tab ${activeTab === 'orders' ? 'active' : ''}`}
              onClick={() => setActiveTab('orders')}
            >
              <Package size={20} />
              My Orders
            </button>
            
            {/* Wishlist Tab */}
            <button 
              className={`sidebar-tab ${activeTab === 'wishlist' ? 'active' : ''}`}
              onClick={() => setActiveTab('wishlist')}
            >
              <Heart size={20} />
              My Wishlist
            </button>
            
            {isAffiliate && (
              <button 
                className={`sidebar-tab ${activeTab === 'affiliate' ? 'active' : ''}`}
                onClick={() => setActiveTab('affiliate')}
              >
                <TrendingUp size={20} />
                Affiliate Dashboard
              </button>
            )}
          </div>

          <div className="account-content">
            {activeTab === 'profile' && (
              <div className="profile-section">
                <h2>
                  <Settings size={24} />
                  Personal Information
                </h2>
                
                <form onSubmit={handleSaveProfile} className="profile-form">
                  <div className="form-row">
                    <div className="form-group">
                      <label>First Name</label>
                      <input
                        type="text"
                        name="firstName"
                        value={userData.firstName}
                        onChange={handleInputChange}
                        placeholder="Enter your first name"
                      />
                    </div>
                    <div className="form-group">
                      <label>Last Name</label>
                      <input
                        type="text"
                        name="lastName"
                        value={userData.lastName}
                        onChange={handleInputChange}
                        placeholder="Enter your last name"
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Email</label>
                    <input
                      type="email"
                      value={user.email}
                      disabled
                      className="disabled-input"
                    />
                    <small>Email cannot be changed</small>
                  </div>

                  <div className="form-group">
                    <label>Phone Number</label>
                    <input
                      type="tel"
                      name="phone"
                      value={userData.phone}
                      onChange={handleInputChange}
                      placeholder="e.g., 0241234567"
                    />
                  </div>

                  <div className="form-group">
                    <label>Address</label>
                    <input
                      type="text"
                      name="address"
                      value={userData.address}
                      onChange={handleInputChange}
                      placeholder="Your delivery address"
                    />
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label>Region</label>
                      <select
                        name="region"
                        value={userData.region}
                        onChange={handleInputChange}
                      >
                        <option value="">Select Region</option>
                        <option value="Greater Accra">Greater Accra</option>
                        <option value="Ashanti">Ashanti</option>
                        <option value="Western">Western</option>
                        <option value="Central">Central</option>
                        <option value="Eastern">Eastern</option>
                        <option value="Volta">Volta</option>
                        <option value="Northern">Northern</option>
                        <option value="Upper East">Upper East</option>
                        <option value="Upper West">Upper West</option>
                        <option value="Brong Ahafo">Brong Ahafo</option>
                        <option value="Ahafo">Ahafo</option>
                        <option value="Bono East">Bono East</option>
                        <option value="North East">North East</option>
                        <option value="Oti">Oti</option>
                        <option value="Savannah">Savannah</option>
                        <option value="Western North">Western North</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label>City</label>
                      <input
                        type="text"
                        name="city"
                        value={userData.city}
                        onChange={handleInputChange}
                        placeholder="Your city"
                      />
                    </div>
                  </div>

                  <button 
                    type="submit" 
                    className="btn btn-large save-btn"
                    disabled={saving}
                  >
                    <Save size={20} />
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </form>

                <div className="auto-fill-notice">
                  <p>
                    <strong>Note:</strong> Your saved information will be automatically filled 
                    during checkout for faster ordering.
                  </p>
                </div>
              </div>
            )}

            {activeTab === 'orders' && (
              <div className="orders-section">
                <h2>Order History</h2>
                
                {orders.length === 0 ? (
                  <div className="no-orders">
                    <Package size={48} />
                    <p>You haven't placed any orders yet.</p>
                    <a href="/products" className="btn">Start Shopping</a>
                  </div>
                ) : (
                  <div className="orders-list">
                    {orders.map(order => (
                      <div key={order.id} className="order-card">
                        <div className="order-header">
                          <div>
                            <h3>Order #{order.id}</h3>
                            <p className="order-date">
                              {new Date(order.created_at).toLocaleDateString()}
                            </p>
                          </div>
                          <div className="order-status">
                            <span className={`status-badge ${order.status}`}>
                              {order.status}
                            </span>
                          </div>
                        </div>
                        
                        <div className="order-details">
                          <p><strong>Total:</strong> GH₵ {parseFloat(order.total_amount).toFixed(2)}</p>
                          <p><strong>Items:</strong> {order.items?.length || 0} items</p>
                          <p><strong>Payment:</strong> {order.payment_method}</p>
                        </div>
                        
                        <div className="order-items-preview">
                          {order.items?.slice(0, 3).map((item, index) => (
                            <div key={index} className="order-item-preview">
                              <img 
                             src={item.image_url || '/images/placeholder.png'} alt={item.name} />

                              <span>{item.name} (x{item.quantity})</span>
                            </div>
                          ))}
                          {order.items?.length > 3 && (
                            <p>+{order.items.length - 3} more items</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'wishlist' && (
              <div className="wishlist-section">
                <Wishlist />
              </div>
            )}

            {activeTab === 'affiliate' && isAffiliate && (
              <div className="affiliate-section">
                <AffiliateDashboard />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Account;