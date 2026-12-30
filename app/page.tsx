"use client";

import { useEffect, useMemo, useState } from "react";

type Status = "pending" | "shipped" | "transit" | "delivered" | "returned";

interface Shipment {
  id: string;
  tracking: string;
  sender: string;
  receiver: string;
  phone: string;
  fromCity: string;
  toCity: string;
  weight: number;
  price: number;
  status: Status;
  createdAt: string;
  notes?: string;
}

const STATUS_LABEL: Record<Status, string> = {
  pending: "قيد الانتظار",
  shipped: "تم الشحن",
  transit: "في الطريق",
  delivered: "تم التسليم",
  returned: "مرتجع",
};

const STATUS_ORDER: Status[] = ["pending", "shipped", "transit", "delivered", "returned"];
const CITIES = ["القاهرة", "الجيزة", "الإسكندرية", "شبين الكوم", "طنطا", "المنصورة", "أسيوط", "الزقازيق", "بورسعيد", "الأقصر"];
const KEY = "shipping-system-data-v1";

const SEED: Shipment[] = [
  { id: "1", tracking: "SHP-1001", sender: "متجر النور", receiver: "أحمد محمود", phone: "01001234567", fromCity: "القاهرة", toCity: "شبين الكوم", weight: 2.5, price: 180, status: "delivered", createdAt: "2026-12-20" },
  { id: "2", tracking: "SHP-1002", sender: "سارة خالد", receiver: "محمد علي", phone: "01112345678", fromCity: "الجيزة", toCity: "الإسكندرية", weight: 1.2, price: 120, status: "transit", createdAt: "2026-12-26" },
  { id: "3", tracking: "SHP-1003", sender: "شركة الأفق", receiver: "منى حسن", phone: "01223456789", fromCity: "طنطا", toCity: "المنصورة", weight: 5, price: 260, status: "shipped", createdAt: "2026-12-27" },
  { id: "4", tracking: "SHP-1004", sender: "كريم سامي", receiver: "هدى إبراهيم", phone: "01098765432", fromCity: "القاهرة", toCity: "أسيوط", weight: 3.4, price: 310, status: "pending", createdAt: "2026-12-29" },
  { id: "5", tracking: "SHP-1005", sender: "مكتبة المعرفة", receiver: "عمر فاروق", phone: "01555667788", fromCity: "الزقازيق", toCity: "بورسعيد", weight: 0.8, price: 95, status: "delivered", createdAt: "2026-12-18" },
  { id: "6", tracking: "SHP-1006", sender: "نور الدين", receiver: "ريم أشرف", phone: "01066554433", fromCity: "الإسكندرية", toCity: "القاهرة", weight: 4.1, price: 220, status: "returned", createdAt: "2026-12-15" },
  { id: "7", tracking: "SHP-1007", sender: "متجر الشام", receiver: "يوسف ناصر", phone: "01144556677", fromCity: "شبين الكوم", toCity: "طنطا", weight: 1.9, price: 110, status: "transit", createdAt: "2026-12-28" },
  { id: "8", tracking: "SHP-1008", sender: "ليلى عادل", receiver: "حسن مصطفى", phone: "01277889900", fromCity: "القاهرة", toCity: "الأقصر", weight: 6.2, price: 420, status: "pending", createdAt: "2026-12-30" },
];

const emptyForm = { sender: "", receiver: "", phone: "", fromCity: "القاهرة", toCity: "الجيزة", weight: 1, price: 100, status: "pending" as Status, notes: "" };

