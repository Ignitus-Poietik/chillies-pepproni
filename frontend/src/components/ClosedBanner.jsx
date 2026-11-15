import { FiAlertCircle, FiClock } from 'react-icons/fi';
import './ClosedBanner.css';

export default function ClosedBanner({ scheduleStatus }) {
  if (!scheduleStatus) return null;

  const { isOrderingOpen, isDeliveryOpen, isOutsideHours, closedReason } =
    scheduleStatus;

  if (isOrderingOpen && isDeliveryOpen) return null;

  const bannerMessage = !isOrderingOpen
    ? closedReason ||
      'Online ordering is currently closed outside our operating hours.'
    : 'Doorstep delivery is currently closed. Store pickup orders remain open.';

  return (
    <div className="closed-banner" role="status">
      <div className="closed-banner-inner">
        {isOutsideHours ? (
          <FiClock className="closed-banner-icon" aria-hidden="true" />
        ) : (
          <FiAlertCircle className="closed-banner-icon" aria-hidden="true" />
        )}
        <span>{bannerMessage}</span>
      </div>
    </div>
  );
}
