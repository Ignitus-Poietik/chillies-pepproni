import { FiArrowRight } from 'react-icons/fi';
import './PromoSection.css';

export default function PromoSection({ promoBanners = [], onSelectCategory }) {
  if (!promoBanners || promoBanners.length === 0) return null;

  const handlePromoAction = (promo) => {
    if (promo.action_type === 'filter_category' && promo.action_target) {
      onSelectCategory(promo.action_target);
      document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section id="deals" className="deals" aria-label="Specials">
      <div className="deals-inner">
        <div className="deals-header">
          <h2 className="deals-heading">Kitchen Specials</h2>
        </div>

        <div className="deals-grid">
          {promoBanners.map((promo, index) => (
            <article
              key={promo.id}
              className={`deal-card ${
                index % 2 === 1 ? 'is-tertiary' : 'is-primary'
              }`}
            >
              <div className="deal-body">
                {promo.badge_text && (
                  <span className="deal-tag">{promo.badge_text}</span>
                )}
                <h3 className="deal-title">{promo.title}</h3>
                <p className="deal-text">{promo.subtitle}</p>
              </div>
              <button
                type="button"
                className="deal-btn"
                onClick={() => handlePromoAction(promo)}
              >
                <span>{promo.cta_label || 'View Dishes'}</span>
                <FiArrowRight aria-hidden="true" />
              </button>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
