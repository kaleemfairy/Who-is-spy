import { useCallback, useEffect, useState } from 'react';

/**
 * Runs `loader` on mount and whenever `deps` change. State only ever changes
 * from the request's own callbacks, and a result whose key no longer matches
 * the current deps is treated as stale.
 */
export function useAsync(loader, deps = []) {
  const [nonce, setNonce] = useState(0);
  const key = `${JSON.stringify(deps)}#${nonce}`;
  const [state, setState] = useState({ key: null, data: null, error: null });

  useEffect(() => {
    let live = true;
    loader()
      .then((data) => live && setState({ key, data, error: null }))
      .catch((error) => live && setState({ key, data: null, error: error.message }));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const settled = state.key === key;
  const setData = useCallback(
    (update) =>
      setState((prev) => ({
        ...prev,
        data: typeof update === 'function' ? update(prev.data) : update,
      })),
    []
  );

  return {
    data: settled ? state.data : null,
    error: settled ? state.error : null,
    loading: !settled,
    reload: useCallback(() => setNonce((n) => n + 1), []),
    setData,
  };
}
