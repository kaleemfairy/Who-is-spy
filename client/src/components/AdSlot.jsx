import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';

/**
 * Renders live shop campaigns for a placement. Impressions are counted by the
 * API when the ads are fetched; clicks are reported before navigating.
 */
export default function AdSlot({ placement = 'home-banner', limit = 1 }) {
  const [ads, setAds] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    api
      .ads(placement)
      .then(({ ads }) => setAds(ads.slice(0, limit)))
      .catch(() => setAds([]));
  }, [placement, limit]);

  if (ads.length === 0) return null;

  const open = (ad) => {
    api.clickAd(ad.id).catch(() => {});
    const target = ad.targetUrl || (ad.shopSlug ? `/shops/${ad.shopSlug}` : null);
    if (!target) return;
    if (target.startsWith('http')) window.open(target, '_blank', 'noopener');
    else navigate(target);
  };

  return (
    <div className="stack">
      {ads.map((ad) => (
        <div
          key={ad.id}
          className="ad-banner"
          role="link"
          tabIndex={0}
          style={{ cursor: 'pointer' }}
          onClick={() => open(ad)}
          onKeyDown={(e) => e.key === 'Enter' && open(ad)}
        >
          <span className="ad-label">Sponsored</span>
          <div className="ad-art">📣</div>
          <div>
            <h4>{ad.title}</h4>
            {ad.body && <p>{ad.body}</p>}
            {ad.shopName && <p className="faint">by {ad.shopName}</p>}
          </div>
        </div>
      ))}
    </div>
  );
}
