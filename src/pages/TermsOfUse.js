import React from 'react';
import { FileText, Shield, User, CreditCard, Package, Clock, AlertTriangle, Mail, Phone } from 'lucide-react';

const TermsOfUse = () => {
  return (
    <div className="container">
      {/* Hero Section */}
      <div className="warranty-hero">
        <div className="hero-content">
          <FileText size={48} className="hero-icon" />
          <h1>DEETECH COMPUTERS Terms of Use</h1>
          <p className="hero-subtitle">
            Please read these terms carefully before using our website, services, or products.
          </p>
        </div>
      </div>

      {/* Quick Overview */}
      <section className="warranty-overview">
        <div className="overview-card">
          <User size={32} />
          <h3>User Responsibilities</h3>
          <p>Your obligations when using our platform</p>
        </div>
        <div className="overview-card">
          <CreditCard size={32} />
          <h3>Secure Transactions</h3>
          <p>Safe and authorized payments only</p>
        </div>
        <div className="overview-card">
          <Shield size={32} />
          <h3>Your Protection</h3>
          <p>Clear terms for your security</p>
        </div>
      </section>

      {/* Acceptance & User Responsibilities */}
      <section className="warranty-details">
        <div className="warranty-section">
          <h2>📝 Terms Overview</h2>
          
          <div className="warranty-card covered">
            <div className="warranty-header">
              <FileText size={24} className="icon-covered" />
              <h3>1. Acceptance of Terms</h3>
            </div>
            <div className="warranty-content">
              <div className="covered-item">
                <Shield size={20} className="icon-covered" />
                <span>By using our website, services, or products, you agree to these Terms of Use</span>
              </div>
              <div className="covered-item">
                <Shield size={20} className="icon-covered" />
                <span>If you do not agree, please discontinue use immediately</span>
              </div>
            </div>
          </div>

          <div className="warranty-card covered">
            <div className="warranty-header">
              <User size={24} className="icon-covered" />
              <h3>2. User Responsibilities</h3>
            </div>
            <div className="warranty-content">
              <div className="covered-item">
                <Shield size={20} className="icon-covered" />
                <span>Maintain confidentiality of your account details</span>
              </div>
              <div className="covered-item">
                <Shield size={20} className="icon-covered" />
                <span>Use the platform only for lawful purposes</span>
              </div>
              <div className="covered-item">
                <Shield size={20} className="icon-covered" />
                <span>Provide accurate, complete, and updated information</span>
              </div>
              <div className="covered-item">
                <Shield size={20} className="icon-covered" />
                <span>Refrain from posting misleading, harmful, or inappropriate content</span>
              </div>
              <div className="note">
                <strong>Note:</strong> We reserve the right to review, edit, or remove content that violates our policies.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Transactions & Payments */}
      <section className="warranty-details">
        <div className="warranty-section">
          <h2>💳 Transactions & Payments</h2>

          <div className="warranty-card covered">
            <div className="warranty-header">
              <CreditCard size={24} className="icon-covered" />
              <h3>3. Secure Transactions</h3>
            </div>
            <div className="warranty-content">
              <div className="covered-item">
                <Shield size={20} className="icon-covered" />
                <span><strong>Official Channels Only:</strong> Use only our official agents or merchant accounts</span>
              </div>
              <div className="covered-item">
                <Shield size={20} className="icon-covered" />
                <span><strong>Currency:</strong> Payments in specified website/invoice currency</span>
              </div>
              <div className="covered-item">
                <Shield size={20} className="icon-covered" />
                <span><strong>No Responsibility:</strong> We're not liable for payments to unauthorized accounts</span>
              </div>
              <div className="covered-item">
                <Shield size={20} className="icon-covered" />
                <span><strong>Fees:</strong> Payment processing fees are your responsibility</span>
              </div>
              <div className="covered-item">
                <Shield size={20} className="icon-covered" />
                <span><strong>Receipts:</strong> Official receipt issued after payment confirmation</span>
              </div>
              <div className="covered-item">
                <AlertTriangle size={20} className="icon-not-covered" />
                <span><strong>Fraud:</strong> Fraudulent transactions result in account suspension and legal action</span>
              </div>
            </div>
          </div>

          <div className="warranty-card covered">
            <div className="warranty-header">
              <Package size={24} className="icon-covered" />
              <h3>4. Product Availability & Pricing</h3>
            </div>
            <div className="warranty-content">
              <div className="covered-item">
                <Shield size={20} className="icon-covered" />
                <span>Prices, specifications, and availability subject to change without notice</span>
              </div>
              <div className="covered-item">
                <Shield size={20} className="icon-covered" />
                <span>Right to correct errors in pricing or descriptions at any time</span>
              </div>
              <div className="covered-item">
                <Shield size={20} className="icon-covered" />
                <span>Orders may be canceled or adjusted for incorrect pricing or stock</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Shipping & Legal */}
      <section className="warranty-details">
        <div className="warranty-section">
          <h2>🚚 Shipping & Legal</h2>

          <div className="warranty-card covered">
            <div className="warranty-header">
              <Package size={24} className="icon-covered" />
              <h3>5. Shipping and Delivery</h3>
            </div>
            <div className="warranty-content">
              <div className="covered-item">
                <Shield size={20} className="icon-covered" />
                <span>Delivery timelines are estimates and may vary</span>
              </div>
              <div className="covered-item">
                <Shield size={20} className="icon-covered" />
                <span>Not liable for delays by couriers or unforeseen circumstances</span>
              </div>
              <div className="covered-item">
                <Shield size={20} className="icon-covered" />
                <span>Inspect packages upon delivery</span>
              </div>
              <div className="covered-item">
                <Clock size={20} className="icon-covered" />
                <span>Report discrepancies within 48 hours</span>
              </div>
            </div>
          </div>

          <div className="warranty-card covered">
            <div className="warranty-header">
              <User size={24} className="icon-covered" />
              <h3>6. Age Restrictions</h3>
            </div>
            <div className="warranty-content">
              <div className="covered-item">
                <Shield size={20} className="icon-covered" />
                <span>Users under 18 need parent/guardian consent</span>
              </div>
              <div className="covered-item">
                <Shield size={20} className="icon-covered" />
                <span>We don't knowingly collect data from minors without consent</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Intellectual Property & Liability */}
      <section className="warranty-details">
        <div className="warranty-section">
          <h2>⚖️ Legal & Intellectual Property</h2>

          <div className="warranty-card covered">
            <div className="warranty-header">
              <FileText size={24} className="icon-covered" />
              <h3>7. Intellectual Property</h3>
            </div>
            <div className="warranty-content">
              <div className="covered-item">
                <Shield size={20} className="icon-covered" />
                <span>All website content is exclusive property of DEETECH COMPUTERS</span>
              </div>
              <div className="covered-item">
                <Shield size={20} className="icon-covered" />
                <span>No copying, reproduction, modification, or distribution without permission</span>
              </div>
            </div>
          </div>

          <div className="warranty-card not-covered">
            <div className="warranty-header">
              <AlertTriangle size={24} className="icon-not-covered" />
              <h3>8. Limitation of Liability</h3>
            </div>
            <div className="warranty-content">
              <div className="not-covered-item">
                <AlertTriangle size={20} className="icon-not-covered" />
                <span>Not liable for indirect, incidental, or consequential damages</span>
              </div>
              <div className="not-covered-item">
                <AlertTriangle size={20} className="icon-not-covered" />
                <span>Not liable for loss of data, profits, or business opportunities</span>
              </div>
              <div className="not-covered-item">
                <AlertTriangle size={20} className="icon-not-covered" />
                <span>Not liable for service interruptions or unauthorized access</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Important Notes */}
      <section className="important-notes">
        <div className="notes-card">
          <AlertTriangle size={32} className="warning-icon" />
          <h3>Important Information</h3>
          <div className="notes-list">
            <div className="note-item">
              <strong>🚨 Report Issues</strong>
              <p>Report unlawful activity immediately to deetechcomputers01@gmail.com</p>
            </div>
            <div className="note-item">
              <strong>⏸️ Account Termination</strong>
              <p>We may suspend accounts for violations, fraud, or unlawful activities</p>
            </div>
            <div className="note-item">
              <strong>🔄 Terms Updates</strong>
              <p>Terms may be updated periodically; continued use means acceptance</p>
            </div>
            <div className="note-item">
              <strong>🔒 Secure Payments</strong>
              <p>Only use official payment channels to avoid fraud</p>
            </div>
          </div>
        </div>
      </section>

      {/* Contact CTA */}
      <section className="about-cta">
        <div className="cta-content">
          <h2>Questions About Our Terms?</h2>
          <p>Contact us for any clarification about our Terms of Use or to report any concerns.</p>
          <div className="cta-actions">
            <a 
              href="mailto:deetechcomputers01@gmail.com" 
              className="btn btn-large"
            >
              Email Support
            </a>
            <a 
              href="https://wa.me/233591755964" 
              target="_blank" 
              rel="noopener noreferrer"
              className="btn btn-secondary"
            >
              WhatsApp Support
            </a>
          </div>
          
        </div>
      </section>
    </div>
  );
};

export default TermsOfUse;