export default function Home() {
  const [tab, setTab] = useState<"dashboard" | "orders" | "track">("dashboard");
  const [items, setItems] = useState<Shipment[]>(SEED);
  const [loaded, setLoaded] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | Status>("all");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Shipment | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [trackInput, setTrackInput] = useState("");
  const [tracked, setTracked] = useState<Shipment | null | undefined>(undefined);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) localStorage.setItem(KEY, JSON.stringify(items));
  }, [items, loaded]);

  const stats = useMemo(() => ({
    total: items.length,
    delivered: items.filter((i) => i.status === "delivered").length,
    active: items.filter((i) => i.status === "shipped" || i.status === "transit").length,
    pending: items.filter((i) => i.status === "pending").length,
    revenue: items.filter((i) => i.status !== "returned").reduce((s, i) => s + i.price, 0),
  }), [items]);

  const filtered = useMemo(() => items.filter((i) => {
    const q = search.trim().toLowerCase();
    const matchQ = !q || [i.tracking, i.sender, i.receiver, i.phone, i.fromCity, i.toCity].join(" ").toLowerCase().includes(q);
    return matchQ && (filter === "all" || i.status === filter);
  }), [items, search, filter]);

  function openAdd() { setEditing(null); setForm(emptyForm); setShowForm(true); }
  function openEdit(s: Shipment) {
    setEditing(s);
    setForm({ sender: s.sender, receiver: s.receiver, phone: s.phone, fromCity: s.fromCity, toCity: s.toCity, weight: s.weight, price: s.price, status: s.status, notes: s.notes ?? "" });
    setShowForm(true);
  }
  function save(e: React.FormEvent) {
    e.preventDefault();
    if (editing) {
      setItems((prev) => prev.map((i) => (i.id === editing.id ? { ...i, ...form } : i)));
    } else {
      const num = 1000 + items.length + Math.floor(Math.random() * 90) + 1;
      const s: Shipment = { id: Date.now().toString(), tracking: `SHP-${num}`, createdAt: new Date().toISOString().slice(0, 10), ...form };
      setItems((prev) => [s, ...prev]);
    }
    setShowForm(false);
  }
  function remove(s: Shipment) {
    if (confirm(`حذف الشحنة ${s.tracking} نهائيًا؟`)) setItems((prev) => prev.filter((i) => i.id !== s.id));
  }
  function doTrack(e: React.FormEvent) {
    e.preventDefault();
    const found = items.find((i) => i.tracking.toLowerCase() === trackInput.trim().toLowerCase());
    setTracked(found ?? null);
  }

  const timelineSteps: { status: Status; title: string; desc: string }[] = [
    { status: "pending", title: "تم استلام الطلب", desc: "الشحنة قيد الانتظار في المخزن" },
    { status: "shipped", title: "تم الشحن", desc: "غادرت الشحنة مركز الفرز" },
    { status: "transit", title: "في الطريق", desc: "الشحنة في طريقها إلى مدينة الوصول" },
    { status: "delivered", title: "تم التسليم", desc: "استلم العميل الشحنة بنجاح" },
  ];

  return (
    <div className="wrap">
      <header className="top">
        <div>
          <div className="logo">Ship<span>Track</span> 🚚</div>
          <div className="sub">نظام إدارة الشحن وتتبع الشحنات</div>
        </div>
        <nav className="tabs">
          <button className={tab === "dashboard" ? "active" : ""} onClick={() => setTab("dashboard")}>لوحة التحكم</button>
          <button className={tab === "orders" ? "active" : ""} onClick={() => setTab("orders")}>طلبات الشحن</button>
          <button className={tab === "track" ? "active" : ""} onClick={() => setTab("track")}>تتبع شحنة</button>
        </nav>
      </header>

      {tab === "dashboard" && (
        <>
          <div className="grid">
            <div className="card"><div className="label">إجمالي الشحنات</div><div className="num">{stats.total}</div></div>
            <div className="card"><div className="label">تم تسليمها</div><div className="num"><em>{stats.delivered}</em></div></div>
            <div className="card"><div className="label">قيد الشحن والتوصيل</div><div className="num">{stats.active}</div></div>
            <div className="card"><div className="label">قيد الانتظار</div><div className="num">{stats.pending}</div></div>
            <div className="card"><div className="label">إجمالي الإيرادات</div><div className="num"><em>{stats.revenue.toLocaleString("ar-EG")}</em> ج.م</div></div>
          </div>
          <div className="card">
            <h3 style={{ marginBottom: 14 }}>توزيع الشحنات حسب الحالة</h3>
            {STATUS_ORDER.map((st) => {
              const count = items.filter((i) => i.status === st).length;
              const pct = items.length ? Math.round((count / items.length) * 100) : 0;
              return (
                <div className="bar-row" key={st}>
                  <span className="name">{STATUS_LABEL[st]}</span>
                  <div className="bar"><i style={{ width: `${pct}%` }} /></div>
                  <span>{count} ({pct}%)</span>
                </div>
              );
            })}
          </div>
          <div className="toolbar">
            <button className="btn" onClick={() => { setTab("orders"); openAdd(); }}>+ طلب شحن جديد</button>
            <button className="btn ghost" onClick={() => setTab("track")}>تتبع شحنة برقمها</button>
          </div>
        </>
      )}

      {tab === "orders" && (
        <>
          <div className="toolbar">
            <input placeholder="ابحث برقم التتبع، الاسم، الهاتف، أو المدينة…" value={search} onChange={(e) => setSearch(e.target.value)} />
            <select value={filter} onChange={(e) => setFilter(e.target.value as "all" | Status)}>
              <option value="all">كل الحالات</option>
              {STATUS_ORDER.map((st) => <option key={st} value={st}>{STATUS_LABEL[st]}</option>)}
            </select>
            <button className="btn" onClick={openAdd}>+ إضافة طلب</button>
          </div>
          {filtered.length === 0 ? (
            <div className="empty">لا توجد شحنات مطابقة. جرّب تغيير البحث أو أضف طلبًا جديدًا.</div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table>
                <thead><tr><th>رقم التتبع</th><th>المستلم</th><th>المسار</th><th>الوزن</th><th>السعر</th><th>الحالة</th><th>إجراءات</th></tr></thead>
                <tbody>
                  {filtered.map((s) => (
                    <tr key={s.id}>
                      <td><span className="mono">{s.tracking}</span><div className="hint">{s.createdAt}</div></td>
                      <td>{s.receiver}<div className="hint"><span className="mono">{s.phone}</span></div></td>
                      <td>{s.fromCity} ← {s.toCity}<div className="hint">من: {s.sender}</div></td>
                      <td>{s.weight} كجم</td>
                      <td>{s.price.toLocaleString("ar-EG")} ج.م</td>
                      <td><span className={`badge b-${s.status}`}>{STATUS_LABEL[s.status]}</span></td>
                      <td><div className="actions">
                        <button className="btn ghost small" onClick={() => openEdit(s)}>تعديل</button>
                        <button className="btn danger small" onClick={() => remove(s)}>حذف</button>
                      </div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {tab === "track" && (
        <div className="track-box">
          <h2>تتبع شحنتك</h2>
          <p className="hint">أدخل رقم التتبع (مثال: <span className="mono">SHP-1002</span>) لمعرفة حالة الشحنة لحظة بلحظة.</p>
          <form className="track-form" onSubmit={doTrack}>
            <input placeholder="رقم التتبع…" value={trackInput} onChange={(e) => setTrackInput(e.target.value)} />
            <button className="btn" type="submit">تتبع</button>
          </form>
          {tracked === null && <div className="empty">لم نجد شحنة بهذا الرقم. تأكد من الرقم وحاول مرة أخرى.</div>}
          {tracked && (
            <div className="card">
              <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
                <strong className="mono">{tracked.tracking}</strong>
                <span className={`badge b-${tracked.status}`}>{STATUS_LABEL[tracked.status]}</span>
              </div>
              <p className="hint" style={{ marginTop: 8 }}>
                من {tracked.sender} ({tracked.fromCity}) إلى {tracked.receiver} ({tracked.toCity}) — {tracked.weight} كجم — {tracked.price.toLocaleString("ar-EG")} ج.م
              </p>
              {tracked.status === "returned" ? (
                <p style={{ marginTop: 16, color: "#f87171" }}>⚠️ هذه الشحنة مرتجعة إلى المرسل.</p>
              ) : (
                <div className="timeline">
                  {timelineSteps.map((step, idx) => {
                    const currentIdx = STATUS_ORDER.indexOf(tracked.status);
                    const done = idx <= currentIdx;
                    return (
                      <div className={`step ${done ? "done" : ""}`} key={step.status}>
                        <div className="dot" />
                        <div><div className="t">{step.title}</div><div className="d">{step.desc}</div></div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {showForm && (
        <div className="overlay" onClick={() => setShowForm(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>{editing ? `تعديل الشحنة ${editing.tracking}` : "طلب شحن جديد"}</h2>
            <form className="form" onSubmit={save}>
              <label>اسم المرسل<input required value={form.sender} onChange={(e) => setForm({ ...form, sender: e.target.value })} /></label>
              <label>اسم المستلم<input required value={form.receiver} onChange={(e) => setForm({ ...form, receiver: e.target.value })} /></label>
              <label>هاتف المستلم<input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="01xxxxxxxxx" /></label>
              <label>الحالة<select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Status })}>{STATUS_ORDER.map((st) => <option key={st} value={st}>{STATUS_LABEL[st]}</option>)}</select></label>
              <label>مدينة الانطلاق<select value={form.fromCity} onChange={(e) => setForm({ ...form, fromCity: e.target.value })}>{CITIES.map((c) => <option key={c}>{c}</option>)}</select></label>
              <label>مدينة الوصول<select value={form.toCity} onChange={(e) => setForm({ ...form, toCity: e.target.value })}>{CITIES.map((c) => <option key={c}>{c}</option>)}</select></label>
              <label>الوزن (كجم)<input type="number" min="0.1" step="0.1" required value={form.weight} onChange={(e) => setForm({ ...form, weight: Number(e.target.value) })} /></label>
              <label>السعر (ج.م)<input type="number" min="0" required value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} /></label>
              <label className="full">ملاحظات<textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></label>
              <div className="form-actions full">
                <button className="btn" type="submit">{editing ? "حفظ التعديلات" : "إضافة الطلب"}</button>
                <button className="btn ghost" type="button" onClick={() => setShowForm(false)}>إلغاء</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
