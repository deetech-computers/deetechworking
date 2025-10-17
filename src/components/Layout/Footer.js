import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, MessageCircle } from 'lucide-react';

const Footer = () => {
  const handleEmailClick = () => {
    window.location.href = 'mailto:deetechcomputers01@gmail.com';
  };

  const handleWhatsAppClick = (phoneNumber) => {
    const message = "Hello DEETECH COMPUTERS! I'm interested in your products and would like more information.";
    const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
  };

  const handlePhoneClick = (phoneNumber) => {
    window.location.href = `tel:${phoneNumber}`;
  };

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-content">
          {/* Company Info */}
          <div className="footer-section">
            <div className="footer-brand">
              <h3>DEETECH COMPUTERS</h3>
              <div className="accent-line"></div>
            </div>
            <p>Your trusted partner for quality laptops, phones, and accessories in Ghana.</p>
          </div>
          
          {/* Quick Links and Policies side by side */}
          <div className="footer-columns">
            <div className="footer-section">
              <h4>Quick Links</h4>
              <ul>
                <li><Link to="/">Home</Link></li>
                <li><Link to="/products">Products</Link></li>
                <li><Link to="/cart">Cart</Link></li>
                <li><Link to="/account">My Account</Link></li>
                <li><Link to="/affiliates">Affiliates Program</Link></li>
                <li><Link to="/about">About Us</Link></li>
              </ul>
            </div>
            
            <div className="footer-section">
              <h4>Policies</h4>
              <ul>
                <li><Link to="/warranty">Warranty Policy</Link></li>
                <li><Link to="/payment-policy">Payment Policy</Link></li>
                <li><Link to="/delivery-policy">Delivery Policy</Link></li>
                <li><Link to="/return-refund-policy">Return & Refund Policy</Link></li>
                <li><Link to="/privacy-policy">Privacy Policy</Link></li>
                <li><Link to="/terms-of-use">Terms of Use</Link></li>
              </ul>
            </div>
          </div>

          {/* Contact & Payment Info */}
          <div className="footer-section">
            <h4>Contact Info</h4>
            <div className="contact-info">
              <div className="contact-item clickable" onClick={handleEmailClick}>
                <Mail size={16} />
                <span>deetechcomputers01@gmail.com</span>
              </div>
              
              <div className="contact-item clickable" onClick={() => handlePhoneClick('+233591755964')}>
                <Phone size={16} />
                <span>+233 591 755 964</span>
                <button 
                  className="whatsapp-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleWhatsAppClick('233591755964');
                  }}
                  title="Chat on WhatsApp"
                >
                  <MessageCircle size={14} />
                </button>
              </div>
              
              <div className="contact-item clickable" onClick={() => handlePhoneClick('+233509673406')}>
                <Phone size={16} />
                <span>+233 509 673 406</span>
                <button 
                  className="whatsapp-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleWhatsAppClick('233509673406');
                  }}
                  title="Chat on WhatsApp"
                >
                  <MessageCircle size={14} />
                </button>
              </div>
              
              <div className="contact-item">
                <MapPin size={16} />
                <span>Kumasi, Ghana</span>
              </div>
            </div>
            
            <div className="payment-methods-section">
              <h4>Payment Methods</h4>
              <div className="payment-methods">
                <span>Hubtel</span>
                <span>MTN</span>
                <span>Telecel</span>
                <span>Bank Transfer</span>
              </div>
            </div>
          </div>
        </div>
        
        <div className="footer-bottom">
          <p>&copy; 2024 DEETECH COMPUTERS. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;