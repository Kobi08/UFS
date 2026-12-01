import { useEffect, useState } from "react";
/** Loader must be memoized; each rerun cancels its predecessor. */
export function useRequest(loader) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({ loading: true });
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    Promise.resolve().then(() => {
      if (active) setResult({ loading: true });
    });
    const slow = setTimeout(() => {
      if (active) setResult({ loading: true, slow: true });
    }, 4000);
    loader(controller.signal)
      .then((data) => {
        if (active) setResult({ data });
      })
      .catch((error) => {
        if (active && error.name !== "AbortError") setResult({ error });
      })
      .finally(() => clearTimeout(slow));
    return () => {
      active = false;
      controller.abort();
      clearTimeout(slow);
    };
  }, [loader, attempt]);
  return { ...result, retry: () => setAttempt((n) => n + 1) };
}
