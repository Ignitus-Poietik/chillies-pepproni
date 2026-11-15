import { useState, useMemo } from 'react';
import { FiSearch, FiX, FiInbox } from 'react-icons/fi';
import DishCard from './DishCard';
import './FoodCatalog.css';

export default function FoodCatalog({
  dishes = [],
  categories = [],
  settings,
  isOrderingOpen: propIsOrderingOpen,
  onAddToCart,
  selectedCategory,
  onSelectCategory,
}) {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredDishes = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return dishes.filter((dish) => {
      const matchesCategory =
        !selectedCategory ||
        selectedCategory === 'All Dishes' ||
        dish.category === selectedCategory;
      const matchesSearch =
        !q ||
        dish.name.toLowerCase().includes(q) ||
        dish.description.toLowerCase().includes(q) ||
        dish.category.toLowerCase().includes(q) ||
        (dish.badge && dish.badge.toLowerCase().includes(q));
      return matchesCategory && matchesSearch;
    });
  }, [dishes, selectedCategory, searchQuery]);

  const isOrderingOpen =
    propIsOrderingOpen !== undefined
      ? propIsOrderingOpen
      : settings?.is_ordering_open ?? true;

  return (
    <section id="menu" className="menu">
      <div className="menu-inner">
        <header className="menu-head">
          <div className="menu-head-copy">
            <span className="menu-eyebrow">Freshly Prepared Menu</span>
            <h2 className="menu-title">Signature Dishes &amp; Rice Bowls</h2>
            <p className="menu-subtitle">
              Select from wok-fired noodles, smoky Ghanaian party jollof, loaded basmati fried rice, and savory sides.
            </p>
          </div>

          <label className="menu-search">
            <FiSearch className="menu-search-icon" aria-hidden="true" />
            <input
              type="search"
              className="menu-search-input"
              placeholder="Search dishes, bowls, or sides..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search the menu"
            />
            {searchQuery && (
              <button
                type="button"
                className="menu-search-clear"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
              >
                <FiX aria-hidden="true" />
              </button>
            )}
          </label>
        </header>

        <nav className="menu-tabs" aria-label="Menu categories">
          {categories.map((category) => {
            const count =
              category === 'All Dishes'
                ? dishes.length
                : dishes.filter((d) => d.category === category).length;
            const isActive = selectedCategory === category;

            return (
              <button
                key={category}
                type="button"
                className={`menu-tab ${isActive ? 'is-active' : ''}`}
                aria-pressed={isActive}
                onClick={() => onSelectCategory(category)}
              >
                <span>{category}</span>
                <span className="menu-tab-count">{count}</span>
              </button>
            );
          })}
        </nav>

        {filteredDishes.length > 0 ? (
          <div className="menu-grid">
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
          <div className="menu-empty">
            <FiInbox className="menu-empty-icon" aria-hidden="true" />
            <h3 className="menu-empty-title">No matching items found</h3>
            <p className="menu-empty-text">
              Try another search term or switch categories to browse the full catalog.
            </p>
            <button
              type="button"
              className="btn-outline"
              onClick={() => {
                setSearchQuery('');
                onSelectCategory('All Dishes');
              }}
            >
              Show All Products
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
