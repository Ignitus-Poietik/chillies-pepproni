import React from 'react';

export default function Navbar({
  settings,
  cartCount,
  onOpenCart,
  onNavigateAdmin,
  currentView
}) {
  const isOpen = settings?.is_ordering_open ?? true;

  return (
    <header className="site-header">
      <div className="header-inner">
        {/* Brand logo */}
        <div className="brand-group" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
          <span className="brand-flame-icon">🌶️</span>
          <div className="brand-texts">
            <span className="brand-title">CHILIES &amp; PEPPERONI</span>
            <span className="brand-sub">Wok &amp; Firewood Kitchen</span>
          </div>
        </div>

        {/* Operating status badge */}
        <div className="status-pill-container">
          <div className={`status-pill ${isOpen ? 'status-open' : 'status-closed'}`}>
            <span className="pulse-indicator" />
            <span className="status-text">
              {isOpen ? 'Kitchen Open' : 'Orders Paused'}
            </span>
          </div>
        </div>

        {/* Navigation links & Bag trigger */}
        <nav className="header-nav">
          {currentView === 'store' ? (
            <>
              <a href="#menu" className="nav-link">Menu</a>
              <a href="#about" className="nav-link">Our Kitchen</a>
              <button
                type="button"
                className="admin-link-btn"
                onClick={onNavigateAdmin}
                title="Kitchen Manager & Site Admin"
              >
                🔐 Staff Portal
              </button>
            </>
          ) : (
            <button
              type="button"
              className="nav-link-btn"
              onClick={() => window.location.hash = ''}
            >
              ← Back to Storefront
            </button>
          )}

          {/* Bag button */}
          <button
            type="button"
            className="bag-toggle-btn"
            onClick={onOpenCart}
            aria-label="View Order Bag"
          >
            <span className="bag-icon">🛍️</span>
            <span className="bag-label">Bag</span>
            {cartCount > 0 && (
              <span className="bag-count-badge animate-pop">{cartCount}</span>
            )}
          </button>
        </nav>
      </div>

      {/* Notice if kitchen is paused */}
      {!isOpen && (
        <div className="closed-banner-alert">
          <span className="alert-icon">⚠️</span>
          <span>
            {settings?.closed_reason || 'Kitchen is currently resting. Online orders are temporarily paused.'}
          </span>
        </div>
      )}
    </header>
  );
}
