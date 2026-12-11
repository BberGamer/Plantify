import { useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getCurrentWeather } from "../services/weatherService";
import getErrorMessage from "../utils/getErrorMessage";
import useScreenScope from "./useScreenScope";

const CITY_KEY = "plantify.weather.city";

export default function useWeather() {
  const [city, setCity] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const savedCity = useRef("");
  const request = useRef(0);
  const scope = useScreenScope(async () => {
    const current = scope.capture();
    const id = ++request.current;
    const stored = savedCity.current || await AsyncStorage.getItem(CITY_KEY).catch(() => "");
    if (!current() || id !== request.current) return;
    if (!stored) {
      setLoading(false);
      return;
    }
    savedCity.current = stored;
    setCity(stored);
    void load(stored);
  });

  async function load(input) {
    const name = input.trim();
    if (!name || !scope.isActive()) return;
    const current = scope.capture();
    const id = ++request.current;
    const valid = () => current() && id === request.current;
    setLoading(true);
    setError("");
    try {
      const weather = await getCurrentWeather(name);
      if (!valid()) return;
      setData(weather);
      savedCity.current = name;
      void AsyncStorage.setItem(CITY_KEY, name).catch(() => {});
    } catch (failure) {
      if (valid()) setError(getErrorMessage(failure, "Không tải được thời tiết."));
    } finally {
      if (valid()) setLoading(false);
    }
  }

  return { city, setCity, data, loading, error, search: () => load(city), refresh: () => load(savedCity.current || city) };
}
