import { useState } from 'react';
import { FiPlus, FiMinus, FiCheck, FiShoppingBag } from 'react-icons/fi';
import './DishCard.css';

const FALLBACK_DISH_IMAGE =
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=1400&auto=format&fit=crop&q=92&sharp=15';

function sharpenImageUrl(url) {
  if (!url) return FALLBACK_DISH_IMAGE;
  if (url.includes('images.unsplash.com')) {
    return `${url.split('?')[0]}?w=1400&auto=format&fit=crop&q=92&sharp=15`;
  }
  return url;
}

export default function DishCard({ dish, isOrderingOpen, onAddToCart }) {
  const [quantity, setQuantity] = useState(1);
  const [imageFailed, setImageFailed] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const canOrder = dish.is_available && isOrderingOpen;

  const handleAdd = () => {
    if (!canOrder) return;
    onAddToCart(dish, quantity);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1000);
  };

  return (
    <article className={`dish ${!dish.is_available ? 'is-sold-out' : ''}`}>
      <div className="dish-photo">
        <img
          src={imageFailed ? FALLBACK_DISH_IMAGE : sharpenImageUrl(dish.image_url)}
          alt={dish.name}
          className="dish-img"
          onError={() => setImageFailed(true)}
          loading="lazy"
          decoding="async"
        />

        {dish.badge && <span className="dish-badge">{dish.badge}</span>}

        {!dish.is_available && (
          <span className="dish-sold-out-tag">Sold Out</span>
        )}
      </div>

      <div className="dish-body">
        <div className="dish-meta-row">
          <span className="dish-category">{dish.category}</span>
          <span className="dish-portion">{dish.portion_size}</span>
        </div>

        <h3 className="dish-name">{dish.name}</h3>
        <p className="dish-desc">{dish.description}</p>

        <div className="dish-footer">
          <div className="dish-price-wrap">
            <span className="dish-currency">GHS</span>
            <span className="dish-price">
              {parseFloat(dish.price_ghs).toFixed(2)}
            </span>
          </div>

          {canOrder ? (
            <div className="dish-controls">
              <div className="dish-stepper" aria-label="Select quantity">
                <button
                  type="button"
                  className="dish-stepper-btn"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                >
                  <FiMinus aria-hidden="true" />
                </button>
                <span className="dish-stepper-qty">{quantity}</span>
                <button
                  type="button"
                  className="dish-stepper-btn"
                  onClick={() => setQuantity((q) => q + 1)}
                  aria-label="Increase quantity"
                >
                  <FiPlus aria-hidden="true" />
                </button>
              </div>

              <button
                type="button"
                className={`dish-add ${justAdded ? 'is-added' : ''}`}
                onClick={handleAdd}
              >
                {justAdded ? (
                  <>
                    <FiCheck aria-hidden="true" />
                    <span>Added</span>
                  </>
                ) : (
                  <>
                    <FiShoppingBag aria-hidden="true" />
                    <span>Add</span>
                  </>
                )}
              </button>
            </div>
          ) : (
            <button type="button" className="dish-disabled-btn" disabled>
              {!dish.is_available ? 'Sold Out' : 'Paused'}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
