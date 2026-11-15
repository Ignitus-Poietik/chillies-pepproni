import React from 'react';

export default function Footer({ settings, onNavigateAdmin }) {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="section-container">
        <div className="footer-top-grid">
          {/* Brand Col */}
          <div className="footer-col brand-col">
            <div className="footer-brand">
              <span className="brand-icon">🌶️</span>
              <span className="brand-name">CHILIES &amp; PEPPERONI</span>
            </div>
            <p className="footer-tagline">
              {settings?.tagline || 'Fiery Noodles, Loaded Fried Rice & Smoky Party Jollof'}
            </p>
            <div className="footer-social-links">
              <span className="social-pill">Instagram: @chiliespepperoni</span>
              <span className="social-pill">TikTok: @chiliespepperoni</span>
            </div>
          </div>

          {/* Quick links */}
          <div className="footer-col">
            <h4 className="footer-heading">Quick Links</h4>
            <ul className="footer-links-list">
              <li><a href="#menu">Our Menu &amp; Specials</a></li>
              <li><a href="#about">About Our Kitchen</a></li>
              <li>
                <button
                  type="button"
                  className="footer-btn-link"
                  onClick={onNavigateAdmin}
                >
                  Kitchen Portal (/manage-site)
                </button>
              </li>
            </ul>
          </div>

          {/* Location & Hours */}
          <div className="footer-col">
            <h4 className="footer-heading">Visit &amp; Operating Hours</h4>
            <p className="footer-info-text">
              📍 <strong>Location:</strong> {settings?.location_address || 'Plot 22, Ring Road Central, Accra, Ghana'}
            </p>
            <p className="footer-info-text">
              🕒 <strong>Hours:</strong> {settings?.opening_hours || 'Mon – Sun: 11:00 AM – 10:30 PM'}
            </p>
          </div>

          {/* Contact & Orders */}
          <div className="footer-col">
            <h4 className="footer-heading">Helpline &amp; WhatsApp</h4>
            <p className="footer-info-text">
              📞 <strong>Phone:</strong> {settings?.phone_number || '+233 50 123 4567'}
            </p>
            <p className="footer-info-text">
              💬 <strong>WhatsApp:</strong> {settings?.whatsapp_number || '+233501234567'}
            </p>
            <div className="paystack-compliance-tag">
              <span>💳 Powered by Paystack Secure Gateway</span>
            </div>
          </div>
        </div>

        <div className="footer-bottom-bar">
          <p>© {currentYear} {settings?.vendor_name || 'Chilies & Pepperoni'}. All rights reserved.</p>
          <p className="footer-subtext">Built with Vite/React, Django REST Framework &amp; Neon PostgreSQL</p>
        </div>
      </div>
    </footer>
  );
}
