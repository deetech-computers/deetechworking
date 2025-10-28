import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../config/supabase';
import '../App.css';
import '../styles/adminaffiliates.css';



import { 
  Users, 
  DollarSign, 
  TrendingUp, 
  CheckCircle, 
  XCircle, 
  Search,
  Filter,
  Download,
  Eye,
  Mail,
  Phone,
  MapPin,
  Calendar,
  BarChart3,
  Clock,
  Award,
  RefreshCw
} from 'lucide-react';

const AdminAffiliates = () => {
  const { user, isAdmin } = useAuth();
  const [loading, setLoading] = useState(true);
  const [affiliates, setAffiliates] = useState([]);
  const [affiliateEarnings, setAffiliateEarnings] = useState([]);
  const [referrals, setReferrals] = useState([]);
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState({
    totalAffiliates: 0,
    activeAffiliates: 0,
    totalCommission: 0,
    pendingPayouts: 0,
    lifetimeEarnings: 0,
    totalReferrals: 0
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedAffiliate, setSelectedAffiliate] = useState(null);
  const [showAffiliateDetails, setShowAffiliateDetails] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (user && isAdmin()) {
      loadAdminData();
    }
  }, [user, isAdmin]);

  const loadAdminData = async () => {
    setLoading(true);
    try {
      // Load comprehensive affiliate earnings data from the view
      const { data: earningsData, error: earningsError } = await supabase
        .from('affiliate_earnings_summary')
        .select('*')
        .order('lifetime_commission', { ascending: false });

      if (earningsError) throw earningsError;
      setAffiliateEarnings(earningsData || []);

      // Also load basic affiliate data for operations
      const { data: affiliatesData, error: affiliatesError } = await supabase
        .from('affiliates')
        .select('*')
        .order('created_at', { ascending: false });

      if (affiliatesError) throw affiliatesError;
      setAffiliates(affiliatesData || []);

      // Load all referrals with commission tracking fields
      const { data: referralsData, error: referralsError } = await supabase
        .from('referrals')
        .select(`
          *,
          affiliates (
            full_name,
            affiliate_code,
            phone_number
          )
        `)
        .order('created_at', { ascending: false });

      if (referralsError) throw referralsError;
      setReferrals(referralsData || []);

      // Load orders for reference
      const { data: ordersData, error: ordersError } = await supabase
        .from('orders')
        .select('id, customer_name, total_amount, customer_email, affiliate_code, status')
        .order('created_at', { ascending: false });

      if (ordersError) throw ordersError;
      setOrders(ordersData || []);

      // Calculate comprehensive stats from the earnings view
      const totalAffiliates = earningsData?.length || 0;
      const activeAffiliates = earningsData?.filter(a => a.is_active)?.length || 0;
      const lifetimeEarnings = earningsData?.reduce((sum, a) => sum + parseFloat(a.lifetime_commission || 0), 0) || 0;
      const totalPaidCommission = earningsData?.reduce((sum, a) => sum + parseFloat(a.total_paid_commission || 0), 0) || 0;
      const pendingPayouts = earningsData?.reduce((sum, a) => sum + parseFloat(a.pending_commission || 0), 0) || 0;
      const totalReferrals = earningsData?.reduce((sum, a) => sum + (a.lifetime_referrals || 0), 0) || 0;

      setStats({
        totalAffiliates,
        activeAffiliates,
        totalCommission: totalPaidCommission,
        pendingPayouts,
        lifetimeEarnings,
        totalReferrals
      });

    } catch (error) {
      console.error('Error loading admin data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const refreshData = async () => {
    setRefreshing(true);
    await loadAdminData();
  };

  // Helper function to get order info for a referral
  const getOrderInfoForReferral = (referral) => {
    // Try to find order by affiliate code and customer email/name
    const order = orders.find(o => 
      (o.affiliate_code === referral.affiliate_code) &&
      (o.customer_email === referral.customer_email || 
       o.customer_name === referral.customer_name)
    );
    
    return order || { customer_name: referral.customer_name || 'N/A', total_amount: referral.order_amount || 0 };
  };

  // Helper to get comprehensive earnings for an affiliate
  const getAffiliateEarnings = (affiliateId) => {
    return affiliateEarnings.find(earning => earning.affiliate_id === affiliateId) || {};
  };

  // UPDATED: Update referral status with commission tracking
  const updateReferralStatus = async (referralId, newStatus) => {
    try {
      const { data: referral, error: fetchError } = await supabase
        .from('referrals')
        .select('*')
        .eq('id', referralId)
        .single();

      if (fetchError) throw fetchError;

      const updateData = { 
        status: newStatus,
        updated_at: new Date().toISOString()
      };

      // If marking as paid, update commission tracking fields
      if (newStatus === 'paid') {
        updateData.paid_at = new Date().toISOString();
        updateData.commission_paid = true;
        updateData.commission_paid_at = new Date().toISOString();
        
        // Update affiliate's commission totals only if not already paid
        if (!referral.commission_paid) {
          const affiliate = affiliates.find(a => a.id === referral.affiliate_id);
          if (affiliate) {
            const newTotalCommission = parseFloat(affiliate.total_commission || 0) + parseFloat(referral.commission_amount || 0);
            const newPendingCommission = Math.max(0, parseFloat(affiliate.pending_commission || 0) - parseFloat(referral.commission_amount || 0));
            
            const { error: affiliateError } = await supabase
              .from('affiliates')
              .update({ 
                total_commission: newTotalCommission,
                pending_commission: newPendingCommission,
                updated_at: new Date().toISOString()
              })
              .eq('id', referral.affiliate_id);

            if (affiliateError) throw affiliateError;
          }
        }
      }

      // If marking as approved, add to pending commission if not already done
      if (newStatus === 'approved' && !referral.commission_added_to_pending) {
        updateData.commission_added_to_pending = true;
        
        const affiliate = affiliates.find(a => a.id === referral.affiliate_id);
        if (affiliate) {
          const newPendingCommission = parseFloat(affiliate.pending_commission || 0) + parseFloat(referral.commission_amount || 0);
          
          const { error: affiliateError } = await supabase
            .from('affiliates')
            .update({ 
              pending_commission: newPendingCommission,
              updated_at: new Date().toISOString()
            })
            .eq('id', referral.affiliate_id);

          if (affiliateError) throw affiliateError;
        }
      }

      const { error } = await supabase
        .from('referrals')
        .update(updateData)
        .eq('id', referralId);

      if (error) throw error;

      // Reload data to reflect changes
      await loadAdminData();
      
    } catch (error) {
      console.error('Error updating referral status:', error);
      alert('Error updating referral status: ' + error.message);
    }
  };

  // UPDATED: Cancel referral with commission reversal
  const cancelReferral = async (referralId) => {
    try {
      const { data: referral, error: fetchError } = await supabase
        .from('referrals')
        .select('*')
        .eq('id', referralId)
        .single();

      if (fetchError) throw fetchError;

      const updateData = { 
        status: 'cancelled',
        updated_at: new Date().toISOString(),
        commission_reversed: true,
        commission_reversed_at: new Date().toISOString()
      };

      // Reverse commission if it was already counted
      if (referral.commission_paid || referral.commission_added_to_pending) {
        const affiliate = affiliates.find(a => a.id === referral.affiliate_id);
        if (affiliate) {
          let updates = { updated_at: new Date().toISOString() };
          
          if (referral.commission_paid) {
            // Reverse from total commission
            updates.total_commission = Math.max(0, parseFloat(affiliate.total_commission || 0) - parseFloat(referral.commission_amount || 0));
          }
          
          if (referral.commission_added_to_pending) {
            // Reverse from pending commission
            updates.pending_commission = Math.max(0, parseFloat(affiliate.pending_commission || 0) - parseFloat(referral.commission_amount || 0));
          }
          
          const { error: affiliateError } = await supabase
            .from('affiliates')
            .update(updates)
            .eq('id', referral.affiliate_id);

          if (affiliateError) throw affiliateError;
        }
      }

      const { error } = await supabase
        .from('referrals')
        .update(updateData)
        .eq('id', referralId);

      if (error) throw error;

      // Reload data to reflect changes
      await loadAdminData();
      
    } catch (error) {
      console.error('Error cancelling referral:', error);
      alert('Error cancelling referral: ' + error.message);
    }
  };

  const toggleAffiliateStatus = async (affiliateId, currentStatus) => {
    try {
      const { error } = await supabase
        .from('affiliates')
        .update({ 
          is_active: !currentStatus,
          updated_at: new Date().toISOString()
        })
        .eq('id', affiliateId);

      if (error) throw error;

      // Reload data to reflect changes
      await loadAdminData();
    } catch (error) {
      console.error('Error updating affiliate status:', error);
      alert('Error updating affiliate status: ' + error.message);
    }
  };

  const viewAffiliateDetails = (affiliate) => {
    const earnings = getAffiliateEarnings(affiliate.id);
    setSelectedAffiliate({ ...affiliate, ...earnings });
    setShowAffiliateDetails(true);
  };

  const closeAffiliateDetails = () => {
    setShowAffiliateDetails(false);
    setSelectedAffiliate(null);
  };

  // Filter affiliates based on search and status
  const filteredAffiliates = affiliateEarnings.filter(earning => {
    const affiliate = affiliates.find(a => a.id === earning.affiliate_id);
    if (!affiliate) return false;

    const matchesSearch = 
      earning.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      earning.affiliate_code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      affiliate.phone_number?.includes(searchTerm) ||
      earning.location?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = 
      statusFilter === 'all' || 
      (statusFilter === 'active' && earning.is_active) ||
      (statusFilter === 'inactive' && !earning.is_active);

    return matchesSearch && matchesStatus;
  });

  // Filter referrals based on status
  const filteredReferrals = referrals.filter(referral => 
    statusFilter === 'all' || referral.status === statusFilter
  );

  const getStatusBadge = (status) => {
    const statusConfig = {
      pending: { color: 'orange', label: 'Pending', icon: '⏳' },
      approved: { color: 'green', label: 'Approved', icon: '✅' },
      paid: { color: 'blue', label: 'Paid', icon: '💰' },
      cancelled: { color: 'red', label: 'Cancelled', icon: '❌' }
    };
    
    const config = statusConfig[status] || { color: 'gray', label: status, icon: '❓' };
    
    // Add commission tracking indicators
    let trackingInfo = '';
    if (status === 'paid') {
      trackingInfo = ' 💰';
    } else if (status === 'approved') {
      trackingInfo = ' ✅';
    } else if (status === 'cancelled') {
      trackingInfo = ' ❌';
    }
    
    return (
      <span className={`status-badge ${config.color}`}>
        {config.icon} {config.label}{trackingInfo}
      </span>
    );
  };

  const exportAffiliateData = () => {
    const csvContent = [
      ['Name', 'Code', 'Phone', 'Location', 'Status', 'Total Referrals', 'Paid Referrals', 'Pending Referrals', 'Paid Commission', 'Pending Commission', 'Lifetime Earnings', 'Join Date', 'Last Referral'],
      ...affiliateEarnings.map(earning => {
        const affiliate = affiliates.find(a => a.id === earning.affiliate_id);
        return [
          earning.full_name,
          earning.affiliate_code,
          affiliate?.phone_number || 'N/A',
          earning.location,
          earning.is_active ? 'Active' : 'Inactive',
          earning.lifetime_referrals || 0,
          earning.paid_referrals || 0,
          earning.pending_referrals || 0,
          `GH₵ ${(earning.total_paid_commission || 0).toFixed(2)}`,
          `GH₵ ${(earning.pending_commission || 0).toFixed(2)}`,
          `GH₵ ${(earning.lifetime_commission || 0).toFixed(2)}`,
          new Date(earning.created_at).toLocaleDateString(),
          earning.latest_referral_date ? new Date(earning.latest_referral_date).toLocaleDateString() : 'Never'
        ];
      })
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `deetech-affiliates-comprehensive-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const getPerformanceTier = (lifetimeCommission) => {
    const commission = parseFloat(lifetimeCommission || 0);
    if (commission >= 5000) return { tier: 'Gold', color: 'gold' };
    if (commission >= 1000) return { tier: 'Silver', color: 'silver' };
    if (commission >= 500) return { tier: 'Bronze', color: 'bronze' };
    return { tier: 'Starter', color: 'gray' };
  };

  // NEW: Get commission tracking info for referral
  const getCommissionTrackingInfo = (referral) => {
    if (referral.commission_paid) {
      return '💰 Paid';
    } else if (referral.commission_added_to_pending) {
      return '⏳ Pending Payout';
    } else if (referral.commission_reversed) {
      return '❌ Reversed';
    }
    return '📊 Tracking';
  };

  if (!user || !isAdmin()) {
    return (
      <div className="container">
        <div className="access-denied">
          <h2>Access Denied</h2>
          <p>You don't have permission to access the admin affiliate panel.</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="container">
        <div className="loading-admin">
          <div className="loading-spinner"></div>
          <p>Loading comprehensive affiliate management panel...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="admin-affiliates">
        {/* Header */}
        <div className="admin-header">
          <div className="header-content">
            <h1>Affiliate Management</h1>
            <p>Comprehensive affiliate tracking with accurate commission calculations</p>
          </div>
          <div className="header-actions">
            <button onClick={refreshData} className="btn btn-secondary" disabled={refreshing}>
              <RefreshCw size={16} className={refreshing ? 'spinning' : ''} />
              {refreshing ? 'Refreshing...' : 'Refresh Data'}
            </button>
            <button onClick={exportAffiliateData} className="btn btn-primary">
              <Download size={16} />
              Export Full Data
            </button>
          </div>
        </div>

        {/* Enhanced Stats Overview */}
        <div className="admin-stats-grid">
          <div className="admin-stat-card">
            <div className="stat-icon">
              <Users size={24} />
            </div>
            <div className="stat-info">
              <h3>{stats.totalAffiliates}</h3>
              <p>Total Affiliates</p>
              <div className="stat-subtext">
                {stats.activeAffiliates} active • {stats.totalAffiliates - stats.activeAffiliates} inactive
              </div>
            </div>
          </div>

          <div className="admin-stat-card">
            <div className="stat-icon">
              <BarChart3 size={24} />
            </div>
            <div className="stat-info">
              <h3>{stats.totalReferrals}</h3>
              <p>Total Referrals</p>
              <div className="stat-subtext">
                Lifetime conversions
              </div>
            </div>
          </div>

          <div className="admin-stat-card">
            <div className="stat-icon">
              <TrendingUp size={24} />
            </div>
            <div className="stat-info">
              <h3>GH₵ {stats.lifetimeEarnings.toFixed(2)}</h3>
              <p>Lifetime Generated</p>
              <div className="stat-subtext">
                All-time commission value
              </div>
            </div>
          </div>

          <div className="admin-stat-card">
            <div className="stat-icon pending">
              <DollarSign size={24} />
            </div>
            <div className="stat-info">
              <h3>GH₵ {stats.pendingPayouts.toFixed(2)}</h3>
              <p>Pending Payouts</p>
              <div className="stat-subtext">
                Ready for payment
              </div>
            </div>
          </div>

          <div className="admin-stat-card">
            <div className="stat-icon">
              <Award size={24} />
            </div>
            <div className="stat-info">
              <h3>GH₵ {stats.totalCommission.toFixed(2)}</h3>
              <p>Total Paid Out</p>
              <div className="stat-subtext">
                Commission distributed
              </div>
            </div>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="admin-controls">
          <div className="search-box">
            <Search size={20} />
            <input
              type="text"
              placeholder="Search affiliates by name, code, phone, or location..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
          </div>
          
          <div className="filter-group">
            <Filter size={16} />
            <select 
              value={statusFilter} 
              onChange={(e) => setStatusFilter(e.target.value)}
              className="filter-select"
            >
              <option value="all">All Status</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
              <option value="pending">Pending Referrals</option>
              <option value="approved">Approved Referrals</option>
              <option value="paid">Paid Referrals</option>
              <option value="cancelled">Cancelled Referrals</option>
            </select>
          </div>
        </div>

        {/* Enhanced Affiliates Table */}
        <div className="admin-section">
          <h2>Affiliates Performance ({filteredAffiliates.length})</h2>
          <div className="admin-table-container">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Affiliate</th>
                  <th>Performance Tier</th>
                  <th>Lifetime Stats</th>
                  <th>Earnings Summary</th>
                  <th>Status</th>
                  <th>Last Activity</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredAffiliates.map((earning) => {
                  const affiliate = affiliates.find(a => a.id === earning.affiliate_id);
                  const performanceTier = getPerformanceTier(earning.lifetime_commission);
                  
                  if (!affiliate) return null;
                  
                  return (
                    <tr key={earning.affiliate_id}>
                      <td>
                        <div className="affiliate-info">
                          <div className="affiliate-name">{earning.full_name}</div>
                          <div className="affiliate-code">{earning.affiliate_code}</div>
                          <div className="affiliate-location">
                            <MapPin size={12} />
                            {earning.location}
                          </div>
                          <div className="affiliate-phone">
                            <Phone size={12} />
                            {affiliate.phone_number}
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className={`performance-tier ${performanceTier.color}`}>
                          <Award size={14} />
                          {performanceTier.tier}
                        </div>
                      </td>
                      <td>
                        <div className="performance-stats">
                          <div className="stat">
                            <span className="label">Lifetime:</span>
                            <span className="value">{earning.lifetime_referrals || 0}</span>
                          </div>
                          <div className="stat">
                            <span className="label">Paid:</span>
                            <span className="value">{earning.paid_referrals || 0}</span>
                          </div>
                          <div className="stat">
                            <span className="label">Pending:</span>
                            <span className="value">{earning.pending_referrals || 0}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="earnings-summary">
                          <div className="earning-item">
                            <span className="label">Lifetime:</span>
                            <span className="value">GH₵ {(earning.lifetime_commission || 0).toFixed(2)}</span>
                          </div>
                          <div className="earning-item">
                            <span className="label">Paid:</span>
                            <span className="value paid">GH₵ {(earning.total_paid_commission || 0).toFixed(2)}</span>
                          </div>
                          <div className="earning-item">
                            <span className="label">Pending:</span>
                            <span className="value pending">GH₵ {(earning.pending_commission || 0).toFixed(2)}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className={`status-badge ${earning.is_active ? 'green' : 'gray'}`}>
                          {earning.is_active ? '✅ Active' : '❌ Inactive'}
                        </span>
                      </td>
                      <td>
                        <div className="last-activity">
                          {earning.latest_referral_date ? (
                            <>
                              <Clock size={12} />
                              {new Date(earning.latest_referral_date).toLocaleDateString()}
                            </>
                          ) : (
                            <span className="no-activity">No referrals yet</span>
                          )}
                        </div>
                      </td>
                      <td>
                        <div className="action-buttons">
                          <button 
                            onClick={() => viewAffiliateDetails(affiliate)}
                            className="btn-icon"
                            title="View Comprehensive Details"
                          >
                            <Eye size={16} />
                          </button>
                          <button 
                            onClick={() => toggleAffiliateStatus(affiliate.id, affiliate.is_active)}
                            className={`btn-icon ${affiliate.is_active ? 'danger' : 'success'}`}
                            title={affiliate.is_active ? 'Deactivate' : 'Activate'}
                          >
                            {affiliate.is_active ? <XCircle size={16} /> : <CheckCircle size={16} />}
                          </button>
                          <a 
                            href={`https://wa.me/${affiliate.phone_number.replace('+', '')}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-icon success"
                            title="Contact via WhatsApp"
                          >
                            <Mail size={16} />
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            
            {filteredAffiliates.length === 0 && (
              <div className="no-data">
                <Users size={48} />
                <p>No affiliates found matching your criteria</p>
              </div>
            )}
          </div>
        </div>

        {/* Enhanced Referrals Table */}
        <div className="admin-section">
          <h2>Referral Transactions ({filteredReferrals.length})</h2>
          <div className="admin-table-container">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Affiliate</th>
                  <th>Customer</th>
                  <th>Order Amount</th>
                  <th>Commission</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Tracking</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredReferrals.map((referral) => {
                  const orderInfo = getOrderInfoForReferral(referral);
                  return (
                    <tr key={referral.id}>
                      <td>
                        <div className="affiliate-ref">
                          <div className="name">{referral.affiliates?.full_name}</div>
                          <div className="code">{referral.affiliates?.affiliate_code}</div>
                        </div>
                      </td>
                      <td>
                        <div className="customer-info">
                          <div className="name">{referral.customer_name || 'N/A'}</div>
                          <div className="email">{referral.customer_email || 'No email'}</div>
                        </div>
                      </td>
                      <td>
                        <div className="amount">
                          GH₵ {parseFloat(orderInfo.total_amount || 0).toFixed(2)}
                        </div>
                      </td>
                      <td>
                        <div className="commission">
                          <div className="amount">GH₵ {parseFloat(referral.commission_amount || 0).toFixed(2)}</div>
                          <div className="percentage">({referral.commission_percentage || 5}%)</div>
                        </div>
                      </td>
                      <td>
                        <div className="date">
                          {new Date(referral.created_at).toLocaleDateString()}
                        </div>
                      </td>
                      <td>
                        {getStatusBadge(referral.status)}
                      </td>
                      <td>
                        <div className="commission-tracking">
                          {getCommissionTrackingInfo(referral)}
                        </div>
                      </td>
                      <td>
                        <div className="action-buttons">
                          {referral.status === 'pending' && (
                            <>
                              <button 
                                onClick={() => updateReferralStatus(referral.id, 'approved')}
                                className="btn-icon success"
                                title="Approve Commission"
                              >
                                <CheckCircle size={16} />
                              </button>
                              <button 
                                onClick={() => updateReferralStatus(referral.id, 'paid')}
                                className="btn-icon secondary"
                                title="Mark as Paid"
                              >
                                💰
                              </button>
                            </>
                          )}
                          {referral.status === 'approved' && (
                            <button 
                              onClick={() => updateReferralStatus(referral.id, 'paid')}
                              className="btn-icon success"
                              title="Mark as Paid"
                            >
                              💰
                            </button>
                          )}
                          {(referral.status === 'pending' || referral.status === 'approved') && (
                            <button 
                              onClick={() => cancelReferral(referral.id)}
                              className="btn-icon danger"
                              title="Cancel Referral"
                            >
                              <XCircle size={16} />
                            </button>
                          )}
                          {referral.status === 'paid' && (
                            <span className="paid-badge">
                              Paid {referral.paid_at ? new Date(referral.paid_at).toLocaleDateString() : ''}
                            </span>
                          )}
                          {referral.status === 'cancelled' && (
                            <span className="cancelled-badge">
                              Cancelled
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            
            {filteredReferrals.length === 0 && (
              <div className="no-data">
                <TrendingUp size={48} />
                <p>No referrals found matching your criteria</p>
              </div>
            )}
          </div>
        </div>

        {/* Enhanced Affiliate Details Modal */}
        {showAffiliateDetails && selectedAffiliate && (
          <div className="modal-overlay">
            <div className="modal-content large">
              <div className="modal-header">
                <h3>Comprehensive Affiliate Details</h3>
                <button onClick={closeAffiliateDetails} className="close-btn">×</button>
              </div>
              <div className="modal-body">
                <div className="affiliate-details-comprehensive">
                  <div className="detail-section">
                    <h4>Personal Information</h4>
                    <div className="detail-grid">
                      <div className="detail-item">
                        <span className="label">Full Name:</span>
                        <span className="value">{selectedAffiliate.full_name}</span>
                      </div>
                      <div className="detail-item">
                        <span className="label">Affiliate Code:</span>
                        <span className="value code">{selectedAffiliate.affiliate_code}</span>
                      </div>
                      <div className="detail-item">
                        <span className="label">Phone Number:</span>
                        <span className="value">{selectedAffiliate.phone_number}</span>
                      </div>
                      <div className="detail-item">
                        <span className="label">Location:</span>
                        <span className="value">{selectedAffiliate.location}</span>
                      </div>
                      <div className="detail-item">
                        <span className="label">Join Date:</span>
                        <span className="value">{new Date(selectedAffiliate.created_at).toLocaleDateString()}</span>
                      </div>
                      <div className="detail-item">
                        <span className="label">Last Updated:</span>
                        <span className="value">{new Date(selectedAffiliate.updated_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>

                  <div className="detail-section">
                    <h4>Performance Overview</h4>
                    <div className="stats-grid-detailed">
                      <div className="stat-card-detailed">
                        <div className="stat-title">Lifetime Referrals</div>
                        <div className="stat-value">{selectedAffiliate.lifetime_referrals || 0}</div>
                        <div className="stat-breakdown">
                          <span>Paid: {selectedAffiliate.paid_referrals || 0}</span>
                          <span>Pending: {selectedAffiliate.pending_referrals || 0}</span>
                        </div>
                      </div>
                      <div className="stat-card-detailed">
                        <div className="stat-title">Lifetime Earnings</div>
                        <div className="stat-value">GH₵ {(selectedAffiliate.lifetime_commission || 0).toFixed(2)}</div>
                        <div className="stat-breakdown">
                          <span>Paid: GH₵ {(selectedAffiliate.total_paid_commission || 0).toFixed(2)}</span>
                          <span>Pending: GH₵ {(selectedAffiliate.pending_commission || 0).toFixed(2)}</span>
                        </div>
                      </div>
                      <div className="stat-card-detailed">
                        <div className="stat-title">Performance Tier</div>
                        <div className="stat-value">
                          <span className={`tier-badge ${getPerformanceTier(selectedAffiliate.lifetime_commission).color}`}>
                            {getPerformanceTier(selectedAffiliate.lifetime_commission).tier}
                          </span>
                        </div>
                        <div className="stat-breakdown">
                          <span>Last Referral: {selectedAffiliate.latest_referral_date ? new Date(selectedAffiliate.latest_referral_date).toLocaleDateString() : 'Never'}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="detail-section">
                    <h4>Recent Referrals</h4>
                    <div className="recent-referrals">
                      {referrals
                        .filter(ref => ref.affiliate_id === selectedAffiliate.id)
                        .slice(0, 5)
                        .map(referral => (
                          <div key={referral.id} className="referral-item">
                            <div className="referral-customer">{referral.customer_name || referral.customer_email}</div>
                            <div className="referral-amount">GH₵ {parseFloat(referral.commission_amount || 0).toFixed(2)}</div>
                            <div className={`referral-status ${referral.status}`}>
                              {getStatusBadge(referral.status)}
                            </div>
                            <div className="referral-tracking">
                              {getCommissionTrackingInfo(referral)}
                            </div>
                            <div className="referral-date">
                              {new Date(referral.created_at).toLocaleDateString()}
                            </div>
                          </div>
                        ))}
                      {referrals.filter(ref => ref.affiliate_id === selectedAffiliate.id).length === 0 && (
                        <div className="no-referrals">No referrals yet</div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
              <div className="modal-actions">
                <button onClick={closeAffiliateDetails} className="btn btn-secondary">
                  Close
                </button>
                <a 
                  href={`https://wa.me/${selectedAffiliate.phone_number.replace('+', '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary"
                >
                  <Mail size={16} />
                  Contact via WhatsApp
                </a>
                <button 
                  onClick={() => toggleAffiliateStatus(selectedAffiliate.id, selectedAffiliate.is_active)}
                  className={`btn ${selectedAffiliate.is_active ? 'btn-danger' : 'btn-success'}`}
                >
                  {selectedAffiliate.is_active ? 'Deactivate' : 'Activate'} Affiliate
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminAffiliates;