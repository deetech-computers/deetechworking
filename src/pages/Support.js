import React from 'react';
import { 
  Phone, 
  Mail, 
  MessageCircle, 
  Clock, 
  MapPin, 
  HelpCircle,
  Truck,
  Shield,
  Users,
  Heart
} from 'lucide-react';
import '../App.css';
import '../styles/support.css';

const Support = () => {
  return (
    <div className="container">
      {/* Hero Section */}
      <div className="support-hero">
        <div className="hero-content">
          <h1>Customer Support</h1>
          <p className="hero-subtitle">
            We're Here to Help You
          </p>
          <p className="hero-description">
            At DEETECH COMPUTERS, your satisfaction is our priority. 
            Get in touch with our support team for any questions, technical assistance, 
            or after-sales service.
          </p>
        </div>
      </div>

      {/* Contact Methods */}
      <section className="contact-methods">
        <h2>Get in Touch</h2>
        <div className="contact-grid">
          <div className="contact-card">
            <Phone size={32} className="contact-icon" />
            <h3>Phone Support</h3>
            <p className="contact-detail">+233 59 175 5964</p>
            <p className="contact-description">
              Call us for immediate assistance with orders, products, or technical support
            </p>
            <a href="tel:+233591755964" className="contact-link">
              Call Now
            </a>
          </div>

          <div className="contact-card">
            <MessageCircle size={32} className="contact-icon" />
            <h3>WhatsApp</h3>
            <p className="contact-detail">+233 59 175 5964</p>
            <p className="contact-description">
              Chat with us on WhatsApp for quick responses and easy file sharing
            </p>
            <a 
              href="https://wa.me/233591755964" 
              target="_blank" 
              rel="noopener noreferrer"
              className="contact-link"
            >
              Start Chat
            </a>
          </div>

          <div className="contact-card">
            <Mail size={32} className="contact-icon" />
            <h3>Email Support</h3>
            <p className="contact-detail">deetechcomputers01@gmil.com</p>
            <p className="contact-description">
              Send us detailed inquiries and we'll respond within 24 hours
            </p>
            <a href="mailto:support@deetechcomputers.com" className="contact-link">
              Send Email
            </a>
          </div>
        </div>
      </section>

      {/* Support Services */}
      <section className="support-services">
        <h2>Our Support Services</h2>
        <div className="services-grid">
          <div className="service-card">
            <Shield size={32} />
            <h3>Warranty Support</h3>
            <p>Comprehensive warranty services and product protection for all your purchases</p>
          </div>
          <div className="service-card">
            <HelpCircle size={32} />
            <h3>Technical Assistance</h3>
            <p>Expert help with setup, troubleshooting, and technical issues</p>
          </div>
          <div className="service-card">
            <Truck size={32} />
            <h3>Delivery Support</h3>
            <p>Track your orders and get assistance with nationwide delivery across Ghana</p>
          </div>
          <div className="service-card">
            <Users size={32} />
            <h3>Product Consultation</h3>
            <p>Personalized advice to help you choose the perfect tech solution</p>
          </div>
        </div>
      </section>

      {/* Business Hours & Info */}
      <section className="business-info">
        <div className="info-grid">
          <div className="info-card">
            <Clock size={32} className="info-icon" />
            <h3>Business Hours</h3>
            <div className="hours-list">
              <div className="hour-item">
                <span>Monday - Friday:</span>
                <span>8:00 AM - 6:00 PM</span>
              </div>
              <div className="hour-item">
                <span>Saturday:</span>
                <span>9:00 AM - 5:00 PM</span>
              </div>
              <div className="hour-item">
                <span>Sunday:</span>
                <span>Closed</span>
              </div>
            </div>
          </div>

          <div className="info-card">
            <MapPin size={32} className="info-icon" />
            <h3>Service Coverage</h3>
            <ul className="coverage-list">
              <li>🇬🇭 Kumasi & Ashanti Region(main Office)</li>
               <li>🇬🇭 Available Across Ghana  </li>
              <li>🇬🇭 Nationwide Delivery  </li>
              <li>🇬🇭 Free Shipping Nationwide</li>
            </ul>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="faq-section">
        <h2>Frequently Asked Questions</h2>
        <div className="faq-grid">
          <div className="faq-item">
            <h3>What is your return policy?</h3>
            <p>
              We offer a 7-day return policy for defective products. Items must be in original 
              condition with all accessories. Contact support to initiate a return.
            </p>
          </div>

          <div className="faq-item">
            <h3>Do you offer warranty on products?</h3>
            <p>
              Yes, all our products come with warranty protection. The duration varies by product 
              category. Check product pages for specific warranty details.
            </p>
          </div>

          <div className="faq-item">
            <h3>How long does delivery take?</h3>
            <p>
              Within Kumasi: 1-2 hours. Other regions: 4-24 hours hours. 
              Same-day delivery available for urgent orders in Kumasi.
            </p>
          </div>

          <div className="faq-item">
            <h3>Do you support bulk orders for businesses?</h3>
            <p>
              Absolutely! We provide customized tech solutions and bulk pricing for businesses 
              and organizations. Contact us for business inquiries.
            </p>
          </div>

          <div className="faq-item">
            <h3>What payment methods do you accept?</h3>
            <p>
              We accept mobile money (MTN, Vodafone, Hubtel), bank transfers, and cash on 
              delivery in selected areas.
            </p>
          </div>

          <div className="faq-item">
            <h3>Can I get technical support after purchase?</h3>
            <p>
              Yes, we provide comprehensive after-sales support including setup assistance, 
              troubleshooting, and warranty services for all products.
            </p>
          </div>
        </div>
      </section>

      {/* Why Choose Our Support */}
      <section className="support-features">
        <h2>Why Trust Our Support?</h2>
        <div className="features-grid">
          <div className="feature-card">
            <Clock size={32} />
            <h3>Fast Response</h3>
            <p>Quick order processing and timely responses to all your inquiries</p>
          </div>
          <div className="feature-card">
            <Heart size={32} />
            <h3>Customer First</h3>
            <p>We prioritize your satisfaction with personalized service and support</p>
          </div>
          <div className="feature-card">
            <Users size={32} />
            <h3>Expert Team</h3>
            <p>Knowledgeable staff ready to provide the best technical assistance</p>
          </div>
          <div className="feature-card">
            <Shield size={32} />
            <h3>Reliable Service</h3>
            <p>Quality guaranteed with comprehensive warranty and after-sales support</p>
          </div>
        </div>
      </section>

      {/* Emergency Support */}
      <section className="emergency-support">
        <div className="emergency-content">
          <h2>Need Immediate Assistance?</h2>
          <p>
            For urgent technical issues or order emergencies, contact us directly for 
            immediate support.
          </p>
          <div className="emergency-actions">
            <a href="tel:+233591755964" className="btn btn-large btn-primary">
              <Phone size={20} />
              Call Now: +233 59 175 5964
            </a>
            <a 
              href="https://wa.me/233591755964" 
              target="_blank" 
              rel="noopener noreferrer"
              className="btn btn-large btn-secondary"
            >
              <MessageCircle size={20} />
              WhatsApp Support
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Support;