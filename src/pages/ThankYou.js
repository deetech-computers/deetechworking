import React, { useState, useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { CheckCircle, Package, Truck, Clock, Gift, Share2 } from 'lucide-react';
import '../App.css';
import '../styles/thankyou.css';

const ThankYou = () => {
  const location = useLocation();
  const { user } = useAuth();
  const [orderId, setOrderId] = useState('');
  const [showAccountPrompt, setShowAccountPrompt] = useState(false);
  const [affiliateData, setAffiliateData] = useState(null);

  useEffect(() => {
    // Add specific class to body for thank you page
    document.body.classList.add('thank-you-page-open');
    
    if (location.state?.orderId) {
      setOrderId(location.state.orderId);
    }

    // Check for affiliate referral data
    if (location.state?.affiliateCode && location.state?.commissionAmount) {
      setAffiliateData({
        code: location.state.affiliateCode,
        commissionAmount: location.state.commissionAmount
      });
    }

    // Show account creation prompt for guest users
    if (!user) {
      setShowAccountPrompt(true);
    }

    // Cleanup on component unmount
    return () => {
      document.body.classList.remove('thank-you-page-open');
    };
  }, [location.state, user]);

  const shareOrder = async () => {
    const shareText = `I just ordered from DEETECH COMPUTERS! 🎉 Great service and quality tech products. Check them out: ${window.location.origin}/products`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'My DEETECH Order',
          text: shareText,
          url: window.location.origin + '/products'
        });
      } catch (error) {
        console.log('Error sharing:', error);
      }
    } else {
      // Fallback: copy to clipboard
      try {
        await navigator.clipboard.writeText(shareText);
        alert('Order details copied to clipboard! Share with your friends.');
      } catch (error) {
        console.log('Clipboard error:', error);
        // Final fallback
        prompt('Copy this message to share:', shareText);
      }
    }
  };

  return (
    <div className="container">
      <div className="thank-you-page">
        <div className="success-header">
          <CheckCircle className="success-icon" size={80} />
          <h1>Thank You for Your Order!</h1>
          <p className="order-number">Order #: {orderId || 'DT' + Date.now().toString().slice(-6)}</p>
          <p className="success-message">
            Your order has been received and is being processed. You'll receive a confirmation email shortly.
          </p>
        </div>

        {/* Affiliate Referral Success Section */}
        {affiliateData && (
          <div className="affiliate-referral-success">
            <div className="referral-header">
              <Gift className="referral-icon" size={32} />
              <h2>You Supported a Friend! 🎉</h2>
            </div>
            <div className="referral-details">
              <div className="commission-card">
                <div className="commission-amount">
                  GH₵ {affiliateData.commissionAmount.toFixed(2)}
                </div>
                <div className="commission-label">Commission Earned</div>
                <p className="commission-note">
                  Your friend will receive this commission once your order is confirmed. 
                  Thank you for supporting them!
                </p>
              </div>
              
              <div className="referral-actions">
                <button onClick={shareOrder} className="btn btn-secondary">
                  <Share2 size={16} />
                  Share Your Experience
                </button>
                <p className="share-encouragement">
                  Tell others about your DEETECH experience and help them discover great tech products!
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Become an Affiliate CTA */}
        {!affiliateData && user && (
          <div className="become-affiliate-cta">
            <div className="cta-content">
              <Gift size={24} />
              <div>
                <h3>Want to Earn Like Your Friend?</h3>
                <p>Become a DEETECH affiliate and earn 5% commission when your friends shop using your code!</p>
              </div>
              <Link to="/affiliates" className="btn btn-secondary">
                Become an Affiliate
              </Link>
            </div>
          </div>
        )}

        {showAccountPrompt && (
          <div className="account-prompt">
            <h3>Create an Account</h3>
            <p>Create an account to track your orders and save your information for faster checkout.</p>
            <Link to="/login" className="btn btn-large">
              Create Account / Login
            </Link>
          </div>
        )}

        <div className="order-timeline">
          <h2>What happens next?</h2>
          <div className="timeline-steps">
            <div className="timeline-step">
              <div className="step-icon">
                <Package size={24} />
              </div>
              <div className="step-content">
                <h3>Order Confirmation</h3>
                <p>We'll verify your payment and send order confirmation within 2 hours</p>
              </div>
            </div>
            
            <div className="timeline-step">
              <div className="step-icon">
                <Clock size={24} />
              </div>
              <div className="step-content">
                <h3>Processing</h3>
                <p>Your order will be processed and prepared for delivery</p>
              </div>
            </div>
            
            <div className="timeline-step">
              <div className="step-icon">
                <Truck size={24} />
              </div>
              <div className="step-content">
                <h3>Delivery</h3>
                <p>Free delivery within 2-3 business days in your region</p>
              </div>
            </div>
          </div>
        </div>

        <div className="support-info">
          <h3>Need Help?</h3>
          <p>If you have any questions about your order, contact us at:</p>
          <div className="contact-details">
            <p>📧 deetechcomputers01@gmail.com</p>
            <p>📞 +233 591 755 964</p>
          </div>
        </div>

        <div className="action-buttons">
          <Link to="/products" className="btn btn-secondary btn-large">
            Continue Shopping
          </Link>
          {user && (
            <Link to="/account" className="btn btn-large">
              View My Orders
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};

export default ThankYou;