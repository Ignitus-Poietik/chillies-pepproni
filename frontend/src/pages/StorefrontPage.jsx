import { useState, useEffect, useMemo } from 'react';
import { evaluateStoreSchedule } from '../utils/schedule';
import ClosedBanner from '../components/ClosedBanner';
import ImmersiveHero from '../components/ImmersiveHero';
import PromoSection from '../components/PromoSection';
import FoodCatalog from '../components/FoodCatalog';
import AboutSection from '../components/AboutSection';
import SiteFooter from '../components/SiteFooter';
import HelpWidget from '../components/HelpWidget';
import CartDrawer from '../components/CartDrawer';
import CheckoutModal from '../components/CheckoutModal';
import OrderSuccessModal from '../components/OrderSuccessModal';
import LegalModal from '../components/LegalModal';
import './StorefrontPage.css';

export default function StorefrontPage({
  settings,
  foodItems = [],
  categories = [],
  deliveryPlaces = [],
  deliveryTownFees = {},
  promoBanners = [],
  cartItems = [],
  isCartOpen,
  onCloseCart,
  onAddToCart,
  onUpdateCartQty,
  onUpdateCartNote,
  onRemoveCartItem,
  isCheckoutOpen,
  onOpenCheckout,
  onCloseCheckout,
  confirmedOrder,
  onOrderSuccess,
  onDismissOrderSuccess,
  selectedCategory,
  onSelectCategory,
}) {
  const [nowTick, setNowTick] = useState(() => new Date());
  const [legalTab, setLegalTab] = useState(null);

  // Re-evaluate live visitor time every 15 seconds so orders close automatically
  // the moment current time falls outside the configured delivery hours.
  useEffect(() => {
    const timer = setInterval(() => {
      setNowTick(new Date());
    }, 15000);
    return () => clearInterval(timer);
  }, []);

  const scheduleStatus = useMemo(
    () => evaluateStoreSchedule(settings, nowTick),
    [settings, nowTick]
  );

  const scrollToMenu = () => {
    const menuEl = document.getElementById('menu');
    if (menuEl) {
      menuEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="storefront-page">
      <ClosedBanner scheduleStatus={scheduleStatus} />

      <main className="storefront-content">
        <ImmersiveHero
          settings={settings}
          foodItems={foodItems}
          scheduleStatus={scheduleStatus}
          onExploreMenu={scrollToMenu}
          onAddToCart={onAddToCart}
          onSelectCategory={(cat) => {
            onSelectCategory(cat);
            scrollToMenu();
          }}
        />

        <FoodCatalog
          dishes={foodItems}
          categories={categories}
          settings={settings}
          isOrderingOpen={scheduleStatus.isOrderingOpen}
          onAddToCart={onAddToCart}
          selectedCategory={selectedCategory}
          onSelectCategory={onSelectCategory}
        />

        <PromoSection
          promoBanners={promoBanners}
          onSelectCategory={onSelectCategory}
        />

        <AboutSection settings={settings} deliveryPlaces={deliveryPlaces} />
      </main>

      <SiteFooter settings={settings} onOpenLegal={(tab) => setLegalTab(tab)} />

      <HelpWidget settings={settings} />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={onCloseCart}
        cartItems={cartItems}
        onUpdateQty={onUpdateCartQty}
        onUpdateNote={onUpdateCartNote}
        onRemoveItem={onRemoveCartItem}
        onProceedToCheckout={onOpenCheckout}
        isOrderingOpen={scheduleStatus.isOrderingOpen}
      />

      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={onCloseCheckout}
        cartItems={cartItems}
        settings={settings}
        scheduleStatus={scheduleStatus}
        deliveryPlaces={deliveryPlaces}
        deliveryTownFees={deliveryTownFees}
        onOrderSuccess={onOrderSuccess}
        onOpenLegal={(tab) => setLegalTab(tab)}
      />

      <OrderSuccessModal
        order={confirmedOrder}
        settings={settings}
        onClose={onDismissOrderSuccess}
      />

      <LegalModal
        isOpen={Boolean(legalTab)}
        activeTab={legalTab || 'terms'}
        onSelectTab={(tab) => setLegalTab(tab)}
        onClose={() => setLegalTab(null)}
        settings={settings}
      />
    </div>
  );
}
