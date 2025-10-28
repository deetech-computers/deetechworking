import React, { useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, MessageCircle } from 'lucide-react';
import '../../styles/footer.css';

const Footer = () => {
  const footerRef = useRef(null);

  // Initialize footer dimensions on mount to prevent CLS
  useEffect(() => {
    const footer = footerRef.current;
    if (footer) {
      // Force browser to calculate and reserve space
      const footerHeight = footer.offsetHeight;
      footer.style.setProperty('--footer-height', `${footerHeight}px`);
      
      // Add to document for main content to use
      document.documentElement.style.setProperty('--footer-height', `${footerHeight}px`);
    }

    // Preload critical fonts to prevent font-related layout shifts
    const preloadFonts = () => {
      const font = new FontFace('system-ui', 'local("system-ui")');
      font.load().then(() => {
        document.fonts.add(font);
      }).catch(() => {
        // Fallback to system fonts
      });
    };

    preloadFonts();
  }, []);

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
    <footer className="footer" ref={footerRef}>
      <div className="container">
        {/* Main Footer Content - 4 Column Grid */}
        <div className="footer-grid">
          {/* Company Info Section */}
          <div className="footer-section">
            <div className="footer-brand">
              <h3 className="footer-title">DEETECH COMPUTERS</h3>
              <div className="accent-line"></div>
            </div>
            <p className="footer-description">
              Your trusted partner for quality laptops, phones, and accessories in Ghana. 
              Providing cutting-edge technology solutions with exceptional customer service.
            </p>
          </div>
          
          {/* Quick Links Section */}
          <div className="footer-section">
            <h4 className="footer-subtitle">Shop & Explore</h4>
            <ul className="footer-links">
              <li><Link to="/products">All Products</Link></li>
              <li><Link to="/products?category=laptops">Laptops</Link></li>
              <li><Link to="/products?category=phones">Smartphones</Link></li>
              <li><Link to="/products?category=accessories">Accessories</Link></li>
              <li><Link to="/products?category=monitors">Monitors</Link></li>
              <li><Link to="/products?category=printers">Printers</Link></li>
            </ul>
          </div>
          
          {/* Support & Policies Section */}
          <div className="footer-section">
            <h4 className="footer-subtitle">Support & Policies</h4>
            <ul className="footer-links">
              <li><Link to="/warranty">Warranty Policy</Link></li>
              <li><Link to="/delivery-policy">Delivery Policy</Link></li>
              <li><Link to="/return-refund-policy">Returns & Refunds</Link></li>
              <li><Link to="/payment-policy">Payment Options</Link></li>
              <li><Link to="/faq">FAQ & Help Center</Link></li>
              <li><Link to="/support">Contact Support</Link></li>
            </ul>
          </div>

          {/* Contact & Company Section */}
          <div className="footer-section">
            <h4 className="footer-subtitle">Contact & Info</h4>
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
                  aria-label="Chat on WhatsApp"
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
                  aria-label="Chat on WhatsApp"
                >
                  <MessageCircle size={14} />
                </button>
              </div>
              
              <div className="contact-item">
                <MapPin size={16} />
                <span>Kumasi, Ghana</span>
              </div>
            </div>
            
            <div className="business-hours">
              <h5>Business Hours</h5>
              <p>Mon - Sat: 8:00 AM - 6:00 PM</p>
              <p>Sunday: 10:00 AM - 4:00 PM</p>
            </div>
          </div>
        </div>
        
        {/* Payment Methods Section */}
        <div className="payment-section">
          <h5 className="payment-title">Accepted Payment Methods</h5>
          <div className="payment-methods">
            <span className="payment-method">Hubtel</span>
            <span className="payment-method">MTN Mobile Money</span>
            <span className="payment-method">Telecel Cash</span>
            <span className="payment-method">Bank Transfer</span>
            <span className="payment-method">Cash on Delivery</span>
          </div>
        </div>

        {/* Footer Bottom */}
        <div className="footer-bottom">
          <div className="footer-bottom-content">
            <div className="legal-links">
              <Link to="/privacy-policy">Privacy Policy</Link>
              <span className="separator">|</span>
              <Link to="/terms-of-use">Terms of Use</Link>
            </div>
            <p className="copyright">
              &copy; 2024 DEETECH COMPUTERS. All rights reserved.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;