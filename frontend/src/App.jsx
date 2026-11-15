import { useState, useEffect } from 'react';
import { ToastContainer, toast } from 'react-toastify';
import { FiAlertCircle, FiLoader } from 'react-icons/fi';
import { fetchBootstrap } from './services/api';
import SiteHeader from './components/SiteHeader';
import StorefrontPage from './pages/StorefrontPage';
import ManageSitePage from './pages/ManageSitePage';
import 'react-toastify/dist/ReactToastify.css';
import './App.css';

export default function App() {
  const [bootstrapData, setBootstrapData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [cartItems, setCartItems] = useState(() => {
    try {
      const saved = localStorage.getItem('cp_cart_items');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('All Dishes');

  const [currentView, setCurrentView] = useState(() => {
    return window.location.pathname.includes('manage-site') ||
      window.location.hash.includes('admin')
      ? 'admin'
      : 'store';
  });

  useEffect(() => {
    localStorage.setItem('cp_cart_items', JSON.stringify(cartItems));
  }, [cartItems]);

  useEffect(() => {
    const handleRouteChange = () => {
      const isAdminRoute =
        window.location.pathname.includes('manage-site') ||
        window.location.hash.includes('admin');
      setCurrentView(isAdminRoute ? 'admin' : 'store');
    };

    window.addEventListener('popstate', handleRouteChange);
    window.addEventListener('hashchange', handleRouteChange);
    return () => {
      window.removeEventListener('popstate', handleRouteChange);
      window.removeEventListener('hashchange', handleRouteChange);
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

  const loadStoreBootstrap = async () => {
    try {
      const data = await fetchBootstrap();
      setBootstrapData(data);
      setError(null);
    } catch {
      setError(
        'Unable to connect to the kitchen service. Please verify the backend server is running.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const syncBootstrap = () => {
      fetchBootstrap()
        .then((data) => {
          if (!active) return;
          setBootstrapData(data);
          setError(null);
        })
        .catch(() => {
          if (!active) return;
          setError(
            'Unable to connect to the kitchen service. Please verify the backend server is running.'
          );
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    };

    syncBootstrap();

    const handleStorageSync = (e) => {
      if (!e || e.key === 'cp_store_sync_ts') {
        syncBootstrap();
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        syncBootstrap();
      }
    };

    let bc = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        bc = new BroadcastChannel('cp_store_sync');
        bc.onmessage = () => syncBootstrap();
      }
    } catch {
      // ignore BroadcastChannel unsupported
    }

    window.addEventListener('cp-store-sync', syncBootstrap);
    window.addEventListener('storage', handleStorageSync);
    window.addEventListener('focus', syncBootstrap);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const pollInterval = setInterval(syncBootstrap, 8000);

    return () => {
      active = false;
      clearInterval(pollInterval);
      window.removeEventListener('cp-store-sync', syncBootstrap);
      window.removeEventListener('storage', handleStorageSync);
      window.removeEventListener('focus', syncBootstrap);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (bc) bc.close();
    };
  }, []);

  const handleAddToCart = (dish, quantity = 1) => {
    setCartItems((prev) => {
      const existingIndex = prev.findIndex((item) => item.dish.id === dish.id);
      if (existingIndex >= 0) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + quantity,
        };
        return updated;
      }
      return [...prev, { dish, quantity, note: '' }];
    });
    toast.success(`Added ${quantity}x ${dish.name} to your bag.`);
    setIsCartOpen(true);
  };

  const handleUpdateCartQty = (dishId, nextQty) => {
    if (nextQty <= 0) {
      handleRemoveCartItem(dishId);
      return;
    }
    setCartItems((prev) =>
      prev.map((item) =>
        item.dish.id === dishId ? { ...item, quantity: nextQty } : item
      )
    );
  };

  const handleUpdateCartNote = (dishId, note) => {
    setCartItems((prev) =>
      prev.map((item) => (item.dish.id === dishId ? { ...item, note } : item))
    );
  };

  const handleRemoveCartItem = (dishId) => {
    setCartItems((prev) => prev.filter((item) => item.dish.id !== dishId));
  };

  const totalCartCount = cartItems.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  if (loading) {
    return (
      <div className="app-state-screen">
        <div className="app-state-card">
          <FiLoader className="app-state-icon is-spinning" aria-hidden="true" />
          <h1 className="app-state-title">Chilies &amp; Pepperoni</h1>
          <p className="app-state-desc">Loading today’s menu and kitchen status...</p>
        </div>
      </div>
    );
  }

  if (error && !bootstrapData) {
    return (
      <div className="app-state-screen">
        <div className="app-state-card">
          <FiAlertCircle className="app-state-icon" aria-hidden="true" />
          <h1 className="app-state-title">Service Unavailable</h1>
          <p className="app-state-desc">{error}</p>
          <button
            type="button"
            className="btn-primary"
            onClick={loadStoreBootstrap}
          >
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
    promo_banners = [],
    riders = [],
  } = bootstrapData || {};

  return (
    <div className={`app-root ${currentView === 'admin' ? 'is-admin-shell' : ''}`}>
      {currentView === 'store' && (
        <SiteHeader
          settings={settings}
          cartCount={totalCartCount}
          onOpenCart={() => setIsCartOpen(true)}
          onNavigateAdmin={navigateToAdmin}
          onNavigateStore={navigateToStore}
          currentView={currentView}
        />
      )}

      {currentView === 'admin' ? (
        <ManageSitePage
          settings={settings}
          foodItems={food_items}
          categories={categories}
          deliveryPlaces={delivery_places}
          deliveryTownFees={delivery_town_fees}
          riders={riders}
          onRefreshData={loadStoreBootstrap}
          onExitAdmin={navigateToStore}
        />
      ) : (
        <StorefrontPage
          settings={settings}
          foodItems={food_items}
          categories={categories}
          deliveryPlaces={delivery_places}
          deliveryTownFees={delivery_town_fees}
          promoBanners={promo_banners}
          cartItems={cartItems}
          isCartOpen={isCartOpen}
          onCloseCart={() => setIsCartOpen(false)}
          onAddToCart={handleAddToCart}
          onUpdateCartQty={handleUpdateCartQty}
          onUpdateCartNote={handleUpdateCartNote}
          onRemoveCartItem={handleRemoveCartItem}
          isCheckoutOpen={isCheckoutOpen}
          onOpenCheckout={() => {
            setIsCartOpen(false);
            setIsCheckoutOpen(true);
          }}
          onCloseCheckout={() => setIsCheckoutOpen(false)}
          confirmedOrder={confirmedOrder}
          onOrderSuccess={(order) => {
            setIsCheckoutOpen(false);
            setConfirmedOrder(order);
            setCartItems([]);
          }}
          onDismissOrderSuccess={() => setConfirmedOrder(null)}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          onNavigateAdmin={navigateToAdmin}
        />
      )}

      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        closeOnClick
        pauseOnFocusLoss
        draggable
      />
    </div>
  );
}
