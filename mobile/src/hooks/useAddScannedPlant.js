import { useRef, useState } from "react";
import { useRouter } from "expo-router";
import gardenService from "../services/gardenService";
import getErrorMessage from "../utils/getErrorMessage";
import useScreenScope from "./useScreenScope";

export default function useAddScannedPlant({ vip, showLimit, contextKey }) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(false);
  const scope = useScreenScope(() => {
    setAdding(false);
    setError("");
    pending.current = false;
  }, undefined, contextKey);

  async function add(plantId) {
    if (!plantId || pending.current || !scope.isActive()) return;
    const current = scope.capture();
    pending.current = true;
    setAdding(true);
    setError("");
    try {
      if (!vip) {
        const response = await gardenService.getPlants({ limit: 1 });
        if (!current()) return;
        if (response.data.pagination.total >= 3) {
          showLimit({ code: "GARDEN_LIMIT_REACHED" });
          return;
        }
      }
      router.push({ pathname: "/customer/garden/add", params: { plantId } });
    } catch (failure) {
      if (current()) setError(getErrorMessage(failure, "Không thể kiểm tra vườn cây. Vui lòng thử lại."));
    } finally {
      if (current()) {
        pending.current = false;
        setAdding(false);
      }
    }
  }
  return { add, adding, error };
}
