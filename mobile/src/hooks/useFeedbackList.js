import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import notifications from "../services/notificationService";
import { getSessionContext } from "../services/sessionAccess";
import useAuthStore from "../../store/authStore";
import usePaginatedList from "./usePaginatedList";
import { useFinanceSummary } from "./useFinance";
import feedbackService from "../services/feedbackService";

export const emptyFeedbackFilters = {
  type: "",
  status: "",
  email: "",
  from: "",
  to: "",
};

export default function useFeedbackList(reviewer) {
  const [filters, setFilters] = useState(emptyFeedbackFilters);
  const active = useAuthStore(
    (state) =>
      state.isAuthenticated &&
      state.user?.role === (reviewer || "customer"),
  );
  const finance = useFinanceSummary(active && !reviewer);
  const vip =
    finance?.isproaccount && new Date(finance.vip_expires_at) > new Date();
  const fetchPage = useCallback(
    (paging) =>
      feedbackService.list(
        {
          ...paging,
          ...Object.fromEntries(
            Object.entries(filters)
              .filter(([, value]) => value.trim())
              .map(([key, value]) => [key, value.trim()]),
          ),
        },
        reviewer,
      ),
    [filters, reviewer],
  );
  const list = usePaginatedList(fetchPage, { limit: 15, enabled: active });
  const { refresh } = list;
  useFocusEffect(useCallback(() => {
    if (!active) return;
    return notifications.subscribe(getSessionContext(), refresh, "feedback");
  }, [active, refresh]));
  const changeFilter = (field, value) => {
    if (!["type", "status"].includes(field)) return;
    setFilters(previous => previous[field] === value ? previous : { ...previous, [field]: value });
  };
  return { list, finance, vip, filters, changeFilter, applyFilters: setFilters };
}
