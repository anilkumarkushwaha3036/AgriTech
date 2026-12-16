import { useCallback, useEffect, useState, useRef } from 'react';

// Rows and the labour profile refresh independently. Cancel stale reads when
// switching accounts or after a successful mutation.
export function useResource<T>(
  read: (signal: AbortSignal) => Promise<T>,
  enabled = true,
) {
  const [data, setData] = useState<T>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const request = useRef<AbortController | null>(null);

  const reload = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setError('');
    try {
      const value = await read(controller.signal);
      if (!controller.signal.aborted) setData(value);
    } catch (err) {
      if (!controller.signal.aborted) setError(errorMessage(err));
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [read]);

  useEffect(() => {
    if (enabled) reload();
    else {
      setData(undefined);
      setError('');
      setLoading(false);
    }
    return () => request.current?.abort();
  }, [enabled, reload]);

  const update = (next: React.SetStateAction<T | undefined>) => {
    request.current?.abort();
    setLoading(false);
    setError('');
    setData(next);
  };

  return { data, reload, loading, error, update };
}

export function errorMessage(err: unknown) {
  return err instanceof Error
    ? err.message
    : 'Something went wrong. Please try again.';
}
