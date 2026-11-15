import React, { useState, useEffect } from 'react';
import { fetchBootstrap } from './services/api';
import Navbar from './components/Navbar';
import ImmersiveHero from './components/ImmersiveHero';
import FoodCatalog from './components/FoodCatalog';
import CartDrawer from './components/CartDrawer';
import CheckoutModal from './components/CheckoutModal';
import OrderSuccessModal from './components/OrderSuccessModal';
import HelpWidget from './components/HelpWidget';
import AboutSection from './components/AboutSection';
import Footer from './components/Footer';
import AdminPortal from './components/AdminPortal';
import './App.css';

export default function App() {
  const [bootstrapData, setBootstrapData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Cart state with persistence
  const [cartItems, setCartItems] = useState(() => {
    try {
      const saved = localStorage.getItem('cp_cart_items');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // UI state
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('All Dishes');

  // Navigation view: 'store' or 'admin'
  const [currentView, setCurrentView] = useState(() => {
    return window.location.pathname.includes('manage-site') || window.location.hash.includes('admin')
      ? 'admin'
      : 'store';
  });

  // Sync cart with localStorage
  useEffect(() => {
    localStorage.setItem('cp_cart_items', JSON.stringify(cartItems));
  }, [cartItems]);

  // URL route change listener
  useEffect(() => {
    const handleLocationChange = () => {
      const isAdmin =
        window.location.pathname.includes('manage-site') ||
        window.location.hash.includes('admin');
      setCurrentView(isAdmin ? 'admin' : 'store');
    };

    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('hashchange', handleLocationChange);
    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('hashchange', handleLocationChange);
    };
  }, []);

  const navigateToAdmin = () => {
    window.history.pushState({}, '', '/manage-site');
    setCurrentView('admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateToStore = () => {
    window.history.pushState({}, '', '/');
    setCurrentView('store');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Load bootstrap data from API
  const loadData = async () => {
    try {
      const data = await fetchBootstrap();
      setBootstrapData(data);
      setError(null);
    } catch (err) {
      console.error('Failed to load store data:', err);
      setError('Unable to reach the kitchen servers. Please make sure the backend is active.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Cart operations
  const handleAddToCart = (dish, quantity = 1) => {
    setCartItems((prev) => {
      const existingIdx = prev.findIndex((it) => it.dish.id === dish.id);
      if (existingIdx >= 0) {
        const copy = [...prev];
        copy[existingIdx].quantity += quantity;
        return copy;
      }
      return [...prev, { dish, quantity, note: '' }];
    });
    setIsCartOpen(true);
  };

  const handleUpdateCartQty = (dishId, newQty) => {
    if (newQty <= 0) {
      handleRemoveCartItem(dishId);
      return;
    }
    setCartItems((prev) =>
      prev.map((it) => (it.dish.id === dishId ? { ...it, quantity: newQty } : it))
    );
  };

  const handleUpdateCartNote = (dishId, note) => {
    setCartItems((prev) =>
      prev.map((it) => (it.dish.id === dishId ? { ...it, note } : it))
    );
  };

  const handleRemoveCartItem = (dishId) => {
    setCartItems((prev) => prev.filter((it) => it.dish.id !== dishId));
  };

  const handleClearCart = () => {
    setCartItems([]);
  };

  const totalCartCount = cartItems.reduce((acc, it) => acc + it.quantity, 0);

  // If loading initially
  if (loading) {
    return (
      <div className="app-loading-screen">
        <div className="flame-loading-spinner">
          <span className="spinner-flame">🌶️</span>
        </div>
        <h2 className="loading-title">CHILIES &amp; PEPPERONI</h2>
        <p className="loading-sub">Igniting kitchen burners &amp; preparing fresh recipes...</p>
      </div>
    );
  }

  // If API error
  if (error && !bootstrapData) {
    return (
      <div className="app-error-screen">
        <div className="error-card">
          <span className="error-icon">⚠️</span>
          <h2>Kitchen Connection Notice</h2>
          <p>{error}</p>
          <button type="button" className="btn-primary" onClick={loadData}>
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  const {
    settings,
    food_items = [],
    categories = [],
    delivery_places = [],
    delivery_town_fees = {},
    promo_banners = []
  } = bootstrapData || {};

  return (
    <div className="app-shell">
      {/* Top Navbar */}
      <Navbar
        settings={settings}
        cartCount={totalCartCount}
        onOpenCart={() => setIsCartOpen(true)}
        onNavigateAdmin={navigateToAdmin}
        currentView={currentView}
      />

      {/* Main Switch: Admin Portal vs Storefront */}
      {currentView === 'admin' ? (
        <AdminPortal
          settings={settings}
          foodItems={food_items}
          categories={categories}
          deliveryPlaces={delivery_places}
          deliveryTownFees={delivery_town_fees}
          onRefreshData={loadData}
          onExitAdmin={navigateToStore}
        />
      ) : (
        <main className="storefront-main">
          {/* Immersive Scroll Hero Section with 198 Frames */}
          <ImmersiveHero
            settings={settings}
            onExploreMenu={() => {
              const el = document.getElementById('menu');
              if (el) el.scrollIntoView({ behavior: 'smooth' });
            }}
          />

          {/* Menu Catalog & Dish Filtering */}
          <FoodCatalog
            dishes={food_items}
            categories={categories}
            promoBanners={promo_banners}
            settings={settings}
            onAddToCart={handleAddToCart}
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
          />

          {/* Brand Story & Philosophy */}
          <AboutSection settings={settings} />

          {/* Interactive Help Assistant */}
          <HelpWidget settings={settings} />

          {/* Footer */}
          <Footer
            settings={settings}
            onNavigateAdmin={navigateToAdmin}
          />
        </main>
      )}

      {/* Slide-over Bag Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartItems={cartItems}
        onUpdateQty={handleUpdateCartQty}
        onUpdateNote={handleUpdateCartNote}
        onRemoveItem={handleRemoveCartItem}
        onProceedToCheckout={() => {
          setIsCartOpen(false);
          setIsCheckoutOpen(true);
        }}
        isOrderingOpen={settings?.is_ordering_open ?? true}
      />

      {/* Checkout Modal with Dynamic Zone Pricing */}
      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        cartItems={cartItems}
        settings={settings}
        deliveryPlaces={delivery_places}
        deliveryTownFees={delivery_town_fees}
        onOrderSuccess={(order) => {
          setIsCheckoutOpen(false);
          setConfirmedOrder(order);
          handleClearCart();
        }}
      />

      {/* Order Confirmation Screen */}
      <OrderSuccessModal
        order={confirmedOrder}
        settings={settings}
        onClose={() => setConfirmedOrder(null)}
      />
    </div>
  );
}
