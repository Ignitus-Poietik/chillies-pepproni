import {
  FiShoppingBag,
  FiX,
  FiTrash2,
  FiPlus,
  FiMinus,
  FiArrowRight,
  FiLock,
} from 'react-icons/fi';
import './CartDrawer.css';

const FALLBACK_THUMB =
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop&q=90&sharp=15';

function sharpenThumbUrl(url) {
  if (!url) return FALLBACK_THUMB;
  if (url.includes('images.unsplash.com')) {
    const baseUrl = url.split('?')[0];
    return `${baseUrl}?w=600&auto=format&fit=crop&q=90&sharp=15`;
  }
  return url;
}

export default function CartDrawer({
  isOpen,
  onClose,
  cartItems,
  onUpdateQty,
  onUpdateNote,
  onRemoveItem,
  onProceedToCheckout,
  isOrderingOpen,
}) {
  if (!isOpen) return null;

  const subtotal = cartItems.reduce(
    (sum, item) => sum + parseFloat(item.dish.price_ghs) * item.quantity,
    0
  );
  const totalUnits = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="cart-drawer-backdrop" onClick={onClose}>
      <aside
        className="cart-drawer"
        onClick={(e) => e.stopPropagation()}
        aria-label="Order bag"
      >
        <div className="cart-drawer-header">
          <div className="cart-drawer-title-group">
            <FiShoppingBag className="cart-drawer-bag-icon" aria-hidden="true" />
            <h2 className="cart-drawer-title">Your Order Bag</h2>
            <span className="cart-drawer-count">{totalUnits}</span>
          </div>
          <button
            type="button"
            className="cart-drawer-close"
            onClick={onClose}
            aria-label="Close bag drawer"
          >
            <FiX aria-hidden="true" />
          </button>
        </div>

        <div className="cart-drawer-body">
          {cartItems.length === 0 ? (
            <div className="cart-empty-box">
              <FiShoppingBag className="cart-empty-icon" aria-hidden="true" />
              <h3 className="cart-empty-heading">Your bag is empty</h3>
              <p className="cart-empty-text">
                Select dishes from our stir-fry noodle, party jollof, or fried rice menu to begin your order.
              </p>
              <button type="button" className="btn-primary" onClick={onClose}>
                Browse Menu
              </button>
            </div>
          ) : (
            <div className="cart-items-stack">
              {cartItems.map((item) => {
                const lineTotal = (
                  parseFloat(item.dish.price_ghs) * item.quantity
                ).toFixed(2);

                return (
                  <div key={item.dish.id} className="cart-item-card">
                    <div className="cart-item-header">
                      <img
                        src={sharpenThumbUrl(item.dish.image_url)}
                        alt={item.dish.name}
                        className="cart-item-thumb"
                      />
                      <div className="cart-item-details">
                        <h3 className="cart-item-name">{item.dish.name}</h3>
                        <p className="cart-item-sub">
                          {item.dish.portion_size} &bull; GHS{' '}
                          {parseFloat(item.dish.price_ghs).toFixed(2)}
                        </p>
                      </div>
                      <button
                        type="button"
                        className="cart-item-delete"
                        onClick={() => onRemoveItem(item.dish.id)}
                        title="Remove dish"
                        aria-label={`Remove ${item.dish.name}`}
                      >
                        <FiTrash2 aria-hidden="true" />
                      </button>
                    </div>

                    <div className="cart-item-Midrow">
                      <div className="cart-stepper">
                        <button
                          type="button"
                          className="cart-stepper-btn"
                          onClick={() => onUpdateQty(item.dish.id, item.quantity - 1)}
                          aria-label="Decrease quantity"
                        >
                          <FiMinus aria-hidden="true" />
                        </button>
                        <span className="cart-stepper-qty">{item.quantity}</span>
                        <button
                          type="button"
                          className="cart-stepper-btn"
                          onClick={() => onUpdateQty(item.dish.id, item.quantity + 1)}
                          aria-label="Increase quantity"
                        >
                          <FiPlus aria-hidden="true" />
                        </button>
                      </div>

                      <div className="cart-item-line-price">GHS {lineTotal}</div>
                    </div>

                    <div className="cart-item-note-field">
                      <label
                        htmlFor={`note-${item.dish.id}`}
                        className="cart-note-label"
                      >
                        Kitchen Preparation Note (Optional)
                      </label>
                      <input
                        id={`note-${item.dish.id}`}
                        type="text"
                        className="cart-note-input"
                        placeholder="e.g. Extra pepper on the side, no onions..."
                        value={item.note || ''}
                        onChange={(e) => onUpdateNote(item.dish.id, e.target.value)}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {cartItems.length > 0 && (
          <div className="cart-drawer-footer">
            <div className="cart-totals-ledger">
              <div className="cart-ledger-line">
                <span>Items Subtotal ({totalUnits})</span>
                <span>GHS {subtotal.toFixed(2)}</span>
              </div>
              <div className="cart-ledger-line">
                <span>Delivery Fee</span>
                <span>Selected at checkout</span>
              </div>
              <div className="cart-ledger-line is-grand">
                <span>Estimated Total</span>
                <span>GHS {subtotal.toFixed(2)}</span>
              </div>
            </div>

            {isOrderingOpen ? (
              <button
                type="button"
                className="btn-primary cart-checkout-btn"
                onClick={onProceedToCheckout}
              >
                <span>Proceed to Checkout</span>
                <FiArrowRight aria-hidden="true" />
              </button>
            ) : (
              <button type="button" className="btn-primary cart-checkout-btn" disabled>
                Ordering Temporarily Paused
              </button>
            )}

            <div className="cart-security-caption">
              <FiLock aria-hidden="true" />
              <span>Verified checkout via Paystack (Mobile Money &amp; Card)</span>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
