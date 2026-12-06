import { useEffect, useState } from 'react';
import { apiFetch } from '../utils/api';

// GET a URL and track loading / error state.
// The result remembers which URL it belongs to, so old data is never shown for a new URL.
export default function useFetch(url) {
  const [result, setResult] = useState({ url: null, data: null, error: null });

  useEffect(() => {
    const controller = new AbortController();
    apiFetch(url, { signal: controller.signal })
      .then((data) => setResult({ url, data, error: null }))
      .catch((err) => {
        if (err.name !== 'AbortError') setResult({ url, data: null, error: err.message });
      });
    return () => controller.abort();
  }, [url]);

  const loading = result.url !== url;
  return {
    loading,
    data: loading ? null : result.data,
    error: loading ? null : result.error,
  };
}
