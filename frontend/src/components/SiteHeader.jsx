import { useState } from 'react';
import {
  FiShoppingBag,
  FiMenu,
  FiX,
} from 'react-icons/fi';
import './SiteHeader.css';

export default function SiteHeader({
  settings,
  cartCount,
  onOpenCart,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleBrandClick = () => {
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closeMobileMenu = () => setMobileMenuOpen(false);

  const handleScrollToMenu = (e) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    const heroEl = document.querySelector('.hero');
    if (heroEl) {
      const targetY = Math.max(0, heroEl.offsetTop + heroEl.offsetHeight - window.innerHeight);
      window.scrollTo({ top: targetY, behavior: 'smooth' });
      return;
    }
    document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <button type="button" className="site-brand" onClick={handleBrandClick}>
          <span className="site-brand-badge" aria-hidden="true">
            CP
          </span>
          <span className="site-brand-text">
            <span className="site-brand-name">
              {settings?.vendor_name || 'Chilies & Pepperoni'}
            </span>
            <span className="site-brand-sub">
              {settings?.location_address || 'Plot 22, Ring Road Central, Accra'}
            </span>
          </span>
        </button>

        <div className="site-header-center">
          <nav className="site-nav-links" aria-label="Primary navigation">
            <a href="#menu" className="site-nav-link" onClick={handleScrollToMenu}>
              Our Menu
            </a>
            <a href="#deals" className="site-nav-link">
              Specials
            </a>
            <a href="#about" className="site-nav-link">
              Hours &amp; Location
            </a>
          </nav>
        </div>

        <div className="site-header-actions">
          <button
            type="button"
            className="site-bag-btn"
            onClick={onOpenCart}
            aria-label={`Open order bag, ${cartCount} items`}
          >
            <FiShoppingBag aria-hidden="true" />
            <span className="site-bag-label">Bag</span>
            <span className="site-bag-count">{cartCount}</span>
          </button>

          <button
            type="button"
            className="site-mobile-toggle"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <FiX aria-hidden="true" /> : <FiMenu aria-hidden="true" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="site-mobile-drawer">
          <nav className="site-mobile-nav" aria-label="Mobile navigation">
            <a href="#menu" className="site-mobile-link" onClick={handleScrollToMenu}>
              Our Menu
            </a>
            <a href="#deals" className="site-mobile-link" onClick={closeMobileMenu}>
              Featured Specials
            </a>
            <a href="#about" className="site-mobile-link" onClick={closeMobileMenu}>
              Hours, Location &amp; Delivery
            </a>
          </nav>
        </div>
      )}
    </header>
  );
}
