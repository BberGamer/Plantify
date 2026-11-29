export const baseURL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1"
).replace(/\/$/, "");
let token = null;
let generation = 0;
export function setToken(value) {
  token = value;
  generation++;
}
export async function api(
  path,
  { method = "GET", body, signal, blob = false } = {},
) {
  const version = generation;
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener("abort", abort, { once: true });
  if (signal?.aborted) abort();
  const timer = setTimeout(abort, 90000);
  try {
    const multipart = body instanceof FormData;
    const response = await fetch(baseURL + path, {
      method,
      signal: controller.signal,
      headers: {
        ...(token ? { Authorization: "Bearer " + token } : {}),
        ...(!multipart && body !== undefined
          ? { "Content-Type": "application/json" }
          : {}),
      },
      body:
        body === undefined
          ? undefined
          : multipart
            ? body
            : JSON.stringify(body),
    });
    if (version !== generation)
      throw new DOMException("Phiên đã thay đổi", "AbortError");
    if (response.status === 401 && token)
      window.dispatchEvent(new Event("plantify:unauthorized"));
    if (blob && response.ok) return response.blob();
    const result = await response.json().catch(() => null);
    if (!response.ok || result?.success !== true)
      throw new Error(
        result?.message || "Không thể xử lý yêu cầu. Vui lòng thử lại.",
      );
    return result.data;
  } catch (error) {
    if (error.name === "TypeError")
      throw new Error(
        "Không kết nối được backend. Kiểm tra API và kết nối mạng.",
      );
    throw error;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}
export function subscribeUpdates(topic, refresh) {
  const origin = generation;
  const controller = new AbortController();
  let retry;
  async function connect() {
    if (controller.signal.aborted || origin !== generation || !token) return;
    try {
      const response = await fetch(baseURL + "/notifications/updates?topic=" + topic, {
        headers: { Authorization: "Bearer " + token, Accept: "text/event-stream" },
        signal: controller.signal,
      });
      if ([401, 403].includes(response.status)) return;
      if (!response.ok || !response.body) throw new Error("Update stream unavailable");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      try {
        while (!controller.signal.aborted && origin === generation) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          let boundary;
          while ((boundary = buffer.indexOf("\n\n")) >= 0) {
            const frame = buffer.slice(0, boundary);
            buffer = buffer.slice(boundary + 2);
            if (frame === "data: changed" && !controller.signal.aborted && origin === generation) refresh();
          }
        }
      } finally {
        await reader.cancel().catch(() => {});
        reader.releaseLock();
      }
    } catch {
      // Reconnect after a transient disconnect.
    }
    if (!controller.signal.aborted && origin === generation) retry = setTimeout(connect, 3000);
  }
  void connect();
  return () => {
    clearTimeout(retry);
    controller.abort();
  };
}
export const params = (values) => {
  const query = new URLSearchParams(
    Object.entries(values).filter(([, value]) => value !== "" && value != null),
  );
  return query.size ? "?" + query : "";
};
export const itemsOf = (data) =>
  Array.isArray(data)
    ? data
    : data?.items ||
      data?.users ||
      data?.plants ||
      data?.diseases ||
      data?.feedbacks ||
      data?.protocols ||
      [];
export async function allItems(path) {
  const first = await api(path + params({ page: 1, limit: 100 }));
  const pages = first?.totalPages ?? first?.pagination?.totalPages ?? 1;
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, pages - 1) }, (_, i) =>
      api(path + params({ page: i + 2, limit: 100 })),
    ),
  );
  return [first, ...rest].flatMap(itemsOf);
}
