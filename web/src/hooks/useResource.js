import { useEffect, useState } from "react";
import { api, subscribeUpdates } from "../services/api";
export default function useResource(path, version = 0, topic) {
  const [state, setState] = useState({ data: null, loading: true, error: "" });
  useEffect(() => {
    const controller = new AbortController();
    setState({ data: null, loading: true, error: "" });
    let request = 0;
    const load = (silent = false) => {
      const current = ++request;
      return api(path, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted && current === request)
          setState({ data, loading: false, error: "" });
      })
      .catch((error) => {
        if (!silent && !controller.signal.aborted && current === request)
          setState({ data: null, loading: false, error: error.message });
      });
    };
    void load();
    const unsubscribe = topic ? subscribeUpdates(topic, () => void load(true)) : null;
    return () => {
      unsubscribe?.();
      controller.abort();
    };
  }, [path, version, topic]);
  return state;
}
