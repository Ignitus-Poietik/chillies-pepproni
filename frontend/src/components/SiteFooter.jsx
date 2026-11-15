import { formatScheduleSummary } from '../utils/schedule';
import './SiteFooter.css';

export default function SiteFooter({ settings }) {
  const year = new Date().getFullYear();
  const name = settings?.vendor_name || 'Chilies & Pepperoni';

  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="site-footer-top">
          <div>
            <p className="site-footer-brand">{name}</p>
            <p className="site-footer-sub">
              {settings?.location_address || 'Plot 22, Ring Road Central, Accra'} &bull;{' '}
              {settings?.phone_number || '+233 50 123 4567'} &bull;{' '}
              {formatScheduleSummary(settings)}
            </p>
          </div>
        </div>

        <div className="site-footer-bottom">
          <p>&copy; {year} {name}. All prices in Ghana Cedis (GHS).</p>
          <p>Secured by Paystack (Mobile Money &amp; Card)</p>
        </div>
      </div>
    </footer>
  );
}
