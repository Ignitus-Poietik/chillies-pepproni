import React, { useState, useMemo } from 'react';
import DishCard from './DishCard';

export default function FoodCatalog({
  dishes = [],
  categories = [],
  promoBanners = [],
  settings,
  onAddToCart,
  selectedCategory,
  setSelectedCategory
}) {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredDishes = useMemo(() => {
    return dishes.filter((dish) => {
      // Category filter
      const matchesCategory =
        !selectedCategory ||
        selectedCategory === 'All Dishes' ||
        dish.category === selectedCategory;

      // Text search
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        dish.name.toLowerCase().includes(q) ||
        dish.description.toLowerCase().includes(q) ||
        dish.category.toLowerCase().includes(q) ||
        (dish.badge && dish.badge.toLowerCase().includes(q));

      return matchesCategory && matchesSearch;
    });
  }, [dishes, selectedCategory, searchQuery]);

  const isOrderingOpen = settings?.is_ordering_open ?? true;

  return (
    <section id="menu" className="catalog-section">
      <div className="section-container">
        {/* Section title & subtitle */}
        <div className="catalog-header">
          <div className="section-eyebrow">SAVOR THE HEAT</div>
          <h2 className="section-title">The Chilies &amp; Pepperoni Menu</h2>
          <p className="section-subtitle">
            Every dish wok-fired fresh with authentic Ghanaian spices, premium beef pepperoni, and our signature smoked chili oil.
          </p>
        </div>

        {/* Promo Banners Grid */}
        {promoBanners && promoBanners.length > 0 && (
          <div className="promo-banners-grid">
            {promoBanners.map((promo) => (
              <div key={promo.id} className="promo-card">
                <div className="promo-badge">{promo.badge_text}</div>
                <h3 className="promo-title">{promo.title}</h3>
                <p className="promo-sub">{promo.subtitle}</p>
                <button
                  type="button"
                  className="promo-btn"
                  onClick={() => {
                    if (promo.action_type === 'filter_category') {
                      setSelectedCategory(promo.action_target);
                    }
                  }}
                >
                  {promo.cta_label} →
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Search & Filter Controls */}
        <div className="catalog-controls">
          {/* Search bar */}
          <div className="search-bar-wrapper">
            <span className="search-icon">🔍</span>
            <input
              type="text"
              className="search-input"
              placeholder="Search spicy noodles, jollof bowls, fried rice, kelewele, drinks..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                className="search-clear-btn"
                onClick={() => setSearchQuery('')}
              >
                ✕
              </button>
            )}
          </div>

          {/* Category Tabs */}
          <div className="category-tabs-scroll">
            {categories.map((cat) => {
              const count =
                cat === 'All Dishes'
                  ? dishes.length
                  : dishes.filter((d) => d.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  className={`category-tab-btn ${
                    selectedCategory === cat ? 'active-tab' : ''
                  }`}
                  onClick={() => setSelectedCategory(cat)}
                >
                  <span>{cat}</span>
                  <span className="cat-count">({count})</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Catalog Grid */}
        {filteredDishes.length > 0 ? (
          <div className="dish-grid">
            {filteredDishes.map((dish) => (
              <DishCard
                key={dish.id}
                dish={dish}
                isOrderingOpen={isOrderingOpen}
                onAddToCart={onAddToCart}
              />
            ))}
          </div>
        ) : (
          <div className="empty-catalog-box">
            <div className="empty-icon">🍲</div>
            <h3>No dishes found</h3>
            <p>Try searching for a different dish name or switch categories.</p>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All Dishes');
              }}
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
