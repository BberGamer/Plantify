import api from "./api";

export async function getCurrentWeather(city) {
  const { data } = await api.get("/weather/current", { params: { city }, timeout: 12000 });
  const weather = data?.data;
  if (data?.success !== true || !Number.isFinite(weather?.temperature_c) ||
      !Number.isFinite(weather.humidity_pct) || typeof weather.location !== "string" ||
      typeof weather.description !== "string") {
    throw new Error("Dữ liệu thời tiết không hợp lệ.");
  }
  return weather;
}
