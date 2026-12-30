"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type Status = "pending" | "shipped" | "transit" | "delivered" | "returned";
type Tab = "dashboard" | "orders" | "people" | "track";
type SortKey = "createdAt" | "price" | "weight";
type DateFilter = "all" | "today" | "week" | "month";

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
  courier: string;
  createdAt: string; // ISO date yyyy-mm-dd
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
const CITIES = ["القاهرة", "الجيزة", "الإسكندرية", "شبين الكوم", "طنطا", "المنصورة", "أسيوط", "الزقازيق", "بورسعيد", "الأقصر", "الإسماعيلية", "بنها"];
const COURIERS = ["محمود السيد", "إسلام عادل", "خالد منصور", "أحمد رضا", "غير مُسند"];
const KEY = "shipping-system-data-v2";

/** تاريخ قبل n يوم من اليوم — عشان البيانات التجريبية تفضل حديثة دايمًا. */
function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}
function ageInDays(iso: string): number {
  const ms = Date.now() - new Date(iso + "T00:00:00").getTime();
  return Math.max(0, Math.floor(ms / 86400000));
}

const SEED: Shipment[] = [
  { id: "1", tracking: "SHP-1001", sender: "متجر النور", receiver: "أحمد محمود", phone: "01001234567", fromCity: "القاهرة", toCity: "شبين الكوم", weight: 2.5, price: 180, status: "delivered", courier: "محمود السيد", createdAt: daysAgo(6) },
  { id: "2", tracking: "SHP-1002", sender: "سارة خالد", receiver: "محمد علي", phone: "01112345678", fromCity: "الجيزة", toCity: "الإسكندرية", weight: 1.2, price: 120, status: "transit", courier: "إسلام عادل", createdAt: daysAgo(1) },
  { id: "3", tracking: "SHP-1003", sender: "شركة الأفق", receiver: "منى حسن", phone: "01223456789", fromCity: "طنطا", toCity: "المنصورة", weight: 5, price: 260, status: "shipped", courier: "خالد منصور", createdAt: daysAgo(2) },
  { id: "4", tracking: "SHP-1004", sender: "كريم سامي", receiver: "هدى إبراهيم", phone: "01098765432", fromCity: "القاهرة", toCity: "أسيوط", weight: 3.4, price: 310, status: "pending", courier: "غير مُسند", createdAt: daysAgo(4) },
  { id: "5", tracking: "SHP-1005", sender: "مكتبة المعرفة", receiver: "عمر فاروق", phone: "01555667788", fromCity: "الزقازيق", toCity: "بورسعيد", weight: 0.8, price: 95, status: "delivered", courier: "أحمد رضا", createdAt: daysAgo(5) },
  { id: "6", tracking: "SHP-1006", sender: "نور الدين", receiver: "ريم أشرف", phone: "01066554433", fromCity: "الإسكندرية", toCity: "القاهرة", weight: 4.1, price: 220, status: "returned", courier: "محمود السيد", createdAt: daysAgo(7), notes: "العميل رفض الاستلام" },
  { id: "7", tracking: "SHP-1007", sender: "متجر الشام", receiver: "يوسف ناصر", phone: "01144556677", fromCity: "شبين الكوم", toCity: "طنطا", weight: 1.9, price: 110, status: "transit", courier: "إسلام عادل", createdAt: daysAgo(3) },
  { id: "8", tracking: "SHP-1008", sender: "ليلى عادل", receiver: "حسن مصطفى", phone: "01277889900", fromCity: "القاهرة", toCity: "الأقصر", weight: 6.2, price: 420, status: "pending", courier: "غير مُسند", createdAt: daysAgo(0) },
  { id: "9", tracking: "SHP-1009", sender: "متجر النور", receiver: "دينا وليد", phone: "01033445566", fromCity: "القاهرة", toCity: "بنها", weight: 1.5, price: 105, status: "delivered", courier: "خالد منصور", createdAt: daysAgo(3) },
  { id: "10", tracking: "SHP-1010", sender: "شركة الأفق", receiver: "طارق حسام", phone: "01199887766", fromCity: "المنصورة", toCity: "القاهرة", weight: 7.8, price: 480, status: "shipped", courier: "أحمد رضا", createdAt: daysAgo(0) },
  { id: "11", tracking: "SHP-1011", sender: "هبة سمير", receiver: "وائل نبيل", phone: "01255667788", fromCity: "الإسماعيلية", toCity: "الجيزة", weight: 2.2, price: 160, status: "transit", courier: "محمود السيد", createdAt: daysAgo(5) },
  { id: "12", tracking: "SHP-1012", sender: "متجر الشام", receiver: "آية محمد", phone: "01511223344", fromCity: "شبين الكوم", toCity: "القاهرة", weight: 0.6, price: 85, status: "delivered", courier: "إسلام عادل", createdAt: daysAgo(1) },
  { id: "13", tracking: "SHP-1013", sender: "كريم سامي", receiver: "سلمى عادل", phone: "01077665544", fromCity: "القاهرة", toCity: "الإسكندرية", weight: 3, price: 230, status: "returned", courier: "خالد منصور", createdAt: daysAgo(2), notes: "عنوان غير مكتمل" },
  { id: "14", tracking: "SHP-1014", sender: "مكتبة المعرفة", receiver: "زياد أحمد", phone: "01122334455", fromCity: "الزقازيق", toCity: "طنطا", weight: 4.6, price: 275, status: "pending", courier: "غير مُسند", createdAt: daysAgo(1) },
  { id: "15", tracking: "SHP-1015", sender: "سارة خالد", receiver: "نادية فتحي", phone: "01299001122", fromCity: "الجيزة", toCity: "شبين الكوم", weight: 1.1, price: 115, status: "delivered", courier: "أحمد رضا", createdAt: daysAgo(0) },
];

