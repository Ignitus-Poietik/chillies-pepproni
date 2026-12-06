import { useState } from 'react';
import { toast } from 'react-toastify';
import {
  FiX,
  FiTruck,
  FiMapPin,
  FiLock,
  FiCreditCard,
  FiAlertCircle,
} from 'react-icons/fi';
import { createOrder, verifyOrderPayment } from '../services/api';
import './CheckoutModal.css';

export default function CheckoutModal({
  isOpen,
  onClose,
  cartItems,
  settings,
  scheduleStatus,
  deliveryPlaces = [],
  deliveryTownFees = {},
  onOrderSuccess,
  onOpenLegal,
}) {
  const isDeliveryAllowed =
    scheduleStatus?.isDeliveryOpen ?? settings?.delivery_enabled ?? true;
  const isPickupAllowed =
    scheduleStatus?.isPickupOpen ?? settings?.pickup_enabled ?? true;

  const [nameMode, setNameMode] = useState('full');
  const [fullName, setFullName] = useState('');
  const [firstName, setFirstName] = useState('');
  const [middleName, setMiddleName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');

  const [fulfillment, setFulfillment] = useState(
    isDeliveryAllowed ? 'delivery' : 'pickup'
  );
  const [selectedTown, setSelectedTown] = useState(
    deliveryPlaces[0] || 'East Legon'
  );
  const [address, setAddress] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [acceptedPolicies, setAcceptedPolicies] = useState(false);

  if (!isOpen) return null;

  const activeFulfillment =
    fulfillment === 'delivery' && !isDeliveryAllowed ? 'pickup' : fulfillment;

  const subtotal = cartItems.reduce(
    (sum, item) => sum + parseFloat(item.dish.price_ghs) * item.quantity,
    0
  );

  let deliveryFee = 0;
  if (activeFulfillment === 'delivery') {
    if (selectedTown && deliveryTownFees[selectedTown] !== undefined) {
      deliveryFee = parseFloat(deliveryTownFees[selectedTown]);
    } else {
      deliveryFee = parseFloat(settings?.delivery_fee_ghs || 25);
    }
  }

  const grandTotal = subtotal + deliveryFee;

  const handleCheckoutSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (nameMode === 'full' && !fullName.trim()) {
      setErrorMessage('Please enter your full name.');
      return;
    }
    if (nameMode === 'split' && (!firstName.trim() || !lastName.trim())) {
      setErrorMessage('Please enter both your first and last name.');
      return;
    }
    if (!phone.trim()) {
      setErrorMessage('Please provide a phone number for dispatch updates.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMessage('Please provide a valid email address for your receipt.');
      return;
    }
    if (scheduleStatus && !scheduleStatus.isOrderingOpen) {
      setErrorMessage(
        scheduleStatus.closedReason ||
          'Online ordering is currently closed outside delivery hours.'
      );
      return;
    }
    if (activeFulfillment === 'delivery' && !isDeliveryAllowed) {
      setErrorMessage('Doorstep delivery is currently closed by the restaurant.');
      return;
    }
    if (activeFulfillment === 'delivery' && !address.trim()) {
      setErrorMessage('Please enter your street address or nearby landmark.');
      return;
    }

    setIsSubmitting(true);

    try {
      const itemsPayload = cartItems.map((item) => ({
        food_item_id: item.dish.id,
        quantity: item.quantity,
        item_note: item.note || '',
      }));

      const resolvedFullName =
        nameMode === 'full'
          ? fullName.trim()
          : `${firstName} ${middleName} ${lastName}`.replace(/\s+/g, ' ').trim();

      const orderPayload = {
        name_input_mode: nameMode,
        customer_full_name: resolvedFullName,
        customer_first_name: firstName.trim(),
        customer_middle_name: middleName.trim(),
        customer_last_name: lastName.trim(),
        customer_phone: phone.trim(),
        customer_email: email.trim(),
        fulfillment_type: activeFulfillment,
        delivery_town: activeFulfillment === 'delivery' ? selectedTown : '',
        delivery_address:
          activeFulfillment === 'delivery'
            ? address.trim()
            : `Store Pickup at ${settings?.location_address || 'Ring Road Central, Accra'}`,
        items: itemsPayload,
      };

      const result = await createOrder(orderPayload);
      const createdOrder = result.order;
      const paystackConfig = result.paystack_config;
      const publicKey =
        paystackConfig?.key ||
        settings?.paystack_public_key ||
        'pk_test_f6de2516f0f131877c2e4f6e4c0fce3f9d85d5ff';

      if (
        window.PaystackPop &&
        publicKey &&
        !publicKey.includes('sample') &&
        !publicKey.includes('demo')
      ) {
        const handler = window.PaystackPop.setup({
          key: publicKey,
          email: paystackConfig?.email || email.trim(),
          amount: paystackConfig?.amount || Math.round(grandTotal * 100),
          currency: 'GHS',
          ref: paystackConfig?.ref || createdOrder.order_reference,
          metadata: paystackConfig?.metadata || {
            order_reference: createdOrder.order_reference,
          },
          callback: function (response) {
            verifyOrderPayment(
              createdOrder.order_reference,
              response.reference
            )
              .then((verified) => {
                setIsSubmitting(false);
                toast.success(`Order ${createdOrder.order_reference} confirmed.`);
                onOrderSuccess(verified.order);
              })
              .catch((verifyErr) => {
                setIsSubmitting(false);
                const msg =
                  verifyErr.message || 'Payment verification failed.';
                setErrorMessage(msg);
                toast.error(msg);
              });
          },
          onClose: function () {
            setIsSubmitting(false);
            setErrorMessage('Payment window closed. You can retry when ready.');
          },
        });
        handler.openIframe();
      } else {
        const verified = await verifyOrderPayment(
          createdOrder.order_reference,
          `PAYSTACK-${Date.now()}`
        );
        setIsSubmitting(false);
        toast.success(`Order ${createdOrder.order_reference} confirmed.`);
        onOrderSuccess(verified.order);
      }
    } catch (err) {
      setIsSubmitting(false);
      const message = err.message || 'Unable to process order. Please try again.';
      setErrorMessage(message);
      toast.error(message);
    }
  };

  return (
    <div className="checkout-backdrop" onClick={onClose}>
      <div
        className="checkout-dialog"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-dialog-heading"
      >
        <div className="checkout-dialog-header">
          <h2 id="checkout-dialog-heading" className="checkout-dialog-title">
            Checkout
          </h2>
          <button
            type="button"
            className="checkout-dialog-close"
            onClick={onClose}
            aria-label="Close checkout dialog"
          >
            <FiX aria-hidden="true" />
          </button>
        </div>

        {errorMessage && (
          <div className="checkout-alert" role="alert">
            <FiAlertCircle aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleCheckoutSubmit} className="checkout-form">
          <fieldset className="checkout-fieldset">
            <div className="checkout-step-header">
              <h3 className="checkout-step-title">Your details</h3>
            </div>

            <div className="checkout-name-mode-tabs">
              <button
                type="button"
                className={`checkout-mode-btn ${nameMode === 'full' ? 'is-active' : ''}`}
                onClick={() => setNameMode('full')}
              >
                Full Name
              </button>
              <button
                type="button"
                className={`checkout-mode-btn ${nameMode === 'split' ? 'is-active' : ''}`}
                onClick={() => setNameMode('split')}
              >
                First &amp; Last Name
              </button>
            </div>

            {nameMode === 'full' ? (
              <div className="checkout-field">
                <label htmlFor="customer_full_name" className="checkout-label">
                  Full Name *
                </label>
                <input
                  id="customer_full_name"
                  name="customer_full_name"
                  type="text"
                  required
                  className="checkout-input"
                  placeholder="e.g. Kwame Mensah"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
            ) : (
              <div className="checkout-grid-3">
                <div className="checkout-field">
                  <label htmlFor="first_name" className="checkout-label">
                    First Name *
                  </label>
                  <input
                    id="first_name"
                    name="first_name"
                    type="text"
                    required
                    className="checkout-input"
                    placeholder="Kwame"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                  />
                </div>
                <div className="checkout-field">
                  <label htmlFor="middle_name" className="checkout-label">
                    Middle Name
                  </label>
                  <input
                    id="middle_name"
                    name="middle_name"
                    type="text"
                    className="checkout-input"
                    placeholder="Kofi"
                    value={middleName}
                    onChange={(e) => setMiddleName(e.target.value)}
                  />
                </div>
                <div className="checkout-field">
                  <label htmlFor="last_name" className="checkout-label">
                    Last Name *
                  </label>
                  <input
                    id="last_name"
                    name="last_name"
                    type="text"
                    required
                    className="checkout-input"
                    placeholder="Mensah"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                  />
                </div>
              </div>
            )}

            <div className="checkout-grid-2">
              <div className="checkout-field">
                <label htmlFor="customer_phone" className="checkout-label">
                  Phone Number (For Rider) *
                </label>
                <input
                  id="customer_phone"
                  name="customer_phone"
                  type="tel"
                  required
                  className="checkout-input"
                  placeholder="+233 24 123 4567"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>

              <div className="checkout-field">
                <label htmlFor="customer_email" className="checkout-label">
                  Email Address (For Receipt) *
                </label>
                <input
                  id="customer_email"
                  name="customer_email"
                  type="email"
                  required
                  className="checkout-input"
                  placeholder="kwame@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>
          </fieldset>

          <fieldset className="checkout-fieldset">
            <div className="checkout-step-header">
              <h3 className="checkout-step-title">Delivery or pickup</h3>
            </div>

            <div className="checkout-fulfillment-grid">
              <label
                className={`checkout-method-card ${
                  activeFulfillment === 'delivery' ? 'is-selected' : ''
                } ${!isDeliveryAllowed ? 'is-disabled' : ''}`}
              >
                <input
                  type="radio"
                  name="fulfillment_type"
                  value="delivery"
                  disabled={!isDeliveryAllowed}
                  checked={activeFulfillment === 'delivery'}
                  onChange={() => setFulfillment('delivery')}
                />
                <FiTruck className="checkout-method-icon" aria-hidden="true" />
                <span className="checkout-method-title">Doorstep Delivery</span>
                <span className="checkout-method-sub">
                  {isDeliveryAllowed
                    ? 'Dispatched hot to your area'
                    : 'Delivery currently closed'}
                </span>
              </label>

              <label
                className={`checkout-method-card ${
                  activeFulfillment === 'pickup' ? 'is-selected' : ''
                } ${!isPickupAllowed ? 'is-disabled' : ''}`}
              >
                <input
                  type="radio"
                  name="fulfillment_type"
                  value="pickup"
                  disabled={!isPickupAllowed}
                  checked={activeFulfillment === 'pickup'}
                  onChange={() => setFulfillment('pickup')}
                />
                <FiMapPin className="checkout-method-icon" aria-hidden="true" />
                <span className="checkout-method-title">Store Pickup</span>
                <span className="checkout-method-sub">Collect at Ring Road Central</span>
              </label>
            </div>

            {activeFulfillment === 'delivery' && (
              <>
                <div className="checkout-field">
                  <label htmlFor="delivery_town" className="checkout-label">
                    Delivery Neighborhood (Accra) *
                  </label>
                  <select
                    id="delivery_town"
                    name="delivery_town"
                    className="checkout-select"
                    value={selectedTown}
                    onChange={(e) => setSelectedTown(e.target.value)}
                  >
                    {deliveryPlaces.map((town) => {
                      const fee =
                        deliveryTownFees[town] ?? settings?.delivery_fee_ghs ?? 25;
                      return (
                        <option key={town} value={town}>
                          {town} (GHS {parseFloat(fee).toFixed(2)})
                        </option>
                      );
                    })}
                  </select>
                  <span className="checkout-fee-hint">
                    Delivery rate for {selectedTown}: GHS {deliveryFee.toFixed(2)}
                  </span>
                </div>

                <div className="checkout-field">
                  <label htmlFor="delivery_address" className="checkout-label">
                    Street Address, House Number &amp; Landmark *
                  </label>
                  <textarea
                    id="delivery_address"
                    name="delivery_address"
                    rows={2}
                    required
                    className="checkout-textarea"
                    placeholder="e.g. House 14, Boundary Road, near American House..."
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                </div>
              </>
            )}
          </fieldset>

          <div className="checkout-summary-ledger">
            <div className="checkout-ledger-row">
              <span>Dishes Subtotal</span>
              <span>GHS {subtotal.toFixed(2)}</span>
            </div>
            <div className="checkout-ledger-row">
              <span>
                {activeFulfillment === 'delivery'
                  ? `Delivery (${selectedTown})`
                  : 'Store Pickup'}
              </span>
              <span>GHS {deliveryFee.toFixed(2)}</span>
            </div>
            <div className="checkout-ledger-row is-total">
              <span>Total Payable</span>
              <span>GHS {grandTotal.toFixed(2)}</span>
            </div>
          </div>

          <label className="checkout-consent-box">
            <input
              type="checkbox"
              checked={acceptedPolicies}
              onChange={(e) => setAcceptedPolicies(e.target.checked)}
              required
            />
            <span>
              I acknowledge the{' '}
              <button type="button" className="checkout-legal-link" onClick={() => onOpenLegal?.('allergens')}>
                Allergen &amp; Food Safety Notice
              </button>
              ,{' '}
              <button type="button" className="checkout-legal-link" onClick={() => onOpenLegal?.('terms')}>
                Terms of Service
              </button>
              ,{' '}
              <button type="button" className="checkout-legal-link" onClick={() => onOpenLegal?.('privacy')}>
                Privacy Policy
              </button>
              , and{' '}
              <button type="button" className="checkout-legal-link" onClick={() => onOpenLegal?.('refunds')}>
                Refund Policy
              </button>
              .
            </span>
          </label>

          <div className="checkout-submit-area">
            <button
              type="submit"
              className="btn-primary checkout-pay-btn"
              disabled={isSubmitting || !acceptedPolicies}
            >
              <FiLock aria-hidden="true" />
              <span>
                {isSubmitting
                  ? 'Authorizing Payment...'
                  : `Pay GHS ${grandTotal.toFixed(2)} with Paystack`}
              </span>
            </button>

            <p className="checkout-channels-caption">
              <FiCreditCard aria-hidden="true" />
              <span>MTN MoMo, Telecel Cash, AT Money, Visa &amp; Mastercard supported</span>
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}
