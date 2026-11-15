import React from 'react';

export default function OrderSuccessModal({ order, settings, onClose }) {
  if (!order) return null;

  const whatsappNumber = (settings?.whatsapp_number || '+233501234567').replace(/[^0-9]/g, '');
  const whatsappText = encodeURIComponent(
    `Hello Chilies & Pepperoni! I just placed order ${order.order_reference} for GHS ${parseFloat(order.total_ghs).toFixed(2)}. Looking forward to my delicious food!`
  );
  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${whatsappText}`;
  const receiptUrl = `/api/orders/${order.order_reference}/receipt/`;

  return (
    <div className="modal-backdrop">
      <div className="modal-container success-modal" role="dialog">
        <div className="success-header">
          <div className="success-checkmark-circle">
            <span>✓</span>
          </div>
          <h2 className="success-title">Order Confirmed!</h2>
          <p className="success-sub">
            Your food order has been securely received by the Chilies &amp; Pepperoni kitchen.
          </p>
        </div>

        <div className="success-ref-card">
          <span className="ref-caption">Your Order Reference:</span>
          <span className="ref-code">{order.order_reference}</span>
          <span className="ref-status">
            Payment Status: <strong className="status-green">{order.payment_status?.toUpperCase() || 'PAID'}</strong>
          </span>
        </div>

        <div className="success-details-list">
          <div className="detail-row">
            <span>Customer:</span>
            <strong>{order.customer_full_name}</strong>
          </div>
          <div className="detail-row">
            <span>Phone:</span>
            <strong>{order.customer_phone}</strong>
          </div>
          <div className="detail-row">
            <span>Fulfillment:</span>
            <strong>{order.fulfillment_type?.toUpperCase()}</strong>
          </div>
          {order.delivery_town && (
            <div className="detail-row">
              <span>Destination:</span>
              <strong>{order.delivery_town}</strong>
            </div>
          )}
          <div className="detail-row total-highlight">
            <span>Total Paid:</span>
            <strong className="price-tag">GHS {parseFloat(order.total_ghs).toFixed(2)}</strong>
          </div>
        </div>

        <div className="success-actions">
          <a
            href={receiptUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-download-receipt"
          >
            <span>🖨️ Download / Print Receipt</span>
          </a>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-whatsapp-chat"
          >
            <span>💬 Track Order on WhatsApp</span>
          </a>

          <button
            type="button"
            className="btn-back-home"
            onClick={onClose}
          >
            Back to Home
          </button>
        </div>
      </div>
    </div>
  );
}
