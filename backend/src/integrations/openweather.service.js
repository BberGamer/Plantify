const AppError = require("../utils/app-error");
const v = require("../validators/common");

const DEFAULT_URL = "https://api.openweathermap.org/data/2.5/weather";
const CACHE_TTL = 5 * 60 * 1000;
const cache = new Map();
const unavailable = () =>
  new AppError("WEATHER_UNAVAILABLE", 503, "Chưa tải được thời tiết. Vui lòng thử lại sau.");

async function fetchJson(url, params, apiKey) {
  for (const [key, value] of Object.entries({ ...params, appid: apiKey })) {
    url.searchParams.set(key, value);
  }
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(5000), redirect: "error" });
    if (!response.ok) throw unavailable();
    return await response.json();
  } catch {
    throw unavailable();
  }
}

async function current(input) {
  const city = v.text(input, "city").normalize("NFC").replace(/\s+/gu, " ");
  if (city.length > 100 || !/^[\p{L}\p{M}0-9 .’'()-]+$/u.test(city))
    v.invalid("city", "Nhập tên tỉnh hoặc thành phố hợp lệ.");

  const apiKey = process.env.OPENWEATHER_API_KEY?.trim();
  if (!apiKey) throw unavailable();
  let weatherUrl;
  try {
    weatherUrl = new URL(process.env.OPENWEATHER_BASE_URL?.trim() || DEFAULT_URL);
    if (weatherUrl.protocol === "http:" && weatherUrl.hostname === "api.openweathermap.org")
      weatherUrl.protocol = "https:";
    if (weatherUrl.protocol !== "https:") throw unavailable();
  } catch {
    throw unavailable();
  }

  const key = city.toLocaleLowerCase("vi-VN");
  const cached = cache.get(key);
  if (cached && cached.expiresAt > Date.now()) return cached.data;

  const places = await fetchJson(new URL("/geo/1.0/direct", weatherUrl), { q: `${city},VN`, limit: 5 }, apiKey);
  if (!Array.isArray(places)) throw unavailable();
  const place = places.find((item) =>
    item?.country === "VN" && Number.isFinite(item.lat) && Number.isFinite(item.lon));
  if (!place)
    throw new AppError("WEATHER_CITY_NOT_FOUND", 404, "Không tìm thấy địa điểm. Hãy thử tên tỉnh hoặc thành phố khác.");

  const weather = await fetchJson(weatherUrl, { lat: place.lat, lon: place.lon, units: "metric", lang: "vi" }, apiKey);
  const { temp, humidity } = weather?.main || {};
  const condition = weather?.weather?.[0];
  if (!Number.isFinite(temp) || !Number.isFinite(humidity) || typeof condition?.description !== "string")
    throw unavailable();
  const data = {
    location: place.local_names?.vi || place.name || city,
    temperature_c: temp,
    humidity_pct: humidity,
    description: condition.description,
    condition: condition.main || "",
  };
  cache.delete(key);
  if (cache.size >= 256) cache.delete(cache.keys().next().value);
  cache.set(key, { data, expiresAt: Date.now() + CACHE_TTL });
  return data;
}

module.exports = { current };
