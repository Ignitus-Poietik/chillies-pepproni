import { FiCheckCircle, FiPrinter, FiMessageSquare } from 'react-icons/fi';
import './OrderSuccessModal.css';

export default function OrderSuccessModal({ order, settings, onClose }) {
  if (!order) return null;

  const whatsappNumber = (settings?.whatsapp_number || '+233501234567').replace(
    /[^0-9]/g,
    ''
  );
  const whatsappMessage = encodeURIComponent(
    `Hello Chilies & Pepperoni, I placed order ${order.order_reference} (GHS ${parseFloat(
      order.total_ghs
    ).toFixed(2)}). Please share updates when ready.`
  );
  const whatsappHref = `https://wa.me/${whatsappNumber}?text=${whatsappMessage}`;
  const receiptHref = `/api/orders/${order.order_reference}/receipt/`;

  return (
    <div className="success-modal-backdrop" onClick={onClose}>
      <div
        className="success-modal-sheet"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-confirmed-heading"
      >
        <div className="success-modal-icon-wrap">
          <FiCheckCircle className="success-modal-icon" aria-hidden="true" />
        </div>

        <div>
          <h2 id="order-confirmed-heading" className="success-modal-heading">
            Order Confirmed
          </h2>
          <p className="success-modal-lead">
            Your order has been received by our kitchen at Ring Road Central and is queued for preparation.
          </p>
        </div>

        <div className="success-reference-box">
          <span className="success-reference-label">Order Reference</span>
          <span className="success-reference-code">{order.order_reference}</span>
          <span className="success-reference-status">
            Payment Status: {(order.payment_status || 'paid').toUpperCase()}
          </span>
        </div>

        <div className="success-ledger-box">
          <div className="success-ledger-row">
            <span>Customer</span>
            <strong>{order.customer_full_name}</strong>
          </div>
          <div className="success-ledger-row">
            <span>Phone</span>
            <strong>{order.customer_phone}</strong>
          </div>
          <div className="success-ledger-row">
            <span>Fulfillment</span>
            <strong>{order.fulfillment_type?.toUpperCase()}</strong>
          </div>
          {order.delivery_town && (
            <div className="success-ledger-row">
              <span>Neighborhood</span>
              <strong>{order.delivery_town}</strong>
            </div>
          )}
          <div className="success-ledger-row is-total">
            <span>Total Paid</span>
            <strong>GHS {parseFloat(order.total_ghs).toFixed(2)}</strong>
          </div>
        </div>

        <div className="success-actions-stack">
          <a
            href={receiptHref}
            target="_blank"
            rel="noopener noreferrer"
            className="success-receipt-link"
          >
            <FiPrinter aria-hidden="true" />
            <span>Download / Print Receipt</span>
          </a>

          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="success-whatsapp-link"
          >
            <FiMessageSquare aria-hidden="true" />
            <span>Chat with Kitchen on WhatsApp</span>
          </a>

          <button
            type="button"
            className="success-dismiss-btn"
            onClick={onClose}
          >
            Return to Storefront
          </button>
        </div>
      </div>
    </div>
  );
}
