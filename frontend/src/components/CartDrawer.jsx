import React from 'react';

export default function CartDrawer({
  isOpen,
  onClose,
  cartItems,
  onUpdateQty,
  onUpdateNote,
  onRemoveItem,
  onProceedToCheckout,
  isOrderingOpen
}) {
  if (!isOpen) return null;

  const subtotal = cartItems.reduce(
    (sum, it) => sum + parseFloat(it.dish.price_ghs) * it.quantity,
    0
  );

  return (
    <div className="cart-drawer-overlay" onClick={onClose}>
      <aside
        className="cart-drawer-panel"
        onClick={(e) => e.stopPropagation()}
        aria-label="Order Bag Drawer"
      >
        {/* Drawer Header */}
        <div className="cart-drawer-header">
          <div className="cart-header-title">
            <span className="cart-title-icon">🛍️</span>
            <h3>Your Order Bag</h3>
            <span className="cart-badge-count">{cartItems.length}</span>
          </div>
          <button
            type="button"
            className="cart-close-btn"
            onClick={onClose}
            aria-label="Close bag drawer"
          >
            ✕
          </button>
        </div>

        {/* Drawer Body: Items List */}
        <div className="cart-drawer-body">
          {cartItems.length === 0 ? (
            <div className="cart-empty-state">
              <div className="empty-cart-icon">🌶️</div>
              <h4>Your bag is currently empty</h4>
              <p>Explore our spicy stir-fry noodles, smoky jollof bowls, and chilled drinks to get started!</p>
              <button
                type="button"
                className="btn-primary"
                onClick={onClose}
              >
                Browse Menu
              </button>
            </div>
          ) : (
            <div className="cart-items-list">
              {cartItems.map((item) => {
                const lineTotal = (
                  parseFloat(item.dish.price_ghs) * item.quantity
                ).toFixed(2);

                return (
                  <div key={item.dish.id} className="cart-item-row">
                    <div className="cart-item-top">
                      <img
                        src={item.dish.image_url || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400'}
                        alt={item.dish.name}
                        className="cart-item-thumb"
                      />
                      <div className="cart-item-info">
                        <h4 className="cart-item-name">{item.dish.name}</h4>
                        <div className="cart-item-meta">
                          <span>{item.dish.portion_size}</span>
                          <span className="meta-dot">•</span>
                          <span className="cart-unit-price">
                            GHS {parseFloat(item.dish.price_ghs).toFixed(2)} each
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        className="cart-item-remove-btn"
                        onClick={() => onRemoveItem(item.dish.id)}
                        title="Remove item"
                      >
                        🗑️
                      </button>
                    </div>

                    {/* Quantity modifier & line price */}
                    <div className="cart-item-controls">
                      <div className="cart-qty-stepper">
                        <button
                          type="button"
                          className="stepper-btn"
                          onClick={() => onUpdateQty(item.dish.id, item.quantity - 1)}
                        >
                          -
                        </button>
                        <span className="stepper-value">{item.quantity}</span>
                        <button
                          type="button"
                          className="stepper-btn"
                          onClick={() => onUpdateQty(item.dish.id, item.quantity + 1)}
                        >
                          +
                        </button>
                      </div>

                      <div className="cart-line-total">
                        <span className="curr">GHS</span> {lineTotal}
                      </div>
                    </div>

                    {/* Custom instructions note input */}
                    <div className="cart-item-note-wrapper">
                      <label className="note-label">
                        Special Instructions / Spice Preference:
                      </label>
                      <input
                        type="text"
                        className="note-input"
                        placeholder="e.g. Extra spicy, pack sauce separately, no onions..."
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

        {/* Drawer Footer: Financial breakdown & Checkout */}
        {cartItems.length > 0 && (
          <div className="cart-drawer-footer">
            <div className="cart-summary-box">
              <div className="summary-line">
                <span>Subtotal ({cartItems.reduce((acc, it) => acc + it.quantity, 0)} items):</span>
                <span className="summary-val">GHS {subtotal.toFixed(2)}</span>
              </div>
              <div className="summary-line text-muted">
                <span>Estimated Delivery:</span>
                <span className="summary-val">Calculated at checkout</span>
              </div>
              <div className="summary-line total-line">
                <span>Estimated Total:</span>
                <span className="summary-val highlight">GHS {subtotal.toFixed(2)}</span>
              </div>
            </div>

            {isOrderingOpen ? (
              <button
                type="button"
                className="btn-checkout-submit"
                onClick={onProceedToCheckout}
              >
                <span>Continue to Checkout →</span>
              </button>
            ) : (
              <button type="button" className="btn-disabled" disabled>
                Kitchen Closed for Orders
              </button>
            )}

            <div className="cart-secure-badge">
              <span>🔒 100% Secure Checkout powered by Paystack</span>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
