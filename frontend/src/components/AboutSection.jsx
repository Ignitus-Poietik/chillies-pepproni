import { FiMapPin, FiClock, FiPhone, FiTruck } from 'react-icons/fi';
import { formatScheduleSummary } from '../utils/schedule';
import './AboutSection.css';

export default function AboutSection({ settings, deliveryPlaces = [] }) {
  const areas = deliveryPlaces.length
    ? deliveryPlaces.slice(0, 10).join(', ')
    : 'East Legon, Cantonments, Osu, Airport Residential, Spintex';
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
          <span className="about-eyebrow">About Our Kitchen</span>
          <h2 className="about-title">
            Prepared Fresh to Order at {address}.
          </h2>
          <p className="about-text">
            {settings?.vendor_name || 'Chilies & Pepperoni'} crafts high-heat wok stir-fry noodles, smoky Ghanaian party jollof, and loaded basmati fried rice using house-infused habanero oil and slow-simmered shito.
          </p>
          <p className="about-text">
            Prefer mild heat or extra pepper on the side? Add a preparation note to any item in your order bag and our kitchen team will customize it for you.
          </p>
        </div>

        <div id="location" className="about-cards-grid">
          <div className="about-info-card">
            <div className="about-card-icon">
              <FiMapPin aria-hidden="true" />
            </div>
            <div>
              <h3 className="about-card-label">Pickup &amp; Kitchen Location</h3>
              <p className="about-card-val">{address}</p>
            </div>
          </div>

          <div className="about-info-card">
            <div className="about-card-icon">
              <FiClock aria-hidden="true" />
            </div>
            <div>
              <h3 className="about-card-label">Service Hours</h3>
              <p className="about-card-val">{scheduleLabel}</p>
            </div>
          </div>

          <div className="about-info-card">
            <div className="about-card-icon is-tertiary">
              <FiTruck aria-hidden="true" />
            </div>
            <div>
              <h3 className="about-card-label">Accra Delivery Coverage</h3>
              <p className="about-card-val">{areas}</p>
            </div>
          </div>

          <div className="about-info-card">
            <div className="about-card-icon is-tertiary">
              <FiPhone aria-hidden="true" />
            </div>
            <div>
              <h3 className="about-card-label">Direct Desk &amp; WhatsApp</h3>
              <p className="about-card-val">
                <a href={`tel:${phone.replace(/\s/g, '')}`}>{phone}</a>
                {' • '}
                <a
                  href={`https://wa.me/${whatsapp}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  WhatsApp Chat
                </a>
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