const emptyForm = { sender: "", receiver: "", phone: "", fromCity: "القاهرة", toCity: "الجيزة", weight: 1, price: 100, status: "pending" as Status, courier: "غير مُسند", notes: "" };

const fmt = (n: number) => n.toLocaleString("ar-EG");

export default function Home() {
  const [tab, setTab] = useState<Tab>("dashboard");
  const [items, setItems] = useState<Shipment[]>(SEED);
  const [loaded, setLoaded] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | Status>("all");
  const [dateFilter, setDateFilter] = useState<DateFilter>("all");
  const [sortKey, setSortKey] = useState<SortKey>("createdAt");
  const [sortDir, setSortDir] = useState<1 | -1>(-1);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Shipment | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [labelFor, setLabelFor] = useState<Shipment | null>(null);
  const [toast, setToast] = useState("");
  const [trackInput, setTrackInput] = useState("");
  const [tracked, setTracked] = useState<Shipment | null | undefined>(undefined);
  const searchRef = useRef<HTMLInputElement>(null);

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

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  // اختصارات: "/" للبحث، Esc لإغلاق النوافذ
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      const typing = ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
      if (e.key === "/" && !typing) {
        e.preventDefault();
        setTab("orders");
        setTimeout(() => searchRef.current?.focus(), 50);
      }
      if (e.key === "Escape") { setShowForm(false); setLabelFor(null); }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const stats = useMemo(() => {
    const delivered = items.filter((i) => i.status === "delivered").length;
    const returned = items.filter((i) => i.status === "returned").length;
    const finished = delivered + returned;
    return {
      total: items.length,
      delivered,
      active: items.filter((i) => i.status === "shipped" || i.status === "transit").length,
      pending: items.filter((i) => i.status === "pending").length,
      returned,
      revenue: items.filter((i) => i.status !== "returned").reduce((s, i) => s + i.price, 0),
      successRate: finished ? Math.round((delivered / finished) * 100) : 100,
    };
  }, [items]);

  // تنبيهات: انتظار طويل، توصيل متأخر، مرتجعات
  const alerts = useMemo(() => {
    const list: { id: string; text: string; kind: "warn" | "danger" }[] = [];
    for (const s of items) {
      const age = ageInDays(s.createdAt);
      if (s.status === "pending" && age >= 2) list.push({ id: s.id + "p", kind: "warn", text: `${s.tracking} قيد الانتظار من ${age} أيام ولم تُسند لمندوب بعد` });
      if ((s.status === "shipped" || s.status === "transit") && age >= 4) list.push({ id: s.id + "t", kind: "warn", text: `${s.tracking} في الطريق إلى ${s.toCity} من ${age} أيام — تستحق متابعة` });
      if (s.status === "returned") list.push({ id: s.id + "r", kind: "danger", text: `${s.tracking} مرتجعة من ${s.receiver}${s.notes ? ` (${s.notes})` : ""}` });
    }
    return list;
  }, [items]);

  // شحنات آخر 7 أيام للرسم البياني
  const last7 = useMemo(() => {
    const days: { label: string; count: number; revenue: number }[] = [];
    for (let n = 6; n >= 0; n--) {
      const iso = daysAgo(n);
      const dayItems = items.filter((i) => i.createdAt === iso);
      days.push({
        label: new Date(iso + "T00:00:00").toLocaleDateString("ar-EG", { weekday: "short" }),
        count: dayItems.length,
        revenue: dayItems.filter((i) => i.status !== "returned").reduce((s, i) => s + i.price, 0),
      });
    }
    return days;
  }, [items]);

  const filtered = useMemo(() => {
    const maxAge = dateFilter === "today" ? 0 : dateFilter === "week" ? 6 : dateFilter === "month" ? 29 : Infinity;
    const q = search.trim().toLowerCase();
    return items
      .filter((i) => {
        const matchQ = !q || [i.tracking, i.sender, i.receiver, i.phone, i.fromCity, i.toCity, i.courier].join(" ").toLowerCase().includes(q);
        return matchQ && (filter === "all" || i.status === filter) && ageInDays(i.createdAt) <= maxAge;
      })
      .sort((a, b) => {
        const va = sortKey === "createdAt" ? a.createdAt : a[sortKey];
        const vb = sortKey === "createdAt" ? b.createdAt : b[sortKey];
        return (va < vb ? -1 : va > vb ? 1 : 0) * sortDir;
      });
  }, [items, search, filter, dateFilter, sortKey, sortDir]);

  const customers = useMemo(() => {
    const map = new Map<string, { name: string; sent: number; received: number; spent: number }>();
    for (const s of items) {
      const a = map.get(s.sender) ?? { name: s.sender, sent: 0, received: 0, spent: 0 };
      a.sent++; a.spent += s.status === "returned" ? 0 : s.price; map.set(s.sender, a);
      const b = map.get(s.receiver) ?? { name: s.receiver, sent: 0, received: 0, spent: 0 };
      b.received++; map.set(s.receiver, b);
    }
    return [...map.values()].sort((x, y) => y.sent + y.received - (x.sent + x.received));
  }, [items]);

  const couriers = useMemo(() => COURIERS.map((name) => {
    const mine = items.filter((i) => i.courier === name);
    return {
      name,
      total: mine.length,
      active: mine.filter((i) => i.status === "shipped" || i.status === "transit").length,
      delivered: mine.filter((i) => i.status === "delivered").length,
      returned: mine.filter((i) => i.status === "returned").length,
    };
  }), [items]);

  function openAdd() { setEditing(null); setForm(emptyForm); setShowForm(true); }
  function openEdit(s: Shipment) {
    setEditing(s);
    setForm({ sender: s.sender, receiver: s.receiver, phone: s.phone, fromCity: s.fromCity, toCity: s.toCity, weight: s.weight, price: s.price, status: s.status, courier: s.courier, notes: s.notes ?? "" });
    setShowForm(true);
  }
  function save(e: React.FormEvent) {
    e.preventDefault();
    if (editing) {
      setItems((prev) => prev.map((i) => (i.id === editing.id ? { ...i, ...form } : i)));
      setToast(`تم تحديث الشحنة ${editing.tracking}`);
    } else {
      const num = 1000 + items.length + Math.floor(Math.random() * 90) + 1;
      const s: Shipment = { id: Date.now().toString(), tracking: `SHP-${num}`, createdAt: daysAgo(0), ...form };
      setItems((prev) => [s, ...prev]);
      setToast(`تم إنشاء طلب الشحن ${s.tracking}`);
    }
    setShowForm(false);
  }
  function remove(s: Shipment) {
    if (confirm(`حذف الشحنة ${s.tracking} نهائيًا؟`)) {
      setItems((prev) => prev.filter((i) => i.id !== s.id));
      setToast(`تم حذف ${s.tracking}`);
    }
  }
  function quickStatus(s: Shipment, status: Status) {
    setItems((prev) => prev.map((i) => (i.id === s.id ? { ...i, status } : i)));
    setToast(`${s.tracking}: ${STATUS_LABEL[status]}`);
  }
  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir((d) => (d === 1 ? -1 : 1));
    else { setSortKey(key); setSortDir(-1); }
  }
  function exportCsv() {
    const head = ["رقم التتبع", "المرسل", "المستلم", "الهاتف", "من", "إلى", "الوزن (كجم)", "السعر (ج.م)", "الحالة", "المندوب", "تاريخ الإنشاء", "ملاحظات"];
    const rows = filtered.map((s) => [s.tracking, s.sender, s.receiver, s.phone, s.fromCity, s.toCity, s.weight, s.price, STATUS_LABEL[s.status], s.courier, s.createdAt, s.notes ?? ""]);
    const csv = "\uFEFF" + [head, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = `shipments-${daysAgo(0)}.csv`; a.click();
    URL.revokeObjectURL(url);
    setToast(`تم تصدير ${filtered.length} شحنة إلى CSV`);
  }
  function doTrack(e: React.FormEvent) {
    e.preventDefault();
    setTracked(items.find((i) => i.tracking.toLowerCase() === trackInput.trim().toLowerCase()) ?? null);
  }

  const timelineSteps: { status: Status; title: string; desc: string }[] = [
    { status: "pending", title: "تم استلام الطلب", desc: "الشحنة قيد الانتظار في المخزن" },
    { status: "shipped", title: "تم الشحن", desc: "غادرت الشحنة مركز الفرز" },
    { status: "transit", title: "في الطريق", desc: "الشحنة في طريقها إلى مدينة الوصول" },
    { status: "delivered", title: "تم التسليم", desc: "استلم العميل الشحنة بنجاح" },
  ];

  const maxCount = Math.max(1, ...last7.map((d) => d.count));
  const sortMark = (key: SortKey) => (sortKey === key ? (sortDir === -1 ? " ↓" : " ↑") : "");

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
          <button className={tab === "people" ? "active" : ""} onClick={() => setTab("people")}>العملاء والمندوبون</button>
          <button className={tab === "track" ? "active" : ""} onClick={() => setTab("track")}>تتبع شحنة</button>
        </nav>
      </header>

      {tab === "dashboard" && (
        <>
          <div className="grid">
            <div className="card"><div className="label">إجمالي الشحنات</div><div className="num">{fmt(stats.total)}</div></div>
            <div className="card"><div className="label">تم تسليمها</div><div className="num"><em>{fmt(stats.delivered)}</em></div></div>
            <div className="card"><div className="label">قيد الشحن والتوصيل</div><div className="num">{fmt(stats.active)}</div></div>
            <div className="card"><div className="label">قيد الانتظار</div><div className="num">{fmt(stats.pending)}</div></div>
            <div className="card"><div className="label">مرتجعات</div><div className="num">{fmt(stats.returned)}</div></div>
            <div className="card"><div className="label">نسبة نجاح التسليم</div><div className="num"><em>{fmt(stats.successRate)}%</em></div></div>
            <div className="card"><div className="label">إجمالي الإيرادات</div><div className="num"><em>{fmt(stats.revenue)}</em> ج.م</div></div>
          </div>

          {alerts.length > 0 && (
            <div className="card alerts">
              <h3>⚠️ تنبيهات تحتاج متابعة ({fmt(alerts.length)})</h3>
              <ul>
                {alerts.map((a) => <li key={a.id} className={a.kind}>{a.text}</li>)}
              </ul>
            </div>
          )}

          <div className="two-col">
            <div className="card">
              <h3 style={{ marginBottom: 6 }}>شحنات آخر 7 أيام</h3>
              <p className="hint" style={{ marginBottom: 12 }}>عدد الشحنات المنشأة كل يوم</p>
              <svg viewBox="0 0 560 220" className="chart" role="img" aria-label="رسم بياني لشحنات آخر سبعة أيام">
                {last7.map((d, i) => {
                  const h = (d.count / maxCount) * 150;
                  const x = 30 + i * 76;
                  return (
                    <g key={i}>
                      <rect x={x} y={180 - h} width="44" height={h} rx="6" fill={i === 6 ? "#34d399" : "#10b981"} opacity={d.count ? 1 : 0.25} />
                      <text x={x + 22} y={172 - h} textAnchor="middle" fill="#f2f0e9" fontSize="15" fontWeight="700">{d.count}</text>
                      <text x={x + 22} y={205} textAnchor="middle" fill="#9db3a8" fontSize="13">{d.label}</text>
                      <title>{`${d.label}: ${d.count} شحنة — ${fmt(d.revenue)} ج.م`}</title>
                    </g>
                  );
                })}
                <line x1="16" y1="180" x2="544" y2="180" stroke="#1e2a24" strokeWidth="2" />
              </svg>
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
                    <span>{fmt(count)} ({fmt(pct)}%)</span>
                  </div>
                );
              })}
              <h3 style={{ margin: "20px 0 10px" }}>أحدث الشحنات</h3>
              {[...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 4).map((s) => (
                <div className="mini-row" key={s.id}>
                  <span className="mono">{s.tracking}</span>
                  <span>{s.fromCity} ← {s.toCity}</span>
                  <span className={`badge b-${s.status}`}>{STATUS_LABEL[s.status]}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="toolbar">
            <button className="btn" onClick={() => { setTab("orders"); openAdd(); }}>+ طلب شحن جديد</button>
            <button className="btn ghost" onClick={() => setTab("track")}>تتبع شحنة برقمها</button>
            <span className="hint">اختصار: اضغط <span className="mono">/</span> للبحث السريع</span>
          </div>
        </>
      )}

      {tab === "orders" && (
        <>
          <div className="toolbar">
            <input ref={searchRef} placeholder="ابحث برقم التتبع، الاسم، الهاتف، المدينة، أو المندوب…  ( / )" value={search} onChange={(e) => setSearch(e.target.value)} />
            <select value={filter} onChange={(e) => setFilter(e.target.value as "all" | Status)}>
              <option value="all">كل الحالات</option>
              {STATUS_ORDER.map((st) => <option key={st} value={st}>{STATUS_LABEL[st]}</option>)}
            </select>
            <select value={dateFilter} onChange={(e) => setDateFilter(e.target.value as DateFilter)}>
              <option value="all">كل التواريخ</option>
              <option value="today">اليوم</option>
              <option value="week">آخر 7 أيام</option>
              <option value="month">آخر 30 يوم</option>
            </select>
            <button className="btn ghost" onClick={exportCsv} disabled={filtered.length === 0}>تصدير CSV</button>
            <button className="btn" onClick={openAdd}>+ إضافة طلب</button>
          </div>
          <p className="hint" style={{ marginBottom: 10 }}>عرض {fmt(filtered.length)} من {fmt(items.length)} شحنة — اضغط على عناوين التاريخ/الوزن/السعر للترتيب، وغيّر الحالة مباشرة من الجدول.</p>
          {filtered.length === 0 ? (
            <div className="empty">
              <p>لا توجد شحنات مطابقة للفلاتر الحالية.</p>
              <button className="btn ghost small" style={{ marginTop: 12 }} onClick={() => { setSearch(""); setFilter("all"); setDateFilter("all"); }}>مسح الفلاتر</button>
            </div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table>
                <thead><tr>
                  <th className="sortable" onClick={() => toggleSort("createdAt")}>رقم التتبع / التاريخ{sortMark("createdAt")}</th>
                  <th>المستلم</th><th>المسار</th>
                  <th className="sortable" onClick={() => toggleSort("weight")}>الوزن{sortMark("weight")}</th>
                  <th className="sortable" onClick={() => toggleSort("price")}>السعر{sortMark("price")}</th>
                  <th>المندوب</th><th>الحالة</th><th>إجراءات</th>
                </tr></thead>
                <tbody>
                  {filtered.map((s) => (
                    <tr key={s.id}>
                      <td><span className="mono">{s.tracking}</span><div className="hint">{s.createdAt}{ageInDays(s.createdAt) > 0 ? ` — من ${fmt(ageInDays(s.createdAt))} يوم` : " — اليوم"}</div></td>
                      <td>{s.receiver}<div className="hint"><span className="mono">{s.phone}</span></div></td>
                      <td>{s.fromCity} ← {s.toCity}<div className="hint">من: {s.sender}</div></td>
                      <td>{fmt(s.weight)} كجم</td>
                      <td>{fmt(s.price)} ج.م</td>
                      <td>{s.courier}</td>
                      <td>
                        <select className={`status-select b-${s.status}`} value={s.status} onChange={(e) => quickStatus(s, e.target.value as Status)} aria-label={`حالة ${s.tracking}`}>
                          {STATUS_ORDER.map((st) => <option key={st} value={st}>{STATUS_LABEL[st]}</option>)}
                        </select>
                      </td>
                      <td><div className="actions">
                        <button className="btn ghost small" onClick={() => setLabelFor(s)}>ملصق</button>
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

      {tab === "people" && (
        <div className="two-col">
          <div className="card">
            <h3 style={{ marginBottom: 6 }}>العملاء</h3>
            <p className="hint" style={{ marginBottom: 12 }}>مجمعة تلقائيًا من الشحنات المسجلة</p>
            {customers.length === 0 ? <div className="empty">لا يوجد عملاء بعد.</div> : customers.map((c) => (
              <div className="mini-row" key={c.name}>
                <strong>{c.name}</strong>
                <span className="hint">أرسل {fmt(c.sent)} — استلم {fmt(c.received)}{c.spent ? ` — ${fmt(c.spent)} ج.م` : ""}</span>
              </div>
            ))}
          </div>
          <div className="card">
            <h3 style={{ marginBottom: 6 }}>المندوبون</h3>
            <p className="hint" style={{ marginBottom: 12 }}>حمل الشغل الحالي لكل مندوب</p>
            {couriers.map((c) => (
              <div className="mini-row" key={c.name}>
                <strong>{c.name}</strong>
                <span className="hint">إجمالي {fmt(c.total)} — نشطة {fmt(c.active)} — سلّم {fmt(c.delivered)} — مرتجع {fmt(c.returned)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "track" && (
        <div className="track-box">
          <h2>تتبع شحنتك</h2>
          <p className="hint">أدخل رقم التتبع (مثال: <span className="mono">SHP-1002</span>) لمعرفة حالة الشحنة.</p>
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
                من {tracked.sender} ({tracked.fromCity}) إلى {tracked.receiver} ({tracked.toCity}) — {fmt(tracked.weight)} كجم — {fmt(tracked.price)} ج.م — المندوب: {tracked.courier}
              </p>
              {tracked.status === "returned" ? (
                <p style={{ marginTop: 16, color: "#f87171" }}>⚠️ هذه الشحنة مرتجعة إلى المرسل{tracked.notes ? `: ${tracked.notes}` : ""}.</p>
              ) : (
                <div className="timeline">
                  {timelineSteps.map((step, idx) => {
                    const done = idx <= STATUS_ORDER.indexOf(tracked.status);
                    return (
                      <div className={`step ${done ? "done" : ""}`} key={step.status}>
                        <div className="dot" />
                        <div><div className="t">{step.title}</div><div className="d">{step.desc}</div></div>
                      </div>
                    );
                  })}
                </div>
              )}
              <button className="btn ghost small" style={{ marginTop: 16 }} onClick={() => setLabelFor(tracked)}>طباعة ملصق الشحنة</button>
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
              <label>المندوب<select value={form.courier} onChange={(e) => setForm({ ...form, courier: e.target.value })}>{COURIERS.map((c) => <option key={c}>{c}</option>)}</select></label>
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

      {labelFor && (
        <div className="overlay" onClick={() => setLabelFor(null)}>
          <div className="modal label-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ship-label" id="ship-label">
              <div className="label-head">
                <strong>ShipTrack 🚚</strong>
                <span className="mono">{labelFor.tracking}</span>
              </div>
              <div className="barcode" aria-hidden="true">
                {labelFor.tracking.split("").map((ch, i) => (
                  <i key={i} style={{ width: `${(ch.charCodeAt(0) % 4) + 1}px` }} />
                ))}
              </div>
              <div className="label-grid">
                <div><span>من</span><strong>{labelFor.sender} — {labelFor.fromCity}</strong></div>
                <div><span>إلى</span><strong>{labelFor.receiver} — {labelFor.toCity}</strong></div>
                <div><span>الهاتف</span><strong className="mono">{labelFor.phone}</strong></div>
                <div><span>الوزن / السعر</span><strong>{fmt(labelFor.weight)} كجم — {fmt(labelFor.price)} ج.م</strong></div>
                <div><span>المندوب</span><strong>{labelFor.courier}</strong></div>
                <div><span>التاريخ</span><strong>{labelFor.createdAt}</strong></div>
              </div>
              {labelFor.notes && <p className="label-notes">ملاحظات: {labelFor.notes}</p>}
            </div>
            <div className="form-actions no-print">
              <button className="btn" onClick={() => window.print()}>طباعة الملصق</button>
              <button className="btn ghost" onClick={() => setLabelFor(null)}>إغلاق</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
