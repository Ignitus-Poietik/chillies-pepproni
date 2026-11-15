import React, { useState } from 'react';
import { createOrder, verifyOrderPayment } from '../services/api';

export default function CheckoutModal({
  isOpen,
  onClose,
  cartItems,
  settings,
  deliveryPlaces = [],
  deliveryTownFees = {},
  onOrderSuccess
}) {
  if (!isOpen) return null;

  // Form states
  const [nameMode, setNameMode] = useState('full'); // 'full' or 'split'
  const [fullName, setFullName] = useState('');
  const [firstName, setFirstName] = useState('');
  const [middleName, setMiddleName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');

  const [fulfillment, setFulfillment] = useState('delivery'); // 'delivery' or 'pickup'
  const [selectedTown, setSelectedTown] = useState(deliveryPlaces[0] || 'East Legon');
  const [address, setAddress] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Calculations
  const subtotal = cartItems.reduce(
    (sum, it) => sum + parseFloat(it.dish.price_ghs) * it.quantity,
    0
  );

  let deliveryFee = 0;
  if (fulfillment === 'delivery') {
    if (selectedTown && deliveryTownFees[selectedTown]) {
      deliveryFee = parseFloat(deliveryTownFees[selectedTown]);
    } else {
      deliveryFee = parseFloat(settings?.delivery_fee_ghs || 25);
    }
  }

  const grandTotal = subtotal + deliveryFee;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    // Validation
    if (nameMode === 'full' && !fullName.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (nameMode === 'split' && (!firstName.trim() || !lastName.trim())) {
      setErrorMsg('Please enter your first and last name.');
      return;
    }
    if (!phone.trim()) {
      setErrorMsg('Please provide your phone number for order updates.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Please provide a valid email address for receipt delivery.');
      return;
    }
    if (fulfillment === 'delivery' && !address.trim()) {
      setErrorMsg('Please provide your delivery street address or landmark.');
      return;
    }

    setIsSubmitting(true);

    try {
      // 1. Prepare items payload
      const itemsPayload = cartItems.map((it) => ({
        food_item_id: it.dish.id,
        quantity: it.quantity,
        item_note: it.note || '',
      }));

      // 2. Submit order to backend
      const payload = {
        name_input_mode: nameMode,
        customer_full_name:
          nameMode === 'full' ? fullName.trim() : `${firstName} ${middleName} ${lastName}`.trim(),
        customer_first_name: firstName.trim(),
        customer_middle_name: middleName.trim(),
        customer_last_name: lastName.trim(),
        customer_phone: phone.trim(),
        customer_email: email.trim(),
        fulfillment_type: fulfillment,
        delivery_town: fulfillment === 'delivery' ? selectedTown : '',
        delivery_address: fulfillment === 'delivery' ? address.trim() : 'Store Pickup at ' + (settings?.location_address || 'Accra'),
        items: itemsPayload,
      };

      const result = await createOrder(payload);
      const createdOrder = result.order;
      const paystackConfig = result.paystack_config;

      // 3. Trigger Paystack payment flow
      // If Paystack inline script is available in window.PaystackPop, trigger it.
      // Otherwise provide an immediate simulation modal for demo/test mode.
      if (window.PaystackPop && paystackConfig && paystackConfig.key && !paystackConfig.key.includes('sample')) {
        const handler = window.PaystackPop.setup({
          key: paystackConfig.key,
          email: paystackConfig.email,
          amount: paystackConfig.amount,
          currency: 'GHS',
          ref: paystackConfig.ref,
          metadata: paystackConfig.metadata,
          callback: async (response) => {
            const verifyRes = await verifyOrderPayment(createdOrder.order_reference, response.reference);
            setIsSubmitting(false);
            onOrderSuccess(verifyRes.order);
          },
          onClose: () => {
            setIsSubmitting(false);
            setErrorMsg('Payment cancelled. You can retry when ready.');
          },
        });
        handler.openIframe();
      } else {
        // Fast, reliable instant verification simulation
        setTimeout(async () => {
          try {
            const verifyRes = await verifyOrderPayment(
              createdOrder.order_reference,
              `DEMO-PAY-${Date.now()}`
            );
            setIsSubmitting(false);
            onOrderSuccess(verifyRes.order);
          } catch (err) {
            setIsSubmitting(false);
            onOrderSuccess(createdOrder);
          }
        }, 1200);
      }
    } catch (err) {
      setIsSubmitting(false);
      setErrorMsg(err.message || 'Error processing your order. Please try again.');
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-container checkout-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="modal-header">
          <div className="modal-title-group">
            <span className="modal-icon">🌶️</span>
            <h3>Checkout &amp; Payment</h3>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        {errorMsg && (
          <div className="modal-error-alert">
            <span>⚠️ {errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="checkout-form">
          {/* Step 1: Customer Info */}
          <div className="form-section">
            <div className="section-head">
              <span className="step-num">1</span>
              <h4>Contact &amp; Identification</h4>
            </div>

            {/* Name Mode Toggle */}
            <div className="name-mode-toggle">
              <button
                type="button"
                className={`toggle-tab ${nameMode === 'full' ? 'active' : ''}`}
                onClick={() => setNameMode('full')}
              >
                Full Name
              </button>
              <button
                type="button"
                className={`toggle-tab ${nameMode === 'split' ? 'active' : ''}`}
                onClick={() => setNameMode('split')}
              >
                Split (First / Last)
              </button>
            </div>

            {nameMode === 'full' ? (
              <div className="form-group">
                <label>Your Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kwame Mensah"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
            ) : (
              <div className="form-row-3">
                <div className="form-group">
                  <label>First Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="Kwame"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>Middle Name</label>
                  <input
                    type="text"
                    placeholder="Kofi"
                    value={middleName}
                    onChange={(e) => setMiddleName(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>Last Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="Mensah"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                  />
                </div>
              </div>
            )}

            <div className="form-row-2">
              <div className="form-group">
                <label>Phone Number (for rider) *</label>
                <input
                  type="tel"
                  required
                  placeholder="+233 24 123 4567"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>Email Address (for receipt) *</label>
                <input
                  type="email"
                  required
                  placeholder="kwame@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Step 2: Fulfillment & Location */}
          <div className="form-section">
            <div className="section-head">
              <span className="step-num">2</span>
              <h4>Fulfillment &amp; Location</h4>
            </div>

            <div className="fulfillment-switch">
              <label
                className={`radio-card ${fulfillment === 'delivery' ? 'selected' : ''}`}
              >
                <input
                  type="radio"
                  name="fulfillment"
                  value="delivery"
                  checked={fulfillment === 'delivery'}
                  onChange={() => setFulfillment('delivery')}
                />
                <span className="radio-icon">🛵</span>
                <span className="radio-title">Doorstep Delivery</span>
                <span className="radio-sub">Delivered hot to your door</span>
              </label>

              <label
                className={`radio-card ${fulfillment === 'pickup' ? 'selected' : ''}`}
              >
                <input
                  type="radio"
                  name="fulfillment"
                  value="pickup"
                  checked={fulfillment === 'pickup'}
                  onChange={() => setFulfillment('pickup')}
                />
                <span className="radio-icon">🛍️</span>
                <span className="radio-title">Store Pickup</span>
                <span className="radio-sub">Pick up free at kitchen</span>
              </label>
            </div>

            {fulfillment === 'delivery' && (
              <div className="delivery-location-inputs">
                <div className="form-group">
                  <label>Select Delivery Neighborhood (Accra) *</label>
                  <select
                    className="select-dropdown"
                    value={selectedTown}
                    onChange={(e) => setSelectedTown(e.target.value)}
                  >
                    {deliveryPlaces.map((town) => {
                      const fee = deliveryTownFees[town] || settings?.delivery_fee_ghs || 25;
                      return (
                        <option key={town} value={town}>
                          {town} — GHS {parseFloat(fee).toFixed(2)}
                        </option>
                      );
                    })}
                  </select>
                  <small className="field-hint">
                    Custom zone fee applied automatically: <strong>GHS {deliveryFee.toFixed(2)}</strong>
                  </small>
                </div>

                <div className="form-group">
                  <label>Street Address / Landmark / Gate Code *</label>
                  <textarea
                    rows={2}
                    required
                    placeholder="e.g. House 24, Boundary Road, Near A&C Mall gate 2..."
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Financial Breakdown Box */}
          <div className="checkout-summary-box">
            <div className="summary-row">
              <span>Food Items Subtotal ({cartItems.reduce((acc, it) => acc + it.quantity, 0)}):</span>
              <span>GHS {subtotal.toFixed(2)}</span>
            </div>
            <div className="summary-row">
              <span>
                {fulfillment === 'delivery' ? `Delivery Fee (${selectedTown}):` : 'Store Pickup:'}
              </span>
              <span>GHS {deliveryFee.toFixed(2)}</span>
            </div>
            <div className="summary-row grand-total-row">
              <span className="grand-label">Grand Total (GHS):</span>
              <span className="grand-value">GHS {grandTotal.toFixed(2)}</span>
            </div>
          </div>

          {/* Payment CTA */}
          <div className="checkout-footer">
            <button
              type="submit"
              className="btn-pay-submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <span>⏳ Securing Order with Paystack...</span>
              ) : (
                <span>🔒 Pay GHS {grandTotal.toFixed(2)} with Paystack</span>
              )}
            </button>

            <div className="payment-channels-note">
              <span>Supported: MTN MoMo • Telecel Cash • AT Money • Visa / Mastercard</span>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
