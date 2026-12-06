import { formatScheduleSummary } from '../utils/schedule';
import './AboutSection.css';

export default function AboutSection({ settings, deliveryPlaces = [] }) {
  const areas = deliveryPlaces.length
    ? deliveryPlaces
    : [
        'East Legon',
        'Cantonments',
        'Osu / Ring Road',
        'Airport Residential',
        'Dzorwulu / Roman Ridge',
        'Spintex',
        'Labone',
        'Adabraka',
      ];
  const phone = settings?.phone_number || '+233 50 123 4567';
  const whatsapp = (settings?.whatsapp_number || '+233501234567').replace(
    /[^0-9]/g,
    ''
  );
  const address =
    settings?.location_address || 'Plot 22, Ring Road Central, Accra, Ghana';
  const scheduleLabel = formatScheduleSummary(settings);

  return (
    <section id="about" className="about">
      <div className="about-inner">
        <div className="about-story">
          <h2 className="about-title">Hours, Location &amp; Delivery</h2>
          <p className="about-text">
            {settings?.vendor_name || 'Chilies & Pepperoni'} cooks wok stir-fry
            noodles, firewood party jollof, and loaded fried rice fresh to order
            at {address}.
          </p>
          <p className="about-text">
            If you prefer mild heat or extra pepper on the side, add a kitchen
            note to any dish in your order bag before checkout.
          </p>
        </div>

        <dl id="location" className="about-ledger">
          <div className="about-ledger-row">
            <dt className="about-ledger-term">Kitchen &amp; Pickup</dt>
            <dd className="about-ledger-detail">{address}</dd>
          </div>

          <div className="about-ledger-row">
            <dt className="about-ledger-term">Operating Hours</dt>
            <dd className="about-ledger-detail">{scheduleLabel}</dd>
          </div>

          <div className="about-ledger-row">
            <dt className="about-ledger-term">Direct Contact</dt>
            <dd className="about-ledger-detail">
              <a href={`tel:${phone.replace(/\s/g, '')}`}>{phone}</a>
              <span className="about-ledger-dot" aria-hidden="true">
                &middot;
              </span>
              <a
                href={`https://wa.me/${whatsapp}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                WhatsApp
              </a>
            </dd>
          </div>

          <div className="about-ledger-row">
            <dt className="about-ledger-term">Accra Delivery Zones</dt>
            <dd className="about-ledger-detail">
              <div className="about-zone-tags">
                {areas.map((zone) => (
                  <span key={zone} className="about-zone-tag">
                    {zone}
                  </span>
                ))}
              </div>
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
