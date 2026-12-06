import { useState, useEffect, useMemo } from 'react';
import {
  FiArrowRight,
  FiMapPin,
  FiClock,
  FiShoppingBag,
  FiChevronLeft,
  FiChevronRight,
} from 'react-icons/fi';
import { formatScheduleSummary } from '../utils/schedule';
import './ImmersiveHero.css';

const FALLBACK_SHOWCASE = [
  {
    id: 1,
    name: 'Pepperoni Supreme Noodles',
    category: 'Stir-Fry Noodles',
    price_ghs: '65.00',
    portion_size: 'Regular Box (Serves 1)',
    badge: 'Best Seller',
    description:
      'Springy egg noodles wok-tossed in smoked chili oil with crispy beef pepperoni slices, peppers, and scallions.',
    image_url:
      'https://images.unsplash.com/photo-1585032226651-759b368d7246?w=1400&auto=format&fit=crop&q=92&sharp=15',
    is_available: true,
  },
  {
    id: 5,
    name: 'Smoky Party Jollof with Peppered Chicken',
    category: 'Jollof Bowls',
    price_ghs: '70.00',
    portion_size: 'Hearty Pack (Serves 1)',
    badge: 'Popular',
    description:
      'Authentic Ghanaian firewood jollof rice paired with grilled chicken glazed in habanero pepper sauce.',
    image_url:
      'https://images.unsplash.com/photo-1604382354936-07c5d9983bd3?w=1400&auto=format&fit=crop&q=92&sharp=15',
    is_available: true,
  },
  {
    id: 8,
    name: 'Chili Pepperoni Special Fried Rice',
    category: 'Fried Rice Bowls',
    price_ghs: '75.00',
    portion_size: 'Mega Bowl (Serves 1-2)',
    badge: 'House Special',
    description:
      'High-flame wok-fried jasmine rice tossed with crispy pepperoni, diced beef, prawns, and spring onions.',
    image_url:
      'https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=1400&auto=format&fit=crop&q=92&sharp=15',
    is_available: true,
  },
  {
    id: 11,
    name: 'Shredded Beef Sauce with Jasmine Rice',
    category: 'Assorted Sauces',
    price_ghs: '85.00',
    portion_size: 'Executive Pack',
    badge: "Chef's Choice",
    description:
      'Tender beef strips simmered in dark soy and sweet bell pepper gravy served with steamed jasmine rice.',
    image_url:
      'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=1400&auto=format&fit=crop&q=92&sharp=15',
    is_available: true,
  },
];

const QUICK_CATEGORIES = [
  'Stir-Fry Noodles',
  'Jollof Bowls',
  'Fried Rice Bowls',
  'Assorted Sauces',
  'Sides & Proteins',
];

