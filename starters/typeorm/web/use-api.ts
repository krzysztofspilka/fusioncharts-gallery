import { useEffect, useState } from "react";

/** Asks the server again whenever the address changes, and keeps the last answer until the next one is here. */
export function useApi<Answer>(address: string): Answer | undefined {
  const [answer, setAnswer] = useState<Answer>();
  useEffect(() => {
    const request = new AbortController();
    fetch(address, { signal: request.signal })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(`${response.status}`))))
      .then(setAnswer)
      .catch(() => {}); // The last answer stays on screen.
    return () => request.abort();
  }, [address]);
  return answer;
}
