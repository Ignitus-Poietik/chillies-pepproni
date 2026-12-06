import { useEffect } from 'react';
import { FiX, FiShield, FiFileText, FiAlertTriangle, FiRefreshCw } from 'react-icons/fi';
import './LegalModal.css';

const TABS = [
  { id: 'terms', label: 'Terms of Service', icon: FiFileText },
  { id: 'privacy', label: 'Privacy Policy', icon: FiShield },
  { id: 'allergens', label: 'Allergens & Safety', icon: FiAlertTriangle },
  { id: 'refunds', label: 'Refunds & Delivery', icon: FiRefreshCw },
];

export default function LegalModal({ isOpen, activeTab = 'terms', onSelectTab, onClose, settings }) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const vendorName = settings?.vendor_name || 'Chilies & Pepperoni';
  const address = settings?.location_address || 'Plot 22, Ring Road Central, Accra, Ghana';
  const phone = settings?.phone_number || '+233 50 123 4567';

  return (
    <div className="legal-backdrop" role="dialog" aria-modal="true" aria-labelledby="legal-modal-title" onClick={onClose}>
      <div className="legal-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="legal-header">
          <div>
            <h2 id="legal-modal-title" className="legal-title">{vendorName} — Legal &amp; Policies</h2>
            <p className="legal-sub">Effective 2026 &middot; {address}</p>
          </div>
          <button type="button" className="legal-close" onClick={onClose} aria-label="Close legal dialog">
            <FiX aria-hidden="true" />
          </button>
        </div>

        <div className="legal-tabs" role="tablist" aria-label="Legal policy sections">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                className={`legal-tab ${isSelected ? 'is-active' : ''}`}
                onClick={() => onSelectTab(tab.id)}
              >
                <Icon aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="legal-body">
          {activeTab === 'terms' && (
            <div className="legal-section">
              <h3>1. Order Acceptance &amp; Pricing</h3>
              <p>
                All menu prices on {vendorName} are stated in Ghana Cedis (GHS). Submitting an order constitutes an
                offer to purchase; orders are confirmed once payment is verified via Paystack and accepted during
                active operating hours.
              </p>

              <h3>2. Payment Processing</h3>
              <p>
                Online payments (Mobile Money, Visa, Mastercard) are processed securely by Paystack. {vendorName} does
                not collect, view, or store your payment card numbers, CVV, or Mobile Money PINs on our servers.
              </p>

              <h3>3. Delivery Estimates &amp; Accuracy</h3>
              <p>
                Estimated preparation and dispatch times depend on kitchen volume, weather, and Accra traffic
                conditions. Customers are responsible for providing an accurate delivery address and reachable phone
                number for our dispatch riders.
              </p>

              <h3>4. Limitation of Liability</h3>
              <p>
                To the maximum extent permitted under the laws of the Republic of Ghana, {vendorName}&apos;s total
                liability for any order-related claim is limited to the purchase price paid for that order.
              </p>
            </div>
          )}

          {activeTab === 'privacy' && (
            <div className="legal-section">
              <h3>1. Data Protection Compliance</h3>
              <p>
                {vendorName} respects your privacy and handles personal data in accordance with the Ghana Data
                Protection Act, 2012 (Act 843) and standard data security practices.
              </p>

              <h3>2. Information We Collect</h3>
              <p>
                When you place an order, we collect only the details needed to prepare, deliver, and confirm your
                purchase: your name, phone number, email address (for receipts), delivery area/address, and optional
                kitchen preparation notes.
              </p>

              <h3>3. How We Use &amp; Share Your Data</h3>
              <p>
                Your contact and delivery details are used strictly to fulfill your order, coordinate with our
                dispatch rider, and verify payment with Paystack. We never sell, rent, or trade customer contact
                details to third-party marketers.
              </p>

              <h3>4. Retention &amp; Deletion Requests</h3>
              <p>
                Order records are retained for accounting, receipt verification, and dispute resolution. To request
                access to or deletion of your personal contact details, call or message us at {phone}.
              </p>
            </div>
          )}

          {activeTab === 'allergens' && (
            <div className="legal-section">
              <h3>1. Shared Kitchen &amp; Allergen Notice</h3>
              <p>
                Our kitchen prepares dishes using ingredients that may contain or come into contact with common
                allergens, including <strong>peanuts, tree nuts, shellfish/prawns, fish, soy, wheat/gluten, eggs,
                dairy, and sesame</strong>. Because all items are cooked in a shared wok and kitchen environment, we
                cannot guarantee that any dish is 100% allergen-free.
              </p>

              <h3>2. Spice &amp; Pepper Heat Advisory</h3>
              <p>
                Signature dishes use fresh habanero peppers, smoked chili oil, and traditional Ghanaian shito. If you
                have a spice sensitivity or dietary restriction, please add a preparation note to your bag item before
                checkout or call {phone} prior to ordering.
              </p>

              <h3>3. Food Handling</h3>
              <p>
                All meals are cooked fresh to order and sealed for dispatch. Please inspect your package upon delivery
                and consume hot meals promptly or refrigerate within 2 hours of receipt.
              </p>
            </div>
          )}

          {activeTab === 'refunds' && (
            <div className="legal-section">
              <h3>1. Cancellations</h3>
              <p>
                Because meals are wok-fired to order, cancellations are only possible before kitchen preparation
                begins. Call {phone} immediately with your order reference if you need to cancel or modify an order.
              </p>

              <h3>2. Missing, Incorrect, or Damaged Orders</h3>
              <p>
                If an item is missing, incorrect, or arrives damaged, please contact us at {phone} within 2 hours of
                delivery with your order reference and a brief photo. Verified issues are eligible for a prompt
                replacement or a refund back to your original Paystack payment method.
              </p>

              <h3>3. Unreachable Delivery</h3>
              <p>
                If a rider arrives at the provided address and cannot reach you after reasonable phone attempts, the
                order may be returned to our kitchen at {address} for pickup; delivery fees are non-refundable once
                dispatch has occurred.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
