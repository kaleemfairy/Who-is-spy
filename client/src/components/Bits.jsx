import { cloneElement, isValidElement, useId, useState } from 'react';
import { CATEGORY_ART } from '../lib/format';
import { assetUrl } from '../lib/api';

/** Category artwork stands in wherever a listing has no usable photo. */
export function Thumb({ src, category, className = 'thumb', alt = '' }) {
  const [icon, color] = CATEGORY_ART[category] || CATEGORY_ART.other;
  const [broken, setBroken] = useState(false);

  // An uploaded image can go missing — a host with no persistent disk loses
  // them on restart — so a failed load falls back to the category art.
  if (src && !src.startsWith('/placeholder/') && !broken) {
    return (
      <img
        className={className}
        src={assetUrl(src)}
        alt={alt}
        loading="lazy"
        onError={() => setBroken(true)}
      />
    );
  }
  return (
    <div
      className="thumb-placeholder"
      style={{ background: `linear-gradient(135deg, ${color}22, ${color}44)` }}
      role="img"
      aria-label={alt || 'No photo'}
    >
      <span>{icon}</span>
    </div>
  );
}

export const Spinner = () => <div className="empty">Loading…</div>;

export function EmptyState({ icon = '📭', title, children, action }) {
  return (
    <div className="empty">
      <div className="icon">{icon}</div>
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action && <div style={{ marginTop: 16 }}>{action}</div>}
    </div>
  );
}

export const ErrorNote = ({ children }) =>
  children ? <div className="alert alert-error">{children}</div> : null;

export function SkeletonGrid({ count = 8 }) {
  return (
    <div className="grid">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="skeleton skeleton-card" />
      ))}
    </div>
  );
}

export function Field({ label, hint, children }) {
  const id = useId();
  // Native controls get the generated id so the label actually points at them.
  const isNative = isValidElement(children) && typeof children.type === 'string';
  const control = isNative ? cloneElement(children, { id: children.props.id || id }) : children;

  return (
    <div className="field">
      {label && <label htmlFor={isNative ? control.props.id : undefined}>{label}</label>}
      {control}
      {hint && <span className="hint">{hint}</span>}
    </div>
  );
}

export const Initials = ({ name = '?', className = 'shop-avatar' }) => (
  <div className={className}>
    {name
      .split(' ')
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase()}
  </div>
);
