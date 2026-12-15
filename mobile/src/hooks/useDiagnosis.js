import { useEffect, useRef, useState } from "react";
import { randomUUID } from "expo-crypto";
import { useRouter } from "expo-router";
import useAuthStore from "../../store/authStore";
import diagnosisService from "../services/diagnosisService";
import { getSessionContext } from "../services/sessionAccess";
import getErrorMessage from "../utils/getErrorMessage";
import useActionNotice from "./useActionNotice";
import useScreenScope from "./useScreenScope";

const invalidResult = (
  reason,
  message = getErrorMessage({ code: "DIAGNOSIS_INVALID_PHOTO" }),
) => ({
  status: "unrecognized",
  result_status: "invalid_image",
  reason,
  message,
  prediction: null,
  alternatives: [],
  diagnosis_id: null,
});

export default function useDiagnosis(
  photo,
  operationLock,
  identification = false,
  userPlantId,
) {
  const notice = useActionNotice();
  const router = useRouter();
  const version = useAuthStore((state) => state.sessionVersion);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [imageInvalid, setImageInvalid] = useState(false);
  const [quota, setQuota] = useState(null);
  const [canRetry, setCanRetry] = useState(false);
  const pending = useRef(null);
  const requestKey = useRef(null);
  const latestPhoto = useRef(photo);
  latestPhoto.current = photo;

  function cancelRequest() {
    const controller = pending.current;
    controller?.abort();
    pending.current = null;
    if (operationLock.current === controller) operationLock.current = null;
  }
  function invalidate() {
    cancelRequest();
    setBusy(false);
    setResult(null);
    setError("");
    notice.dismiss();
  }

  const { capture, isActive } = useScreenScope(
    undefined,
    () => {
      if (!userPlantId) invalidate();
      else {
        cancelRequest();
        setBusy(false);
        notice.dismiss();
      }
    },
    photo,
  );
  useEffect(() => {
    requestKey.current = null;
    setCanRetry(false);
    invalidate();
    setImageInvalid(false);
    return cancelRequest;
  }, [photo, version, identification, userPlantId]);

  async function analyze() {
    if (
      !photo ||
      imageInvalid ||
      pending.current ||
      operationLock.current ||
      !isActive()
    )
      return;
    const context = getSessionContext();
    if (!context.token) {
      setError("Vui lòng đăng nhập để phân tích ảnh.");
      return;
    }
    const controller = new AbortController();
    pending.current = controller;
    operationLock.current = controller;
    const current = capture();
    const selected = photo;
    const isCurrent = () =>
      current() &&
      !controller.signal.aborted &&
      latestPhoto.current === selected;
    setBusy(true);
    notice.dismiss();
    setError("");
    setResult(null);
    try {
      requestKey.current ??= randomUUID();
      const response = await diagnosisService.analyze(selected, {
        identification,
        sessionContext: context,
        signal: controller.signal,
        userPlantId,
        requestKey: requestKey.current,
      });
      if (!isCurrent()) return;
      requestKey.current = null;
      setCanRetry(false);
      const remaining = response.data.free_scan_remaining;
      if (Number.isSafeInteger(remaining) && remaining >= 0)
        setQuota({ version, remaining });
      if (response.data.replayed) {
        router.push({ pathname: "/customer/diagnosis-detail", params: { diagnosisId: response.data.history_id } });
        return;
      }
      setResult({ photo: selected, data: response.data });
    } catch (failure) {
      if (isCurrent()) {
        const code = failure?.response?.data?.code || failure?.code;
        setCanRetry(Boolean(requestKey.current) && (!failure?.response || failure.response.status >= 500));
        if (code === "FREE_SCAN_LIMIT_REACHED") setQuota({ version, remaining: 0 });
        if (code === "IDEMPOTENCY_CONFLICT") requestKey.current = null;
        if (notice.showLimit(failure)) return;
        if (failure?.diagnosisResult) {
          setImageInvalid(true);
          setResult({
            photo: selected,
            data: failure.diagnosisResult,
          });
          return;
        }
        if (selected.source === "garden-avatar" && failure?.code === "DIAGNOSIS_INVALID_PHOTO") {
          setImageInvalid(true);
          setResult({ photo: selected, data: invalidResult(failure.code) });
          return;
        }
        setError(
          getErrorMessage(
            failure,
            "Không thể phân tích ảnh. Vui lòng thử lại.",
          ),
        );
      }
    } finally {
      if (pending.current === controller) {
        pending.current = null;
        if (operationLock.current === controller) operationLock.current = null;
        if (current()) setBusy(false);
      }
    }
  }

  const clearResult = () => {
    if (pending.current || operationLock.current) return;
    setResult(null);
    setError("");
    notice.dismiss();
  };
  const onImageError = () => {
    if (!photo || latestPhoto.current !== photo || !isActive()) return;
    invalidate();
    setImageInvalid(true);
    setResult({ photo, data: invalidResult("DIAGNOSIS_INVALID_PHOTO") });
  };
  return {
    noticeDialog: notice.dialogProps,
    showLimit: notice.showLimit,
    scanRemaining: quota?.version === version ? quota.remaining : null,
    canRetry,
    result: result?.photo === photo ? result.data : null,
    busy,
    error,
    imageInvalid,
    analyze,
    clearResult,
    onImageError,
  };
}
