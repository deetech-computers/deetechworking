import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../config/supabase';
import '../App.css';
import '../styles/affiliates.css';
import '../styles/affiliateregistration.css';

import { 
  Users, TrendingUp, DollarSign, Share2, MessageCircle, ArrowRight, Gift, 
  Check, Copy, ShoppingCart, Wallet, Target, Award, BarChart3 
} from 'lucide-react';
import AffiliateRegistration from '../components/AffiliateRegistration';




// Safe clipboard utility with multiple fallbacks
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

const Affiliates = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('info');
  const [copied, setCopied] = useState(false);
  const [affiliateData, setAffiliateData] = useState(null);
  const [affiliateEarnings, setAffiliateEarnings] = useState(null);
  const [stats, setStats] = useState({
    totalReferrals: 0,
    pendingCommission: 0,
    totalCommission: 0,
    approvedCommission: 0,
    lifetimeEarnings: 0,
    conversionRate: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadAffiliateData();
    } else {
      setLoading(false);
    }
  }, [user]);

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
        setAffiliateEarnings(null);
      } else {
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
      }

    } catch (error) {
      console.error('Error loading affiliate data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getPerformanceTier = (lifetimeCommission) => {
    const commission = parseFloat(lifetimeCommission || 0);
    if (commission >= 5000) return { tier: 'Gold', color: 'gold', icon: '🏆' };
    if (commission >= 1000) return { tier: 'Silver', color: 'silver', icon: '🥈' };
    if (commission >= 500) return { tier: 'Bronze', color: 'bronze', icon: '🥉' };
    return { tier: 'Starter', color: 'blue', icon: '🚀' };
  };

  // FIXED: Copy group link with safe clipboard
  const copyGroupLink = async () => {
    const success = await safeCopyToClipboard('https://chat.whatsapp.com/IUdXjo4kmMvDkDqsyXPWxb');
    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } else {
      // Show alternative message if clipboard failed
      console.log('Clipboard copy failed, user may need to copy manually');
    }
  };

  // FIXED: Copy affiliate code with safe clipboard
  const copyAffiliateCode = async (code) => {
    const success = await safeCopyToClipboard(code);
    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } else {
      // Show alternative message if clipboard failed
      console.log('Clipboard copy failed, user may need to copy manually');
    }
  };

  const performanceTier = getPerformanceTier(affiliateEarnings?.lifetime_commission);

  return (
     <div className="affiliate-tabs">
    <div className="container">
      {/* Navigation Tabs */}
      <div className="affiliate-tabs">
        <button 
          className={`tab-button ${activeTab === 'info' ? 'active' : ''}`}
          onClick={() => setActiveTab('info')}
        >
          Program Info
        </button>
        {user && affiliateData && (
          <button 
            className={`tab-button ${activeTab === 'stats' ? 'active' : ''}`}
            onClick={() => setActiveTab('stats')}
          >
            My Performance
          </button>
        )}
        {user && (
          <button 
            className={`tab-button ${activeTab === 'register' ? 'active' : ''}`}
            onClick={() => setActiveTab('register')}
          >
            {affiliateData ? 'My Account' : 'Join Program'}
          </button>
        )}
      </div>

      {activeTab === 'info' ? (
        <>
          {/* Hero Section */}
          <div className="affiliates-hero">
            <div className="hero-content">
              <h1>Join DEETECH Affiliates Program</h1>
              <p className="hero-subtitle">
                Earn <strong>5% Commission</strong> on every sale by referring customers to quality tech products
              </p>
              <p className="hero-description">
                Turn your network into earnings. Share our premium computers and accessories, 
                and get rewarded for every successful referral. Automated tracking, instant payouts.
              </p>
              
              <div className="hero-actions">
                {user ? (
                  affiliateData ? (
                    <button 
                      onClick={() => setActiveTab('stats')}
                      className="btn btn-large"
                    >
                      <TrendingUp size={20} />
                      View My Performance
                    </button>
                  ) : (
                    <button 
                      onClick={() => setActiveTab('register')}
                      className="btn btn-large"
                    >
                      <Gift size={20} />
                      Get Your Affiliate Code
                    </button>
                  )
                ) : (
                  <Link to="/login" className="btn btn-large">
                    <Users size={20} />
                    Sign In to Join
                  </Link>
                )}
                
                <div className="group-link-section">
                  <a 
                    href="https://chat.whatsapp.com/IUdXjo4kmMvDkDqsyXPWxb" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="btn btn-large btn-secondary"
                  >
                    <Users size={20} />
                    Join Affiliate Group
                  </a>
                  <button 
                    onClick={copyGroupLink}
                    className="copy-link-btn"
                    title="Copy group link"
                  >
                    {copied ? <Check size={16} /> : <Copy size={16} />}
                  </button>
                </div>
              </div>

              {!user && (
                <div className="guest-notice">
                  <small>Already have an account? <Link to="/login">Sign in</Link> to get your affiliate code instantly.</small>
                </div>
              )}
            </div>
            
            <div className="hero-visual">
              <div className="earning-card">
                <DollarSign size={24} />
                <h3>Earn</h3>
                <div className="earning-amount">5% Commission</div>
                <p>On Every Sale</p>
                <div className="commission-example">
                  <small>Example: GHC 3,000 order = GHC 150 commission</small>
                </div>
              </div>
            </div>
          </div>

          {/* How It Works Section */}
          <section className="how-it-works">
            <h2>How It Works</h2>
            <div className="steps-grid">
              <div className="step-card">
                <div className="step-number">1</div>
                <Gift size={32} />
                <h3>Get Your Code</h3>
                <p>Register as an affiliate and receive your unique 6-character referral code</p>
              </div>
              
              <div className="step-card">
                <div className="step-number">2</div>
                <Share2 size={32} />
                <h3>Share Your Code</h3>
                <p>Share your code with friends, family, or on social media</p>
              </div>
              
              <div className="step-card">
                <div className="step-number">3</div>
                <DollarSign size={32} />
                <h3>Earn Automatically</h3>
                <p>When someone uses your code at checkout, you earn 5% commission Instantly</p>
              </div>
            </div>
          </section>

          {/* Commission Structure */}
          <section className="commission-section">
            <h2>Simple & Automated Commission Plan</h2>
            <p className="section-subtitle">Earn 5% on every sale - no tiers, no limits!</p>
            
            <div className="commission-examples">
              <div className="example-card">
                <div className="example-header">
                  <h3>Sample Earnings</h3>
                </div>
                <div className="example-list">
                  <div className="example-item">
                    <span className="product">Basic Laptop</span>
                    <span className="price">GHC 2,500</span>
                    <span className="commission">→ GHC 125</span>
                  </div>
                  <div className="example-item">
                    <span className="product">Gaming PC</span>
                    <span className="price">GHC 4,000</span>
                    <span className="commission">→ GHC 200</span>
                  </div>
                  <div className="example-item">
                    <span className="product">Premium Setup</span>
                    <span className="price">GHC 6,000</span>
                    <span className="commission">→ GHC 300</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Why Join Section */}
          <section className="benefits-section">
            <h2>Why Join DEETECH Affiliates?</h2>
            <div className="benefits-grid">
              <div className="benefit-card">
                <div className="benefit-icon">💸</div>
                <h3>5% Flat Commission</h3>
                <p>Simple, straightforward earnings on every sale - no complex tiers</p>
              </div>
              
              <div className="benefit-card">
                <div className="benefit-icon">⚡</div>
                <h3>Instant Tracking</h3>
                <p>Real-time dashboard to track your referrals and earnings</p>
              </div>
              
              <div className="benefit-card">
                <div className="benefit-icon">🛡️</div>
                <h3>Quality Products</h3>
                <p>Represent premium, reliable tech products that customers trust</p>
              </div>
              
              <div className="benefit-card">
                <div className="benefit-icon">📱</div>
                <h3>Easy to Share</h3>
                <p>Simple code system - no complex links to manage</p>
              </div>
              
              <div className="benefit-card">
                <div className="benefit-icon">👥</div>
                <h3>Support Community</h3>
                <p>Join our WhatsApp group for tips and support</p>
              </div>
              
              <div className="benefit-card">
                <div className="benefit-icon">📈</div>
                <h3>Unlimited Earnings</h3>
                <p>No caps on how much you can earn</p>
              </div>
            </div>
          </section>

          {/* CTA Section */}
          <section className="cta-section">
            <div className="cta-content">
              <h2>Start Earning Today!</h2>
              <p>Join our growing affiliate community. Get your unique code and start earning commissions immediately.</p>
              
              <div className="cta-actions">
                {user ? (
                  affiliateData ? (
                    <button 
                      onClick={() => setActiveTab('stats')}
                      className="btn btn-large"
                    >
                      <TrendingUp size={20} />
                      View My Performance
                      <ArrowRight size={16} />
                    </button>
                  ) : (
                    <button 
                      onClick={() => setActiveTab('register')}
                      className="btn btn-large"
                    >
                      <Gift size={20} />
                      Get Your Affiliate Code
                      <ArrowRight size={16} />
                    </button>
                  )
                ) : (
                  <Link to="/login" className="btn btn-large">
                    <Users size={20} />
                    Sign In to Get Started
                    <ArrowRight size={16} />
                  </Link>
                )}
                
                <div className="cta-links">
                  <a 
                    href="https://wa.me/233591755964" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="btn btn-secondary"
                  >
                    <MessageCircle size={16} />
                    Questions? Chat Us
                  </a>
                  
                  <Link to="/products" className="btn btn-outline">
                    Browse Products
                  </Link>
                </div>
              </div>
            </div>
          </section>

          {/* FAQ Section */}
          <section className="faq-section">
            <h2>Frequently Asked Questions</h2>
            <div className="faq-grid">
              <div className="faq-item">
                <h3>How do I get started?</h3>
                <p>Sign in to your account, register as an affiliate, and you'll instantly receive your unique referral code to start sharing.</p>
              </div>
              
              <div className="faq-item">
                <h3>How are commissions paid?</h3>
                <p>Commissions are paid instantly via mobile money to your registered Ghana number.</p>
              </div>
              
              <div className="faq-item">
                <h3>Is there any cost to join?</h3>
                <p>Absolutely free! No registration fees. You only earn - you never pay.</p>
              </div>
              
              <div className="faq-item">
                <h3>Can I track my referrals?</h3>
                <p>Yes! Once registered, you'll have access to a dashboard showing all your referrals and earnings.</p>
              </div>

              <div className="faq-item">
                <h3>What if someone forgets to use my code?</h3>
                <p>Unfortunately, we can only track sales where the code is entered at checkout. Make sure to remind people to use your code!</p>
              </div>

              <div className="faq-item">
                <h3>How long does the code last?</h3>
                <p>Your affiliate code is permanent and never expires as long as your account remains active.</p>
              </div>
            </div>
          </section>
        </>
      ) : activeTab === 'stats' ? (
        /* Affiliate Performance Stats Section */
        <div className="affiliate-performance-page">
          <div className="page-header">
            <h1>My Affiliate Performance</h1>
            <p>Track your comprehensive earnings and referral statistics</p>
            {affiliateData && (
              <div className="affiliate-code-badge">
                Your Code: <strong>{affiliateData.affiliate_code}</strong>
              </div>
            )}
          </div>

          {loading ? (
            <div className="loading-state">
              <div className="loading-spinner"></div>
              <p>Loading your performance data...</p>
            </div>
          ) : (
            <>
              {/* Performance Overview Cards */}
              <div className="performance-stats-grid">
                <div className="stat-card primary">
                  <div className="stat-icon">
                    <Users size={24} />
                  </div>
                  <div className="stat-content">
                    <h3>{stats.totalReferrals}</h3>
                    <p>Total Referrals</p>
                    <div className="stat-subtext">
                      {affiliateEarnings?.paid_referrals || 0} successful • {affiliateEarnings?.pending_referrals || 0} pending
                    </div>
                  </div>
                </div>

                <div className="stat-card warning">
                  <div className="stat-icon">
                    <DollarSign size={24} />
                  </div>
                  <div className="stat-content">
                    <h3>GH₵ {stats.pendingCommission.toFixed(2)}</h3>
                    <p>Pending Commission</p>
                    <div className="stat-subtext">
                      Awaiting order completion
                    </div>
                  </div>
                </div>

                <div className="stat-card success">
                  <div className="stat-icon">
                    <ShoppingCart size={24} />
                  </div>
                  <div className="stat-content">
                    <h3>GH₵ {stats.approvedCommission.toFixed(2)}</h3>
                    <p>Ready for Payout</p>
                    <div className="stat-subtext">
                      Approved commissions
                    </div>
                  </div>
                </div>

                <div className="stat-card info">
                  <div className="stat-icon">
                    <Wallet size={24} />
                  </div>
                  <div className="stat-content">
                    <h3>GH₵ {stats.totalCommission.toFixed(2)}</h3>
                    <p>Total Paid Out</p>
                    <div className="stat-subtext">
                      Commission received
                    </div>
                  </div>
                </div>

                <div className="stat-card premium">
                  <div className="stat-icon">
                    <BarChart3 size={24} />
                  </div>
                  <div className="stat-content">
                    <h3>GH₵ {stats.lifetimeEarnings.toFixed(2)}</h3>
                    <p>Lifetime Generated</p>
                    <div className="stat-subtext">
                      Excludes cancelled orders
                    </div>
                  </div>
                </div>

                <div className="stat-card secondary">
                  <div className="stat-icon">
                    <Target size={24} />
                  </div>
                  <div className="stat-content">
                    <h3>{stats.conversionRate}%</h3>
                    <p>Success Rate</p>
                    <div className="stat-subtext">
                      Referral conversion
                    </div>
                  </div>
                </div>
              </div>

              {/* Performance Tier & Additional Info */}
              {affiliateEarnings && (
                <div className="performance-details">
                  <div className="detail-card">
                    <h3>Performance Tier</h3>
                    <div className={`tier-badge ${performanceTier.color}`}>
                      {performanceTier.icon} {performanceTier.tier} Performer
                    </div>
                    <p>Reach Gold tier at GH₵ 5,000 lifetime commissions</p>
                    <div className="tier-progress">
                      <div className="progress-bar">
                        <div 
                          className="progress-fill" 
                          style={{ 
                            width: `${Math.min(100, (parseFloat(affiliateEarnings.lifetime_commission || 0) / 5000) * 100)}%` 
                          }}
                        ></div>
                      </div>
                      <span className="progress-text">
                        GH₵ {(affiliateEarnings.lifetime_commission || 0).toFixed(2)} / GH₵ 5,000
                      </span>
                    </div>
                  </div>

                  <div className="detail-card">
                    <h3>Referral Breakdown</h3>
                    <div className="breakdown-stats">
                      <div className="breakdown-item">
                        <span>Total Referrals:</span>
                        <strong>{affiliateEarnings.lifetime_referrals || 0}</strong>
                      </div>
                      <div className="breakdown-item">
                        <span>Successful Referrals:</span>
                        <strong className="text-success">{affiliateEarnings.paid_referrals || 0}</strong>
                      </div>
                      <div className="breakdown-item">
                        <span>Pending Approval:</span>
                        <strong className="text-warning">{affiliateEarnings.pending_referrals || 0}</strong>
                      </div>
                      <div className="breakdown-item">
                        <span>Cancelled Referrals:</span>
                        <strong className="text-danger">{affiliateEarnings.cancelled_referrals || 0}</strong>
                      </div>
                      <div className="breakdown-item">
                        <span>Last Referral:</span>
                        <strong>
                          {affiliateEarnings.latest_referral_date 
                            ? new Date(affiliateEarnings.latest_referral_date).toLocaleDateString()
                            : 'No referrals yet'
                          }
                        </strong>
                      </div>
                    </div>
                  </div>
                </div>
              )}

            {/* Action Buttons */}
<div className="performance-actions">
  <Link to="/affiliate-dashboard" className="btn btn-large">
    <TrendingUp size={20} />
    View Detailed Dashboard
  </Link>
  <button onClick={() => setActiveTab('register')} className="btn btn-secondary">
    Manage Account
  </button>
  <a 
    href="https://chat.whatsapp.com/IUdXjo4kmMvDkDqsyXPWxb" 
    target="_blank" 
    rel="noopener noreferrer"
    className="btn btn-outline"
  >
    <Users size={16} />
    Join Support Group
  </a>
</div>
            </>
          )}
        </div>
              ) : (
        /* Affiliate Registration Section */
        <div className="affiliate-registration-page">
          <div className="page-header">
            <h1>
              {affiliateData ? 'My Affiliate Account' : 'Become a DEETECH Affiliate'}
            </h1>
            <p>
              {affiliateData 
                ? 'Manage your affiliate account and track your earnings'
                : 'Get your unique referral code and start earning 5% commission on every sale'
              }
            </p>
          </div>

          {affiliateData ? (
            <div className="affiliate-success">
              <div className="success-header">
                <div className="success-icon">🎉</div>
                <h2>Welcome to DEETECH Affiliates!</h2>
              </div>
              
              <div className="affiliate-info">
                <div className="info-card">
                  <h4>Your Affiliate Code</h4>
                  <div className="code-display">
                    <span className="affiliate-code">{affiliateData.affiliate_code}</span>
                    <button 
                      onClick={() => copyAffiliateCode(affiliateData.affiliate_code)}
                      className="copy-btn"
                      title="Copy code"
                    >
                      {copied ? <Check size={16} /> : <Copy size={16} />}
                    </button>
                  </div>
                  <p>Share this code with friends and earn 5% commission on their purchases!</p>
                </div>

                <div className="affiliate-stats">
                  <div className="stat">
                    <span className="stat-label">Total Referrals</span>
                    <span className="stat-value">{stats.totalReferrals}</span>
                  </div>
                  <div className="stat">
                    <span className="stat-label">Total Commission</span>
                    <span className="stat-value">GH₵ {stats.lifetimeEarnings.toFixed(2)}</span>
                  </div>
                </div>

                <div className="affiliate-instructions">
                  <h5>How It Works:</h5>
                  <ul>
                    <li>Share your unique code with friends and family</li>
                    <li>When they make a purchase, they enter your code at checkout</li>
                    <li>You earn 5% commission on their order total</li>
                    <li>Commission is paid out Instantly via mobile money</li>
                  </ul>
                </div>
              </div>
            </div>
          ) : (
            <AffiliateRegistration />
          )}
          
          <div className="additional-info">
            <div className="info-card">
              <h3>💡 Pro Tips for Success</h3>
              <ul>
                <li>Share your code on social media with product recommendations</li>
                <li>Include your code when recommending products to friends</li>
                <li>Join our WhatsApp group for marketing materials and tips</li>
                <li>Be genuine - recommend products you truly believe in</li>
              </ul>
            </div>
            
            <div className="support-card">
              <h3>Need Help?</h3>
              <p>Join our affiliate community for support and tips:</p>
              <a 
                href="https://chat.whatsapp.com/IUdXjo4kmMvDkDqsyXPWxb" 
                target="_blank" 
                rel="noopener noreferrer"
                className="btn btn-secondary"
              >
                <Users size={16} />
                Join WhatsApp Group
              </a>
            </div>
          </div>
        </div>
      )}
</div>
    </div>
  );
};

export default Affiliates;