export default function ImmersiveHero({
  settings,
  foodItems = [],
  scheduleStatus,
  onExploreMenu,
  onAddToCart,
  onSelectCategory,
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const showcaseDishes = useMemo(() => {
    const available = Array.isArray(foodItems)
      ? foodItems.filter((item) => item && item.is_available && item.image_url)
      : [];

    if (available.length === 0) {
      return FALLBACK_SHOWCASE;
    }

    const picked = [];
    const targetCategories = [
      'Stir-Fry Noodles',
      'Jollof Bowls',
      'Fried Rice Bowls',
      'Assorted Sauces',
    ];

    targetCategories.forEach((cat) => {
      const match = available.find(
        (d) => d.category === cat && !picked.some((p) => p.id === d.id)
      );
      if (match) picked.push(match);
    });

    for (const item of available) {
      if (picked.length >= 4) break;
      if (!picked.some((p) => p.id === item.id)) {
        picked.push(item);
      }
    }

    return picked.slice(0, 4);
  }, [foodItems]);

  const safeIndex = showcaseDishes.length
    ? activeIndex % showcaseDishes.length
    : 0;
  const activeDish = showcaseDishes[safeIndex] || FALLBACK_SHOWCASE[0];

  useEffect(() => {
    if (isPaused || showcaseDishes.length <= 1) return undefined;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % showcaseDishes.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [isPaused, showcaseDishes.length]);

  const handlePrevSlide = () => {
    setActiveIndex(
      (prev) => (prev - 1 + showcaseDishes.length) % showcaseDishes.length
    );
  };

  const handleNextSlide = () => {
    setActiveIndex((prev) => (prev + 1) % showcaseDishes.length);
  };

  const handleOrderActiveDish = () => {
    if (scheduleStatus?.isOrderingOpen !== false && onAddToCart && activeDish) {
      onAddToCart(activeDish, 1);
      return;
    }
    if (onExploreMenu) {
      onExploreMenu();
    }
  };

  return (
    <section className="hero" aria-label="Chilies and Pepperoni Kitchen">
      <div className="hero-container">
        <div className="hero-copy-col">
          <div className="hero-meta-line">
            <span className="hero-meta-entry">
              <FiMapPin aria-hidden="true" />
              <span>
                {settings?.location_address ||
                  'Plot 22, Ring Road Central, Accra'}
              </span>
            </span>
            <span className="hero-meta-sep" aria-hidden="true">
              &middot;
            </span>
            <span className="hero-meta-entry">
              <FiClock aria-hidden="true" />
              <span>{formatScheduleSummary(settings)}</span>
            </span>
          </div>

          <h1 className="hero-headline">
            Wok-fired noodles, firewood jollof, and loaded fried rice.
          </h1>

          <p className="hero-subheadline">
            {settings?.tagline ||
              'Cooked fresh to order in Ring Road Central with house chili oil, beef pepperoni, and rich Ghanaian spices.'}
          </p>

          <div className="hero-cta-row">
            <button
              type="button"
              className="hero-cta-primary"
              onClick={onExploreMenu}
            >
              <span>Browse Full Menu</span>
              <FiArrowRight aria-hidden="true" />
            </button>

            <a href="#about" className="hero-cta-secondary">
              Hours &amp; Delivery Zones
            </a>
          </div>

          <div className="hero-category-bar" aria-label="Menu categories">
            <span className="hero-category-heading">Categories</span>
            <div className="hero-category-list">
              {QUICK_CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  className="hero-category-btn"
                  onClick={() =>
                    onSelectCategory
                      ? onSelectCategory(category)
                      : onExploreMenu?.()
                  }
                >
                  {category}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div
          className="hero-showcase-col"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          <div className="hero-frame">
            <div className="hero-frame-viewport">
              {showcaseDishes.map((dish, idx) => {
                const isCurrent = idx === safeIndex;
                return (
                  <figure
                    key={dish.id || dish.name}
                    className={`hero-slide ${isCurrent ? 'is-active' : ''}`}
                    aria-hidden={!isCurrent}
                  >
                    <img
                      src={dish.image_url}
                      alt={dish.name}
                      className="hero-slide-img"
                      loading={idx === 0 ? 'eager' : 'lazy'}
                    />
                  </figure>
                );
              })}

              <div className="hero-frame-top-bar">
                <span className="hero-frame-cat">{activeDish.category}</span>
                {activeDish.badge && (
                  <span className="hero-frame-badge">{activeDish.badge}</span>
                )}
              </div>
            </div>

            <div className="hero-frame-body">
              <div className="hero-frame-info">
                <div className="hero-frame-title-row">
                  <div>
                    <span className="hero-frame-portion">
                      {activeDish.portion_size || 'Regular Pack'}
                    </span>
                    <h2 className="hero-frame-title">{activeDish.name}</h2>
                  </div>
                  <div className="hero-frame-price">
                    <span className="hero-frame-currency">GHS</span>
                    <span className="hero-frame-amount">
                      {Number(activeDish.price_ghs).toFixed(2)}
                    </span>
                  </div>
                </div>
                <p className="hero-frame-desc">{activeDish.description}</p>
              </div>

              <div className="hero-frame-actions">
                <button
                  type="button"
                  className="hero-frame-order-btn"
                  onClick={handleOrderActiveDish}
                >
                  <FiShoppingBag aria-hidden="true" />
                  <span>
                    {scheduleStatus?.isOrderingOpen === false
                      ? 'View in Menu'
                      : 'Add to Bag'}
                  </span>
                </button>

                <div className="hero-frame-nav">
                  <button
                    type="button"
                    className="hero-frame-arrow"
                    onClick={handlePrevSlide}
                    aria-label="Previous dish"
                  >
                    <FiChevronLeft aria-hidden="true" />
                  </button>
                  <span className="hero-frame-counter">
                    {safeIndex + 1} / {showcaseDishes.length}
                  </span>
                  <button
                    type="button"
                    className="hero-frame-arrow"
                    onClick={handleNextSlide}
                    aria-label="Next dish"
                  >
                    <FiChevronRight aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div
            className="hero-thumbs"
            role="tablist"
            aria-label="Featured dishes"
          >
            {showcaseDishes.map((dish, idx) => {
              const isSelected = idx === safeIndex;
              return (
                <button
                  key={dish.id || idx}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={`hero-thumb-btn ${isSelected ? 'is-active' : ''} ${
                    isPaused ? 'is-paused' : ''
                  }`}
                  onClick={() => setActiveIndex(idx)}
                >
                  <img
                    src={dish.image_url}
                    alt=""
                    className="hero-thumb-img"
                  />
                  <span className="hero-thumb-text">
                    <span className="hero-thumb-name">{dish.name}</span>
                    <span className="hero-thumb-price">
                      GHS {Number(dish.price_ghs).toFixed(0)}
                    </span>
                  </span>
                  {isSelected && <span className="hero-thumb-bar" />}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
