import { useCallback, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import notifications from "../services/notificationService";
import { getSessionContext } from "../services/sessionAccess";
import feedbackService from "../services/feedbackService";
import useScreenScope from "./useScreenScope";
import getErrorMessage from "../utils/getErrorMessage";

export default function useFeedbackDetail(id, reviewer) {
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const controller = useRef(null);
  const pending = useRef(false);
  const draftRevision = useRef(null);
  const { capture } = useScreenScope(
    () => {
      setBusy(false);
      draftRevision.current = null;
      load();
    },
    () => {
      controller.current?.abort();
    },
    `${reviewer || "customer"}:${id}`,
  );

  const load = useCallback(async (silent = false) => {
    controller.current?.abort();
    const request = new AbortController();
    controller.current = request;
    const current = capture();
    if (silent !== true) {
      setLoading(true);
      setError("");
    }
    try {
      const data = await feedbackService.detail(id, reviewer, request.signal);
      if (current() && !request.signal.aborted) {
        if (draftRevision.current === null) draftRevision.current = data.review_count;
        setItem(data);
      }
    } catch (failure) {
      if (silent !== true && current() && !request.signal.aborted)
        setError(getErrorMessage(failure, "Không thể tải đóng góp."));
    } finally {
      if (current() && !request.signal.aborted) setLoading(false);
    }
  }, [capture, id, reviewer]);
  useFocusEffect(useCallback(() => {
    return notifications.subscribe(getSessionContext(), () => {
      if (!pending.current) void load(true);
    }, "feedback");
  }, [load]));

  const review = useCallback(
    async (status, response) => {
      if (!item || !reviewer || pending.current) return false;
      if (!response.trim() || response.trim().length > 1000) {
        setMessage("Vui lòng nhập nội dung phản hồi từ 1 đến 1.000 ký tự.");
        return false;
      }
      const current = capture();
      pending.current = true;
      setBusy(true);
      try {
        const updated = await feedbackService.review(id, {
          status,
          response,
          review_count: draftRevision.current ?? item.review_count,
        }, reviewer);
        if (!current()) return false;
        draftRevision.current = updated.review_count;
        setItem(updated);
        setMessage("Đã lưu kết quả xử lý.");
        return true;
      } catch (failure) {
        if (current())
          setMessage(getErrorMessage(failure, "Không thể lưu kết quả xử lý."));
        return false;
      } finally {
        pending.current = false;
        if (current()) setBusy(false);
      }
    },
    [capture, id, item, reviewer],
  );

  return {
    item,
    loading,
    busy,
    error,
    load,
    review,
    message,
    clearMessage: () => setMessage(""),
  };
}
