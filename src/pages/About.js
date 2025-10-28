import React from 'react';
import { Users, Target, Award, Shield, Clock, Heart } from 'lucide-react';
import '../App.css';
import '../styles/about.css';



const About = () => {
  return (
    <div className="container">
      {/* Hero Section */}
      <div className="about-hero">
        <div className="hero-content">
          <h1>About DEETECH COMPUTERS</h1>
          <p className="hero-subtitle">
            Your Trusted Technology Partner in Ghana
          </p>
          <p className="hero-description">
            Since our inception, DEETECH COMPUTERS has been committed to providing 
            high-quality computers, laptops, phones, and accessories to individuals 
            and businesses across Ghana. We bridge the gap between technology and 
            everyday life with reliable products and exceptional service.
          </p>
        </div>
      </div>

      {/* Mission & Vision */}
      <section className="mission-vision">
        <div className="mission-card">
          <Target size={48} className="mission-icon" />
          <h2>Our Mission</h2>
          <p>
            To empower Ghanaians with accessible, reliable, and affordable technology 
            solutions that enhance productivity, education, and entertainment while 
            providing exceptional customer service and support.
          </p>
        </div>
        <div className="vision-card">
          <Award size={48} className="vision-icon" />
          <h2>Our Vision</h2>
          <p>
            To become Ghana's most trusted technology retailer, known for quality products, 
            competitive pricing, and outstanding customer care that transforms how people 
            interact with technology.
          </p>
        </div>
      </section>

      {/* What We Do */}
      <section className="what-we-do">
        <h2>What We Do</h2>
        <div className="services-grid">
          <div className="service-card">
            <div className="service-icon">💻</div>
            <h3>Computer Sales</h3>
            <p>Laptops, desktops, and workstations for every need and budget</p>
          </div>
          <div className="service-card">
            <div className="service-icon">📱</div>
            <h3>Mobile Devices</h3>
            <p>Smartphones and tablets from leading brands at competitive prices</p>
          </div>
          <div className="service-card">
            <div className="service-icon">🖥️</div>
            <h3>Accessories</h3>
            <p>Monitors, keyboards, mice, and all essential computer peripherals</p>
          </div>
          <div className="service-card">
            <div className="service-icon">🛡️</div>
            <h3>Technical Support</h3>
            <p>Warranty services, repairs, and technical assistance for all products</p>
          </div>
          <div className="service-card">
            <div className="service-icon">💼</div>
            <h3>Business Solutions</h3>
            <p>Bulk orders and customized tech solutions for businesses and organizations</p>
          </div>
          <div className="service-card">
            <div className="service-icon">🚚</div>
            <h3>Nationwide Delivery</h3>
            <p>Free delivery across Ghana with secure and timely shipping</p>
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="why-choose-us">
        <h2>Why Choose DEETECH COMPUTERS?</h2>
        <div className="features-grid">
          <div className="feature-card">
            <Shield size={32} />
            <h3>Quality Guaranteed</h3>
            <p>All our products undergo thorough quality checks and come with warranty protection</p>
          </div>
          <div className="feature-card">
            <Clock size={32} />
            <h3>Fast Service</h3>
            <p>Quick order processing and nationwide delivery to get you your tech faster</p>
          </div>
          <div className="feature-card">
            <Heart size={32} />
            <h3>Customer First</h3>
            <p>We prioritize your satisfaction with personalized service and after-sales support</p>
          </div>
          <div className="feature-card">
            <Users size={32} />
            <h3>Expert Advice</h3>
            <p>Knowledgeable staff ready to help you choose the perfect tech solution</p>
          </div>
        </div>
      </section>

      {/* Our Values */}
      <section className="our-values">
        <h2>Our Core Values</h2>
        <div className="values-container">
          <div className="value-item">
            <div className="value-number">01</div>
            <h3>Integrity</h3>
            <p>We believe in honest business practices, transparent pricing, and building trust with every customer interaction.</p>
          </div>
          <div className="value-item">
            <div className="value-number">02</div>
            <h3>Quality</h3>
            <p>From product selection to customer service, we maintain the highest standards in everything we do.</p>
          </div>
          <div className="value-item">
            <div className="value-number">03</div>
            <h3>Innovation</h3>
            <p>We stay current with technology trends to bring you the latest and most reliable products.</p>
          </div>
          <div className="value-item">
            <div className="value-number">04</div>
            <h3>Community</h3>
            <p>We're proud to serve Ghanaian communities and contribute to technological advancement in our nation.</p>
          </div>
        </div>
      </section>

      {/* Contact CTA */}
      <section className="about-cta">
        <div className="cta-content">
          <h2>Ready to Find Your Perfect Tech Solution?</h2>
          <p>Browse our products or contact us for personalized recommendations</p>
          <div className="cta-actions">
            <a href="/products" className="btn btn-large">
              Shop Products
            </a>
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

export default About;