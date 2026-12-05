import { useState } from "react";
import { ActionForm, Field, Table, money } from "../components/UI";
import { api } from "../services/api";

export default function VipPlans({ state, onSaved }) {
  const [draft, setDraft] = useState(null);
  const change = (field) => (event) => {
    const value = event.target.value;
    setDraft((current) => ({ ...current, [field]: value }));
  };
  const plans = Array.isArray(state.data) ? state.data : [];
  const current = plans.find((plan) => plan.code === draft?.code);
  const changed = current && current.revision !== draft?.revision;

  return (
    <div className="panel">
      <Table {...state} rows={plans.map((plan) => ({ ...plan, _id: plan.code }))} columns={[
        { title: "Mã gói", render: (plan) => plan.code },
        { title: "Tên gói", render: (plan) => plan.name },
        { title: "Thời hạn", render: (plan) => `${plan.days} ngày` },
        { title: "Giá", render: (plan) => money(plan.price) },
        { title: "Thao tác", render: (plan) => (
          <button onClick={() => setDraft(plan)}>Chỉnh sửa</button>
        ) },
      ]} />
      {draft ? (
        <ActionForm title={`Chỉnh sửa gói ${draft.code}`} onClose={() => setDraft(null)}
          onSubmit={async () => {
            if (changed) throw new Error("Gói vừa thay đổi. Vui lòng mở lại biểu mẫu.");
            await api(`/commerce/admin/plans/${draft.code}`, {
              method: "PATCH",
              body: {
                name: draft.name,
                days: Number(draft.days),
                price: Number(draft.price),
                revision: draft.revision,
              },
            });
            onSaved();
          }}>
          {changed ? <p role="alert">Gói vừa thay đổi. Đóng biểu mẫu rồi mở lại để chỉnh bản mới.</p> : null}
          <Field label="Tên gói">
            <input required maxLength={80} value={draft.name} onChange={change("name")} />
          </Field>
          <Field label="Thời hạn (ngày)">
            <input required type="number" min={1} max={3650} step={1}
              value={draft.days} onChange={change("days")} />
          </Field>
          <Field label="Giá (VND)">
            <input required type="number" min={1} max={10000000} step={1}
              value={draft.price} onChange={change("price")} />
          </Field>
          <p>Thay đổi áp dụng cho các lần mua và gia hạn tiếp theo.</p>
        </ActionForm>
      ) : null}
    </div>
  );
}
