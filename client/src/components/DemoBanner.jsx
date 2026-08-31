import { useEffect, useState } from 'react';
import { api } from '../lib/api';

/**
 * Shown only when the API runs with DEMO_SEED=true — a host with no persistent
 * disk, where everything visitors post is wiped whenever the service restarts.
 */
export default function DemoBanner() {
  const [config, setConfig] = useState(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let live = true;
    api
      .config()
      .then((result) => live && setConfig(result))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  if (!config?.demoMode || dismissed) return null;

  return (
    <div className="demo-banner">
      <span aria-hidden="true">🧪</span>
      <p>
        <strong>Demo site.</strong> Have a look around — but anything you post here is wiped
        whenever the server restarts.
        {config.demoLogin && (
          <>
            {' '}Sign in as <code>{config.demoLogin.email}</code> /{' '}
            <code>{config.demoLogin.password}</code>.
          </>
        )}
      </p>
      <button type="button" onClick={() => setDismissed(true)} aria-label="Dismiss">
        ×
      </button>
    </div>
  );
}
