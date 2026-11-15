import React, { useState } from 'react';

export default function DishCard({ dish, isOrderingOpen, onAddToCart }) {
  const [qty, setQty] = useState(1);
  const [imgError, setImgError] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const fallbackImage =
    'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&auto=format&fit=crop&q=80';

  const handleAdd = () => {
    if (!dish.is_available || !isOrderingOpen) return;
    onAddToCart(dish, qty);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 900);
  };

  const getBadgeClass = (badge) => {
    if (!badge) return '';
    const b = badge.toLowerCase();
    if (b.includes('hot') || b.includes('chili') || b.includes('extra')) return 'badge-extra-hot';
    if (b.includes('best') || b.includes('seller')) return 'badge-best-seller';
    if (b.includes('chef')) return 'badge-chef-choice';
    return 'badge-special';
  };

  return (
    <article className={`dish-card ${!dish.is_available ? 'dish-sold-out' : ''}`}>
      <div className="dish-image-wrapper">
        <img
          src={imgError || !dish.image_url ? fallbackImage : dish.image_url}
          alt={dish.name}
          className="dish-image"
          onError={() => setImgError(true)}
          loading="lazy"
        />

        {dish.badge && (
          <span className={`dish-badge ${getBadgeClass(dish.badge)}`}>
            {dish.badge}
          </span>
        )}

        <div className="dish-availability-tag">
          {dish.is_available ? (
            <span className="avail-pill avail-yes">Available</span>
          ) : (
            <span className="avail-pill avail-no">Sold Out</span>
          )}
        </div>
      </div>

      <div className="dish-content">
        <div className="dish-meta">
          <span className="dish-category-label">{dish.category}</span>
          <span className="dish-portion">{dish.portion_size}</span>
        </div>

        <h3 className="dish-name">{dish.name}</h3>

        <p className="dish-desc">{dish.description}</p>

        <div className="dish-footer">
          <div className="dish-price-group">
            <span className="price-currency">GHS</span>
            <span className="price-amount">{parseFloat(dish.price_ghs).toFixed(2)}</span>
          </div>

          <div className="dish-actions">
            {dish.is_available && isOrderingOpen ? (
              <div className="action-row">
                <div className="qty-picker">
                  <button
                    type="button"
                    className="qty-btn"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                  >
                    -
                  </button>
                  <span className="qty-display">{qty}</span>
                  <button
                    type="button"
                    className="qty-btn"
                    onClick={() => setQty((q) => q + 1)}
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  className={`btn-add-to-bag ${justAdded ? 'added-success' : ''}`}
                  onClick={handleAdd}
                >
                  {justAdded ? '✓ Added!' : '+ Add to Bag'}
                </button>
              </div>
            ) : (
              <button type="button" className="btn-disabled" disabled>
                {!dish.is_available ? 'Sold Out' : 'Kitchen Resting'}
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
