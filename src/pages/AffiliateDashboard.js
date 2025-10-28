import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../config/supabase';
import '../App.css';
import '../styles/affiliatedashboard.css';


import { 
  Users, 
  DollarSign, 
  Share2, 
  Copy, 
  Check, 
  Gift, 
  Calendar,
  ShoppingCart,
  BarChart3,
  Award,
  Clock,
  RefreshCw,
  Target,
  Zap,
  Wallet
} from 'lucide-react';

const AffiliateDashboard = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [affiliateData, setAffiliateData] = useState(null);
  const [affiliateEarnings, setAffiliateEarnings] = useState(null);
  const [referrals, setReferrals] = useState([]);
  const [allReferrals, setAllReferrals] = useState([]);
  const [stats, setStats] = useState({
    totalReferrals: 0,
    pendingCommission: 0,
    totalCommission: 0,
    approvedCommission: 0,
    lifetimeEarnings: 0,
    conversionRate: 0
  });
  const [copied, setCopied] = useState(false);
  const [timeRange, setTimeRange] = useState('all');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (user) {
      loadAffiliateData();
    }
  }, [user, timeRange]);

  // Enhanced loadAffiliateData function with manual calculations
  const loadAffiliateData = async () => {
    setLoading(true);
    try {
      // Load affiliate profile
      const { data: affiliate, error } = await supabase
        .from('affiliates')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error) {
        console.error('Error loading affiliate:', error);
        setAffiliateData(null);
        setAffiliateEarnings(null);
        setLoading(false);
        return;
      }

      setAffiliateData(affiliate);

      // Load ALL referrals with detailed status for manual calculation
      const { data: allReferralsData, error: referralsError } = await supabase
        .from('referrals')
        .select('*')
        .eq('affiliate_id', affiliate.id)
        .order('created_at', { ascending: false });

      if (referralsError) {
        console.error('Error loading referrals:', referralsError);
        setAllReferrals([]);
      } else {
        setAllReferrals(allReferralsData || []);
      }

      // Manual calculation of all stats (more reliable than view)
      const totalReferrals = allReferralsData?.length || 0;
      const paidReferrals = allReferralsData?.filter(ref => ref.status === 'paid').length || 0;
      const approvedReferrals = allReferralsData?.filter(ref => ref.status === 'approved').length || 0;
      const pendingReferrals = allReferralsData?.filter(ref => ref.status === 'pending').length || 0;
      const cancelledReferrals = allReferralsData?.filter(ref => ref.status === 'cancelled').length || 0;

      // Calculate commission totals
      const pendingCommission = allReferralsData
        ?.filter(ref => ref.status === 'pending' || ref.status === 'approved')
        .reduce((sum, ref) => sum + parseFloat(ref.commission_amount || 0), 0) || 0;

      const totalCommission = allReferralsData
        ?.filter(ref => ref.status === 'paid')
        .reduce((sum, ref) => sum + parseFloat(ref.commission_amount || 0), 0) || 0;

      const lifetimeEarnings = allReferralsData
        ?.filter(ref => ref.status !== 'cancelled')
        .reduce((sum, ref) => sum + parseFloat(ref.commission_amount || 0), 0) || 0;

      const approvedCommission = allReferralsData
        ?.filter(ref => ref.status === 'approved')
        .reduce((sum, ref) => sum + parseFloat(ref.commission_amount || 0), 0) || 0;

      // Calculate conversion rate
      const conversionRate = totalReferrals > 0 
        ? Math.round((paidReferrals / totalReferrals) * 100) 
        : 0;

      // Get latest referral date
      const latestReferralDate = allReferralsData && allReferralsData.length > 0 
        ? allReferralsData[0].created_at 
        : null;

      // Create enhanced earnings object
      const enhancedEarnings = {
        // From existing view structure
        affiliate_id: affiliate.id,
        user_id: affiliate.user_id,
        affiliate_code: affiliate.affiliate_code,
        full_name: affiliate.full_name,
        phone_number: affiliate.phone_number,
        location: affiliate.location,
        is_active: affiliate.is_active,
        total_paid_commission: totalCommission,
        pending_commission: pendingCommission,
        lifetime_commission: lifetimeEarnings,
        lifetime_referrals: totalReferrals,
        paid_referrals: paidReferrals,
        pending_referrals: pendingReferrals,
        cancelled_referrals: cancelledReferrals,
        verified_paid_commission: totalCommission,
        latest_referral_date: latestReferralDate,
        created_at: affiliate.created_at,
        updated_at: affiliate.updated_at,
        
        // Additional calculated fields
        approved_referrals: approvedReferrals,
        approved_commission: approvedCommission,
        conversion_rate: conversionRate
      };

      setAffiliateEarnings(enhancedEarnings);

      // Set stats for backward compatibility
      setStats({
        totalReferrals,
        pendingCommission,
        approvedCommission,
        totalCommission,
        lifetimeEarnings,
        conversionRate
      });

      // Load filtered referrals for display (with time range)
      let referralQuery = supabase
        .from('referrals')
        .select('*')
        .eq('affiliate_id', affiliate.id)
        .order('created_at', { ascending: false });

      // Apply time filter only to displayed referrals
      if (timeRange === 'month') {
        const oneMonthAgo = new Date();
        oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
        referralQuery = referralQuery.gte('created_at', oneMonthAgo.toISOString());
      } else if (timeRange === 'week') {
        const oneWeekAgo = new Date();
        oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
        referralQuery = referralQuery.gte('created_at', oneWeekAgo.toISOString());
      }

      const { data: filteredReferralData, error: referralError } = await referralQuery;

      if (referralError) {
        console.error('Error loading filtered referrals:', referralError);
        setReferrals([]);
      } else {
        setReferrals(filteredReferralData || []);
      }

    } catch (error) {
      console.error('Error loading affiliate data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const refreshData = async () => {
    setRefreshing(true);
    await loadAffiliateData();
  };

  // Safe clipboard function with comprehensive fallbacks
  const copyToClipboard = async (text) => {
    try {
      // First try: Modern clipboard API
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
        return;
      }
      
      // Second try: Legacy clipboard API (for older browsers)
      if (document.execCommand) {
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
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
          return;
        }
      }
      
      // Third try: Fallback - show text to user to copy manually
      alert(`Please copy this text manually:\n\n${text}`);
      
    } catch (error) {
      console.error('Failed to copy text:', error);
      // Final fallback
      alert(`Please copy this text manually:\n\n${text}`);
    }
  };

  const copyAffiliateCode = async () => {
    if (affiliateData?.affiliate_code) {
      await copyToClipboard(affiliateData.affiliate_code);
    }
  };

  const getShareMessage = () => {
    const baseUrl = window.location.origin;
    return `🖥️ Get amazing deals on computers and tech gadgets at DEETECH COMPUTERS! Use my affiliate code "${affiliateData?.affiliate_code}" at checkout for special discounts. I'll earn commission on your purchase too! 🚀 ${baseUrl}/products`;
  };

  const shareAffiliateCode = async () => {
    const shareText = getShareMessage();
    
    // Check if Web Share API is available
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Shop at DEETECH COMPUTERS - Best Tech Deals!',
          text: shareText,
          url: window.location.origin + '/products'
        });
        return; // Successfully shared, exit function
      } catch (error) {
        console.log('Web Share failed, falling back to clipboard:', error);
        // Fall through to clipboard method
      }
    }
    
    // Fallback to clipboard
    await copyToClipboard(shareText);
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      pending: { color: 'orange', label: 'Pending', icon: '⏳' },
      approved: { color: 'blue', label: 'Approved', icon: '✅' },
      paid: { color: 'green', label: 'Paid', icon: '💰' },
      cancelled: { color: 'red', label: 'Cancelled', icon: '❌' }
    };
    
    const config = statusConfig[status] || { color: 'gray', label: status, icon: '❓' };
    return (
      <span className={`affiliate-status-badge ${config.color}`}>
        {config.icon} {config.label}
      </span>
    );
  };

  const getTimeRangeText = () => {
    switch (timeRange) {
      case 'week': return 'This Week';
      case 'month': return 'This Month';
      default: return 'All Time';
    }
  };

  const getFilteredReferralsCount = () => {
    return referrals.length;
  };

  const getPerformanceTier = (lifetimeCommission) => {
    const commission = parseFloat(lifetimeCommission || 0);
    if (commission >= 5000) return { tier: 'Gold', color: 'gold', icon: '🏆' };
    if (commission >= 1000) return { tier: 'Silver', color: 'silver', icon: '🥈' };
    if (commission >= 500) return { tier: 'Bronze', color: 'bronze', icon: '🥉' };
    return { tier: 'Starter', color: 'blue', icon: '🚀' };
  };

  const getReferralTrend = () => {
    if (!affiliateEarnings?.latest_referral_date) return 'no-referrals';
    
    const lastReferralDate = new Date(affiliateEarnings.latest_referral_date);
    const daysSinceLastReferral = Math.floor((new Date() - lastReferralDate) / (1000 * 60 * 60 * 24));
    
    if (daysSinceLastReferral <= 7) return 'active';
    if (daysSinceLastReferral <= 30) return 'moderate';
    return 'inactive';
  };

  if (loading) {
    return (
      <div className="affiliate-container">
        <div className="affiliate-loading-dashboard">
          <div className="affiliate-loading-spinner"></div>
          <p>Loading your comprehensive affiliate dashboard...</p>
        </div>
      </div>
    );
  }

  if (!affiliateData) {
    return (
      <div className="affiliate-container">
        <div className="affiliate-not-affiliate">
          <Gift size={64} />
          <h2>Become an Affiliate</h2>
          <p>Join our affiliate program to start earning commissions on referrals. Earn 5% on every successful referral!</p>
          <a href="/affiliates" className="affiliate-btn affiliate-btn-large">
            Join Affiliate Program
          </a>
        </div>
      </div>
    );
  }

  const performanceTier = getPerformanceTier(affiliateEarnings?.lifetime_commission);
  const referralTrend = getReferralTrend();

  return (
    <div className="affiliate-container">
      <div className="affiliate-dashboard">
        {/* Header */}
        <div className="affiliate-dashboard-header">
          <div className="affiliate-header-content">
            <h1>Affiliate Dashboard</h1>
            <p>Welcome back, {affiliateData.full_name}! Track your comprehensive earnings and performance.</p>
            {affiliateEarnings && (
              <div className="affiliate-performance-indicator">
                <span className={`affiliate-performance-tier-badge ${performanceTier.color}`}>
                  {performanceTier.icon} {performanceTier.tier} Performer
                </span>
                <span className={`affiliate-referral-trend ${referralTrend}`}>
                  {referralTrend === 'active' ? '🔥 Active' : referralTrend === 'moderate' ? '📊 Moderate' : '💤 Needs Activity'}
                </span>
              </div>
            )}
          </div>
          <div className="affiliate-header-actions">
            <button onClick={refreshData} className="affiliate-btn affiliate-btn-secondary" disabled={refreshing}>
              <RefreshCw size={16} className={refreshing ? 'affiliate-spinning' : ''} />
              {refreshing ? 'Refreshing...' : 'Refresh'}
            </button>
            <button onClick={shareAffiliateCode} className="affiliate-btn affiliate-btn-primary">
              <Share2 size={16} />
              Share Your Code
            </button>
          </div>
        </div>

        {/* Enhanced Affiliate Code Card */}
        <div className="affiliate-code-card">
          <div className="affiliate-code-content">
            <div className="affiliate-code-info">
              <h3>Your Affiliate Code</h3>
              <p>Share this code with friends and earn 5% commission on their purchases</p>
              <div className="affiliate-commission-info">
                <span className="affiliate-commission-rate">5% Commission Rate</span>
                <span className="affiliate-commission-note">• Lifetime tracking • Real-time updates</span>
              </div>
            </div>
            <div className="affiliate-code-display">
              <span className="affiliate-code">{affiliateData.affiliate_code}</span>
              <button 
                onClick={copyAffiliateCode}
                className={`affiliate-copy-btn ${copied ? 'affiliate-copied' : ''}`}
                title="Copy to clipboard"
              >
                {copied ? <Check size={16} /> : <Copy size={16} />}
                {copied ? 'Copied!' : 'Copy Code'}
              </button>
            </div>
          </div>
          {affiliateEarnings && (
            <div className="affiliate-code-stats">
              <div className="affiliate-stat-item">
                <Clock size={14} />
                <span>Active since {new Date(affiliateData.created_at).toLocaleDateString()}</span>
              </div>
              <div className="affiliate-stat-item">
                <Award size={14} />
                <span>{performanceTier.tier} Tier Performer</span>
              </div>
              <div className="affiliate-stat-item">
                <Target size={14} />
                <span>{affiliateEarnings.paid_referrals || 0} successful referrals</span>
              </div>
            </div>
          )}
        </div>

        {/* Enhanced Stats Grid with Comprehensive Data */}
        <div className="affiliate-stats-grid">
          <div className="affiliate-stat-card">
            <div className="affiliate-stat-icon affiliate-primary">
              <Users size={24} />
            </div>
            <div className="affiliate-stat-info">
              <h3>{stats.totalReferrals}</h3>
              <p>Total Referrals</p>
              <div className="affiliate-stat-subtext">
                {affiliateEarnings?.paid_referrals || 0} successful • {affiliateEarnings?.pending_referrals || 0} pending
              </div>
            </div>
          </div>

          <div className="affiliate-stat-card">
            <div className="affiliate-stat-icon affiliate-warning">
              <DollarSign size={24} />
            </div>
            <div className="affiliate-stat-info">
              <h3>GH₵ {stats.pendingCommission.toFixed(2)}</h3>
              <p>Pending Commission</p>
              <div className="affiliate-stat-subtext">
                Awaiting order completion
              </div>
            </div>
          </div>

          <div className="affiliate-stat-card">
            <div className="affiliate-stat-icon affiliate-info">
              <ShoppingCart size={24} />
            </div>
            <div className="affiliate-stat-info">
              <h3>GH₵ {stats.approvedCommission.toFixed(2)}</h3>
              <p>Ready for Payout</p>
              <div className="affiliate-stat-subtext">
                Approved commissions
              </div>
            </div>
          </div>

          <div className="affiliate-stat-card">
            <div className="affiliate-stat-icon affiliate-success">
              <Wallet size={24} />
            </div>
            <div className="affiliate-stat-info">
              <h3>GH₵ {stats.totalCommission.toFixed(2)}</h3>
              <p>Total Paid Out</p>
              <div className="affiliate-stat-subtext">
                Commission received
              </div>
            </div>
          </div>

          {/* Additional Stats from Earnings View */}
          {affiliateEarnings && (
            <>
              <div className="affiliate-stat-card">
                <div className="affiliate-stat-icon affiliate-premium">
                  <BarChart3 size={24} />
                </div>
                <div className="affiliate-stat-info">
                  <h3>GH₵ {stats.lifetimeEarnings.toFixed(2)}</h3>
                  <p>Lifetime Generated</p>
                  <div className="affiliate-stat-subtext">
                    All-time commission value
                  </div>
                </div>
              </div>

              <div className="affiliate-stat-card">
                <div className="affiliate-stat-icon affiliate-secondary">
                  <Target size={24} />
                </div>
                <div className="affiliate-stat-info">
                  <h3>{stats.conversionRate}%</h3>
                  <p>Success Rate</p>
                  <div className="affiliate-stat-subtext">
                    Referral conversion
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Performance Overview */}
        {affiliateEarnings && (
          <div className="affiliate-performance-overview">
            <h3>Performance Overview</h3>
            <div className="affiliate-performance-grid">
              <div className="affiliate-performance-card">
                <div className="affiliate-performance-title">Referral Performance</div>
                <div className="affiliate-performance-stats">
                  <div className="affiliate-performance-item">
                    <span className="affiliate-label">Total Referrals:</span>
                    <span className="affiliate-value">{affiliateEarnings.lifetime_referrals || 0}</span>
                  </div>
                  <div className="affiliate-performance-item">
                    <span className="affiliate-label">Successful:</span>
                    <span className="affiliate-value affiliate-success">{affiliateEarnings.paid_referrals || 0}</span>
                  </div>
                  <div className="affiliate-performance-item">
                    <span className="affiliate-label">Pending:</span>
                    <span className="affiliate-value affiliate-warning">{affiliateEarnings.pending_referrals || 0}</span>
                  </div>
                  <div className="affiliate-performance-item">
                    <span className="affiliate-label">Cancelled:</span>
                    <span className="affiliate-value affiliate-danger">{affiliateEarnings.cancelled_referrals || 0}</span>
                  </div>
                </div>
              </div>

              <div className="affiliate-performance-card">
                <div className="affiliate-performance-title">Earnings Breakdown</div>
                <div className="affiliate-performance-stats">
                  <div className="affiliate-performance-item">
                    <span className="affiliate-label">Lifetime Generated:</span>
                    <span className="affiliate-value">GH₵ {(affiliateEarnings.lifetime_commission || 0).toFixed(2)}</span>
                  </div>
                  <div className="affiliate-performance-item">
                    <span className="affiliate-label">Total Paid Out:</span>
                    <span className="affiliate-value affiliate-success">GH₵ {(affiliateEarnings.total_paid_commission || 0).toFixed(2)}</span>
                  </div>
                  <div className="affiliate-performance-item">
                    <span className="affiliate-label">Pending Payout:</span>
                    <span className="affiliate-value affiliate-warning">GH₵ {(affiliateEarnings.pending_commission || 0).toFixed(2)}</span>
                  </div>
                  <div className="affiliate-performance-item">
                    <span className="affiliate-label">Verified Paid:</span>
                    <span className="affiliate-value affiliate-info">GH₵ {(affiliateEarnings.verified_paid_commission || 0).toFixed(2)}</span>
                  </div>
                </div>
              </div>

              <div className="affiliate-performance-card">
                <div className="affiliate-performance-title">Activity Insights</div>
                <div className="affiliate-performance-stats">
                  <div className="affiliate-performance-item">
                    <span className="affiliate-label">Performance Tier:</span>
                    <span className={`affiliate-value affiliate-tier-${performanceTier.color}`}>
                      {performanceTier.tier}
                    </span>
                  </div>
                  <div className="affiliate-performance-item">
                    <span className="affiliate-label">Last Referral:</span>
                    <span className="affiliate-value">
                      {affiliateEarnings.latest_referral_date 
                        ? new Date(affiliateEarnings.latest_referral_date).toLocaleDateString()
                        : 'No referrals yet'
                      }
                    </span>
                  </div>
                  <div className="affiliate-performance-item">
                    <span className="affiliate-label">Success Rate:</span>
                    <span className="affiliate-value affiliate-success">{stats.conversionRate}%</span>
                  </div>
                  <div className="affiliate-performance-item">
                    <span className="affiliate-label">Member Since:</span>
                    <span className="affiliate-value">
                      {new Date(affiliateEarnings.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Time Range Filter */}
        <div className="affiliate-time-filter-section">
          <div className="affiliate-section-header">
            <div>
              <h3>Referral History</h3>
              <p className="affiliate-filter-info">
                Showing {getFilteredReferralsCount()} of {stats.totalReferrals} total referrals {timeRange !== 'all' && `for ${getTimeRangeText().toLowerCase()}`}
              </p>
            </div>
            <div className="affiliate-filter-options">
              <button 
                className={`affiliate-filter-btn ${timeRange === 'week' ? 'affiliate-active' : ''}`}
                onClick={() => setTimeRange('week')}
              >
                This Week
              </button>
              <button 
                className={`affiliate-filter-btn ${timeRange === 'month' ? 'affiliate-active' : ''}`}
                onClick={() => setTimeRange('month')}
              >
                This Month
              </button>
              <button 
                className={`affiliate-filter-btn ${timeRange === 'all' ? 'affiliate-active' : ''}`}
                onClick={() => setTimeRange('all')}
              >
                All Time
              </button>
            </div>
          </div>
        </div>

        {/* Referrals Table */}
        <div className="affiliate-referrals-section">
          {referrals.length === 0 ? (
            <div className="affiliate-no-referrals">
              <Gift size={48} />
              <h3>No Referrals {timeRange !== 'all' ? `This ${timeRange === 'week' ? 'Week' : 'Month'}` : 'Yet'}</h3>
              <p>
                {timeRange !== 'all' 
                  ? `No referrals found for ${getTimeRangeText().toLowerCase()}. Try selecting "All Time" to see all your referrals.`
                  : 'Share your affiliate code to start earning commissions! When someone uses your code to make a purchase, it will appear here.'
                }
              </p>
              <button onClick={shareAffiliateCode} className="affiliate-btn affiliate-btn-primary">
                <Share2 size={16} />
                Share Your Code Now
              </button>
            </div>
          ) : (
            <div className="affiliate-referrals-table-container">
              <div className="affiliate-table-header">
                <div className="affiliate-header-cell">Customer</div>
                <div className="affiliate-header-cell">Order Amount</div>
                <div className="affiliate-header-cell">Commission</div>
                <div className="affiliate-header-cell">Date</div>
                <div className="affiliate-header-cell">Status</div>
              </div>
              <div className="affiliate-table-body">
                {referrals.map((referral) => (
                  <div key={referral.id} className="affiliate-table-row">
                    <div className="affiliate-table-cell affiliate-customer-info">
                      <div className="affiliate-customer-name">{referral.customer_name || 'Customer'}</div>
                      <div className="affiliate-customer-email">{referral.customer_email}</div>
                    </div>
                    <div className="affiliate-table-cell affiliate-order-amount">
                      GH₵ {parseFloat(referral.order_amount || 0).toFixed(2)}
                    </div>
                    <div className="affiliate-table-cell affiliate-commission-info">
                      <div className="affiliate-commission-amount">
                        GH₵ {parseFloat(referral.commission_amount || 0).toFixed(2)}
                      </div>
                      <div className="affiliate-commission-percentage">
                        ({parseFloat(referral.commission_percentage || 5).toFixed(1)}%)
                      </div>
                    </div>
                    <div className="affiliate-table-cell affiliate-referral-date">
                      <Calendar size={14} />
                      {new Date(referral.created_at).toLocaleDateString()}
                    </div>
                    <div className="affiliate-table-cell affiliate-status-cell">
                      {getStatusBadge(referral.status)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Enhanced Help Section */}
        <div className="affiliate-help-section">
          <h3>🚀 Grow Your Earnings</h3>
          <div className="affiliate-help-tips">
            <div className="affiliate-tip-card">
              <Zap size={24} />
              <div className="affiliate-tip-content">
                <h4>Boost Your Performance</h4>
                <p>Reach Gold tier by generating GH₵ 5,000+ in lifetime commissions for exclusive benefits!</p>
                {affiliateEarnings && (
                  <div className="affiliate-tier-progress">
                    <div className="affiliate-progress-bar">
                      <div 
                        className="affiliate-progress-fill" 
                        style={{ 
                          width: `${Math.min(100, (parseFloat(affiliateEarnings.lifetime_commission || 0) / 5000) * 100)}%` 
                        }}
                      ></div>
                    </div>
                    <span className="affiliate-progress-text">
                      GH₵ {(affiliateEarnings.lifetime_commission || 0).toFixed(2)} / GH₵ 5,000
                    </span>
                  </div>
                )}
              </div>
            </div>
            <div className="affiliate-tip-card">
              <Share2 size={24} />
              <div className="affiliate-tip-content">
                <h4>Share on Social Media</h4>
                <p>Post your code on Facebook, Twitter, Instagram, and WhatsApp groups. Share success stories!</p>
              </div>
            </div>
            <div className="affiliate-tip-card">
              <Users size={24} />
              <div className="affiliate-tip-content">
                <h4>Tell Friends & Family</h4>
                <p>Recommend specific products you love. Personal recommendations convert best!</p>
              </div>
            </div>
          </div>
          <div className="affiliate-help-actions">
            <a 
              href="https://chat.whatsapp.com/IUdXjo4kmMvDkDqsyXPWxb" 
              target="_blank" 
              rel="noopener noreferrer"
              className="affiliate-btn affiliate-btn-secondary"
            >
              Join WhatsApp Group
            </a>
            <button onClick={shareAffiliateCode} className="affiliate-btn affiliate-btn-primary">
              <Share2 size={16} />
              Share Code Now
            </button>
          </div>
        </div>

        {/* Enhanced Commission Explanation */}
        <div className="affiliate-commission-guide">
          <h3>💰 How Commissions Work</h3>
          <div className="affiliate-commission-steps">
            <div className="affiliate-step">
              <div className="affiliate-step-number">1</div>
              <div className="affiliate-step-content">
                <h4>Share Your Code</h4>
                <p>Share your unique affiliate code with potential customers</p>
              </div>
            </div>
            <div className="affiliate-step">
              <div className="affiliate-step-number">2</div>
              <div className="affiliate-step-content">
                <h4>Customer Makes Purchase</h4>
                <p>Customer uses your code at checkout</p>
              </div>
            </div>
            <div className="affiliate-step">
              <div className="affiliate-step-number">3</div>
              <div className="affiliate-step-content">
                <h4>Commission Tracked</h4>
                <p>Commission appears as "Pending" in your dashboard</p>
              </div>
            </div>
            <div className="affiliate-step">
              <div className="affiliate-step-number">4</div>
              <div className="affiliate-step-content">
                <h4>Order Completion</h4>
                <p>Commission moves to "Approved" when order is delivered</p>
              </div>
            </div>
            <div className="affiliate-step">
              <div className="affiliate-step-number">5</div>
              <div className="affiliate-step-content">
                <h4>Get Paid</h4>
                <p>Commission is paid out and added to your lifetime earnings</p>
              </div>
            </div>
          </div>
          <div className="affiliate-commission-note">
            <p><strong>Note:</strong> All your earnings are tracked comprehensively in our system. You can see both current performance and lifetime statistics above.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AffiliateDashboard;