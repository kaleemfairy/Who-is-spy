import { useState } from 'react';
import { api, assetUrl } from '../lib/api';

/** Uploads images to the API and keeps an ordered list of their URLs. */
export default function ImageUploader({ value = [], onChange, max = 8 }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const handleFiles = async (event) => {
    const files = Array.from(event.target.files || []).slice(0, max - value.length);
    event.target.value = '';
    if (files.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const { urls } = await api.upload(files);
      onChange([...value, ...urls].slice(0, max));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="stack" style={{ gap: 8 }}>
      <div className="uploader">
        {value.map((url, index) => (
          <div key={url + index} className="slot">
            <img src={assetUrl(url)} alt={`Photo ${index + 1}`} />
            <button
              type="button"
              onClick={() => onChange(value.filter((_, i) => i !== index))}
              aria-label="Remove photo"
            >
              ×
            </button>
          </div>
        ))}
        {value.length < max && (
          <label className="add">
            <input
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={handleFiles}
              disabled={busy}
            />
            <span>{busy ? '…' : '+'}</span>
            <span>{busy ? 'Uploading' : 'Add photo'}</span>
          </label>
        )}
      </div>
      <span className="hint">
        Up to {max} photos, 5 MB each. The first one is used as the cover.
      </span>
      {error && <div className="alert alert-error">{error}</div>}
    </div>
  );
}
