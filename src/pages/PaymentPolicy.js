import React from 'react';
import { CreditCard, Smartphone, CheckCircle, Truck, MessageCircle, Shield } from 'lucide-react';
import '../App.css';
import '../styles/paymentpolicy.css';



const PaymentPolicy = () => {
  return (
    <div className="container">
      {/* Hero Section */}
      <div className="warranty-hero">
        <div className="hero-content">
          <CreditCard size={48} className="hero-icon" />
          <h1>DEETECH Computers Payment Policy</h1>
          <p className="hero-subtitle">
            Secure, convenient payment options for your tech purchases. Your security is our priority.
          </p>
        </div>
      </div>

      {/* Quick Overview */}
      <section className="warranty-overview">
        <div className="overview-card">
          <Shield size={32} />
          <h3>Secure Payments</h3>
          <p>All transactions are protected and verified</p>
        </div>
        <div className="overview-card">
          <Smartphone size={32} />
          <h3>Mobile Money</h3>
          <p>Quick payments via MTN & Telecel</p>
        </div>
        <div className="overview-card">
          <CreditCard size={32} />
          <h3>Bank Transfer</h3>
          <p>Direct bank payments available</p>
        </div>
      </section>

      {/* Payment Methods */}
      <section className="warranty-details">
        <div className="warranty-section">
          <h2>💳 Payment Methods</h2>
          
          {/* Bank Transfer */}
          <div className="warranty-card covered">
            <div className="warranty-header">
              <CreditCard size={24} className="icon-covered" />
              <h3>Bank Transfer</h3>
            </div>
            <div className="warranty-content">
              <div className="payment-details">
                <div className="payment-item">
                  <strong>Bank:</strong>
                  <span>CALBANK</span>
                </div>
                <div className="payment-item">
                  <strong>Account Number:</strong>
                  <span>1400009398769</span>
                </div>
                <div className="payment-item">
                  <strong>Account Name:</strong>
                  <span>DEETEK 360 Enterprise (DEETECH COMPUTERS)</span>
                </div>
              </div>
            </div>
          </div>

          {/* MTN Mobile Money */}
          <div className="warranty-card covered">
            <div className="warranty-header">
              <Smartphone size={24} className="icon-covered" />
              <h3>MTN Mobile Money</h3>
            </div>
            <div className="warranty-content">
              <div className="payment-details">
                <div className="payment-item">
                  <strong>MoMo Number:</strong>
                  <span>0591755964</span>
                </div>
                <div className="payment-item">
                  <strong>Account Name:</strong>
                  <span>Daniel Adjei Mensah (DEETECH COMPUTERS)</span>
                </div>
              </div>
            </div>
          </div>

          {/* Hubtel */}
          <div className="warranty-card covered">
            <div className="warranty-header">
              <Smartphone size={24} className="icon-covered" />
              <h3>Hubtel</h3>
            </div>
            <div className="warranty-content">
              <div className="payment-details">
                <div className="payment-item">
                  <strong>Dial:</strong>
                  <span>*713*5964#</span>
                </div>
                <div className="payment-item">
                  <strong>Account Name:</strong>
                  <span>DEETEK 360 Enterprise (DEETECH COMPUTERS)</span>
                </div>
              </div>
            </div>
          </div>

          {/* Telecel Cash */}
          <div className="warranty-card covered">
            <div className="warranty-header">
              <Smartphone size={24} className="icon-covered" />
              <h3>Telecel (Vodafone) Cash</h3>
            </div>
            <div className="warranty-content">
              <div className="payment-details">
                <div className="payment-item">
                  <strong>Merchant ID:</strong>
                  <span>451444</span>
                </div>
                <div className="payment-item">
                  <strong>Account Name:</strong>
                  <span>DEETEK 360 Enterprise (DEETECH COMPUTERS)</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* After Payment Process */}
      <section className="warranty-process">
        <h2>After Making Payment</h2>
        <div className="process-steps">
          <div className="process-step">
            <div className="step-number">1</div>
            <h3>Make Payment</h3>
            <p>Choose your preferred payment method and complete the transaction</p>
          </div>
          <div className="process-step">
            <div className="step-number">2</div>
            <h3>Take Screenshot</h3>
            <p>Capture the transaction confirmation screen as proof of payment</p>
          </div>
          <div className="process-step">
            <div className="step-number">3</div>
            <h3>Share Details</h3>
            <p>Send screenshot and delivery information via WhatsApp or upload on payment page</p>
          </div>
          <div className="process-step">
            <div className="step-number">4</div>
            <h3>Order Confirmation</h3>
            <p>We'll verify and confirm your order instantly</p>
          </div>
        </div>
      </section>

      {/* Delivery Information */}
      <section className="warranty-details">
        <div className="warranty-section">
          <h2>🚚 Delivery Information</h2>
          
          <div className="warranty-card covered">
            <div className="warranty-header">
              <Truck size={24} className="icon-covered" />
              <h3>Delivery Charges</h3>
            </div>
            <div className="warranty-content">
              <div className="covered-item">
                <CheckCircle size={20} className="icon-covered" />
                <span><strong>Free Delivery</strong> - Available for laptop purchases anywhere in Ghana</span>
              </div>
              <div className="covered-item">
                <CheckCircle size={20} className="icon-covered" />
                <span><strong>Delivery Charges Apply</strong> - For accessories and other products</span>
              </div>
            </div>
          </div>

          {/* Required Information */}
          <div className="warranty-card">
            <div className="warranty-header">
              <MessageCircle size={24} />
              <h3>Required Delivery Information</h3>
            </div>
            <div className="warranty-content">
              <div className="info-form">
                <div className="info-item">
                  <strong>Full Name:</strong>
                  <span>Your complete name as on ID</span>
                </div>
                <div className="info-item">
                  <strong>Phone Number:</strong>
                  <span>Active contact number</span>
                </div>
                <div className="info-item">
                  <strong>Region:</strong>
                  <span>Your region in Ghana</span>
                </div>
                <div className="info-item">
                  <strong>Town/City:</strong>
                  <span>Your specific town or city</span>
                </div>
                <div className="info-item">
                  <strong>Delivery Address:</strong>
                  <span>Complete address for delivery</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Cost Saving Tip */}
      <section className="important-notes">
        <div className="notes-card">
          <CreditCard size={32} className="warning-icon" />
          <h3>Save on Transaction Charges</h3>
          <div className="notes-list">
            <div className="note-item">
              <strong>💰 Reduce Fees with Cash-Out</strong>
              <p>Authorize a cash-out payment directly to our Certified accounts for faster and cheaper transactions</p>
            </div>
            <div className="note-item">
              <strong>⚡ Instant Confirmation</strong>
              <p>Cash-out payments are processed instantly with lower fees compared to standard transfers</p>
            </div>
          </div>
        </div>
      </section>
{/* Contact CTA */}
      <section className="about-cta">
        <div className="cta-content">
          <h2>Need Payment Assistance?</h2>
          <p>Our team is here to help with any payment questions or confirmation issues.</p>
          <div className="cta-actions">
            
            <a 
              href="https://wa.me/233591755964" 
              target="_blank" 
              rel="noopener noreferrer"
              className="btn btn-secondary"
            >
              Contact Us
            </a>

          </div>
        </div>
      </section>
    </div>
  );
};
export default PaymentPolicy;