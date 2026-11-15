import React from 'react';

export default function AboutSection({ settings }) {
  return (
    <section id="about" className="about-section">
      <div className="section-container">
        <div className="about-grid">
          <div className="about-text-col">
            <div className="section-eyebrow">THE CHILIES &amp; PEPPERONI PHILOSOPHY</div>
            <h2 className="section-title">Where Roaring Flames Meet Fiery African Heat</h2>
            <p className="about-lead">
              We started <strong>Chilies &amp; Pepperoni</strong> with a bold vision: to redefine fast-casual dining in Accra by fusing intense wok stir-fry techniques with iconic Ghanaian party flavors.
            </p>
            <p className="about-body">
              Every batch of our noodles is flashed over roaring wok burners with our proprietary smoked chili crunch. Our party jollof is infused with smoky firewood essence and crowned with savory beef pepperoni slices, succulent peppered chicken, and golden kelewele.
            </p>

            <div className="about-highlights-grid">
              <div className="highlight-item">
                <span className="hl-icon">🔥</span>
                <h4>Flame-Seared Daily</h4>
                <p>Never microwaved or pre-boxed. Cooked right when your ticket prints.</p>
              </div>
              <div className="highlight-item">
                <span className="hl-icon">🥩</span>
                <h4>Quality Pepperoni</h4>
                <p>100% savory beef pepperoni seasoned with aromatic herbs and cracked pepper.</p>
              </div>
              <div className="highlight-item">
                <span className="hl-icon">🛵</span>
                <h4>Rapid Dispatch</h4>
                <p>Insulated thermal dispatch ensures your meals arrive sizzling hot.</p>
              </div>
              <div className="highlight-item">
                <span className="hl-icon">🍹</span>
                <h4>House Brewed Refreshers</h4>
                <p>Authentic cold-brewed hibiscus zobo and fresh tropical mango-passion juices.</p>
              </div>
            </div>
          </div>

          <div className="about-visual-col">
            <div className="about-card-stack">
              <div className="about-stat-card card-1">
                <span className="stat-number">100%</span>
                <span className="stat-desc">Freshly sourced ingredients from local markets</span>
              </div>
              <div className="about-stat-card card-2">
                <span className="stat-number">15+</span>
                <span className="stat-desc">Delivery zones covered across Greater Accra</span>
              </div>
              <div className="about-quote-card">
                <p className="quote-text">
                  "The Pepperoni Supreme Noodles with the spicy chili crunch are genuinely addictive. Best lunch in Accra."
                </p>
                <span className="quote-author">— Regular Customer Review, East Legon</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
