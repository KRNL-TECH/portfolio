"use client";

import { useEffect, useState } from "react";

type Project = { id: string; title: string; desc: string; category?: string; image?: string; link?: string };
type Member = { id: string; name: string; role: string; photo?: string };
type Status = "checking" | "out" | "in";
type Service = { id: string; title: string; desc: string };
type Pkg = { id: string; name: string; posts: number; reels: number; priceMonthly?: string; price3Months?: string; features: string[]; popular?: boolean };
type Tab = "projects" | "team" | "services" | "packages";

async function shrink(file: File, square = false): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  if (square) {
    const side = Math.min(bmp.width, bmp.height);
    const out = Math.min(400, side);
    canvas.width = canvas.height = out;
    ctx.drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, out, out);
  } else {
    const scale = Math.min(1, 1200 / bmp.width);
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  }
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("resize failed"))), "image/jpeg", 0.82)
  );
}

const input = "w-full rounded-lg bg-white/5 border border-white/10 px-4 py-3 outline-none focus:border-accent";
const button = "rounded-lg bg-accent px-5 py-3 font-semibold text-dark transition hover:opacity-90 disabled:opacity-50";

export default function AdminPage() {
  const [status, setStatus] = useState<Status>("checking");
  const [tab, setTab] = useState<Tab>("projects");
  const [projects, setProjects] = useState<Project[]>([]);
  const [team, setTeam] = useState<Member[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [packages, setPackages] = useState<Pkg[]>([]);
  const [editing, setEditing] = useState<Pkg | null>(null);
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [formKey, setFormKey] = useState(0);

  async function loadAll() {
    const [p, t, sv, pk] = await Promise.all([fetch("/api/projects"), fetch("/api/team"), fetch("/api/services"), fetch("/api/packages")]);
    setProjects((await p.json()).projects || []);
    setTeam((await t.json()).team || []);
    setServices((await sv.json()).services || []);
    setPackages((await pk.json()).packages || []);
  }

  useEffect(() => {
    fetch("/api/me")
      .then((r) => {
        if (r.ok) {
          setStatus("in");
          return loadAll();
        }
        setStatus("out");
      })
      .catch(() => setStatus("out"));
  }, []);

  function applyList(d: { projects?: Project[]; team?: Member[]; services?: Service[]; packages?: Pkg[] }) {
    if (tab === "projects") setProjects(d.projects || []);
    else if (tab === "team") setTeam(d.team || []);
    else if (tab === "services") setServices(d.services || []);
    else setPackages(d.packages || []);
  }

  function startEdit(pk: Pkg) {
    setEditing(pk);
    setMsg("");
    setFormKey((k) => k + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEdit() {
    setEditing(null);
    setFormKey((k) => k + 1);
  }

  const labelOf = (id?: string) => services.find((x) => x.id === id)?.title ?? "";

  function switchTab(t: Tab) {
    setTab(t);
    setEditing(null);
    setMsg("");
    setFile(null);
    setFormKey((k) => k + 1);
  }

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    const r = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    setBusy(false);
    if (r.ok) {
      setPassword("");
      setStatus("in");
      loadAll();
    } else {
      const d = await r.json().catch(() => ({}));
      setMsg(d.error || "حصل خطأ");
    }
  }

  async function logout() {
    await fetch("/api/logout", { method: "POST" });
    setStatus("out");
  }

  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      const fd = new FormData(e.currentTarget);
      fd.delete("image");
      if (file) fd.set("image", await shrink(file, tab === "team"), "photo.jpg");
      const r =
        tab === "packages" && editing
          ? await fetch(`/api/packages/${editing.id}`, { method: "PUT", body: fd })
          : await fetch(`/api/${tab}`, { method: "POST", body: fd });
      const text = await r.text();
      let d: { error?: string; projects?: Project[]; team?: Member[]; services?: Service[]; packages?: Pkg[] } = {};
      try { d = JSON.parse(text); } catch {}
      if (!r.ok) throw new Error(d.error || `خطأ ${r.status}: ${text.slice(0, 120)}`);
      applyList(d);
      setFile(null);
      setFormKey((k) => k + 1);
      setMsg(editing ? "✓ اتحفظ" : "✓ اتضاف");
      setEditing(null);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "حصل خطأ");
    } finally {
      setBusy(false);
    }
  }

  async function editService(sv: Service) {
    const title = prompt("اسم الخدمة", sv.title);
    if (title === null) return;
    const desc = prompt("وصف الخدمة", sv.desc);
    if (desc === null) return;
    const r = await fetch(`/api/services/${sv.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, desc }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) return setMsg(d.error || "حصل خطأ");
    setServices(d.services || []);
  }

  async function remove(id: string, label: string) {
    if (!confirm(`مسح "${label}"؟`)) return;
    const r = await fetch(`/api/${tab}/${id}`, { method: "DELETE" });
    const text = await r.text();
    let d: { error?: string; projects?: Project[]; team?: Member[]; services?: Service[]; packages?: Pkg[] } = {};
    try { d = JSON.parse(text); } catch {}
    if (!r.ok) return setMsg(d.error || `خطأ ${r.status}: ${text.slice(0, 120)}`);
    applyList(d);
  }

  if (status === "checking") return <main className="p-10 text-center text-white/60">...</main>;

  if (status === "out") {
    return (
      <main className="mx-auto max-w-sm px-6 py-24">
        <h1 className="mb-6 text-2xl font-bold text-accent">دخول الأدمن</h1>
        <form onSubmit={login} className="space-y-4">
          <input
            type="password"
            className={input}
            placeholder="كلمة السر"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoFocus
          />
          <button className={button + " w-full"} disabled={busy || !password}>دخول</button>
          {msg && <p className="text-sm text-red-400">{msg}</p>}
        </form>
      </main>
    );
  }

  const isTeam = tab === "team";
  const isServices = tab === "services";
  const isPackages = tab === "packages";
  const tabBtn = (t: Tab, label: string) => (
    <button
      onClick={() => switchTab(t)}
      className={
        "rounded-lg px-4 py-2 text-sm font-semibold transition " +
        (tab === t ? "bg-accent text-dark" : "bg-white/5 text-white/70 hover:text-white")
      }
    >
      {label}
    </button>
  );

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-accent">لوحة الإدارة</h1>
        <div className="flex gap-4 text-sm">
          <a href="/" className="text-white/70 hover:text-accent">الموقع</a>
          <button onClick={logout} className="text-white/70 hover:text-accent">خروج</button>
        </div>
      </div>

      <div className="mb-8 flex flex-wrap gap-2">
        {tabBtn("projects", "الأعمال")}
        {tabBtn("services", "الخدمات")}
        {tabBtn("packages", "باقات السوشيال")}
        {tabBtn("team", "التيم (من نحن)")}
      </div>

      <form key={formKey} onSubmit={add} className="mb-10 space-y-4 rounded-2xl border border-white/10 bg-white/5 p-6">
        <h2 className="font-semibold">{isTeam ? "إضافة عضو" : isServices ? "إضافة خدمة" : isPackages ? (editing ? `تعديل باقة: ${editing.name}` : "إضافة باقة") : "إضافة مشروع"}</h2>
        {isTeam ? (
          <>
            <input name="name" className={input} placeholder="الاسم" maxLength={60} required />
            <input name="role" className={input} placeholder="التخصص (مثلاً Frontend / UI)" maxLength={80} required />
          </>
        ) : isServices ? (
          <>
            <input name="title" className={input} placeholder="اسم الخدمة (مثلاً: تصوير منتجات)" maxLength={60} required />
            <textarea name="desc" className={input} placeholder="وصف قصير للخدمة" maxLength={200} rows={3} required />
          </>
        ) : isPackages ? (
          <>
            <input name="name" className={input} placeholder="اسم الباقة (مثلاً Starter)" maxLength={60} defaultValue={editing?.name} required />
            <div className="grid grid-cols-2 gap-4">
              <input name="posts" type="number" min={0} max={999} className={input} placeholder="عدد البوستات في الشهر" defaultValue={editing?.posts} required />
              <input name="reels" type="number" min={0} max={999} className={input} placeholder="عدد الريلز في الشهر" defaultValue={editing?.reels} required />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <input name="priceMonthly" className={input} placeholder="سعر الشهر (مثلاً 3,500 EGP)" maxLength={40} defaultValue={editing?.priceMonthly} />
              <input name="price3Months" className={input} placeholder="سعر 3 شهور" maxLength={40} defaultValue={editing?.price3Months} />
            </div>
            <textarea
              name="features"
              className={input}
              rows={6}
              placeholder={"مميزات الباقة، كل ميزة في سطر (بالإنجليزي)\nReplies to your messages\nMonthly report"}
              defaultValue={editing?.features.join("\n")}
            />
            <label className="flex items-center gap-2 text-sm text-white/80">
              <input type="checkbox" name="popular" defaultChecked={editing?.popular} /> الباقة الأكثر طلباً (Most popular)
            </label>
            <p className="text-xs text-white/40">لو سيبت الأسعار فاضية، الموقع بيكتب "Contact us for pricing".</p>
          </>
        ) : (
          <>
            <select name="category" className={input} defaultValue="" required>
              <option value="" disabled>القسم</option>
              {services.map((c) => (
                <option key={c.id} value={c.id} className="text-black">{c.title}</option>
              ))}
            </select>
            <input name="title" className={input} placeholder="اسم المشروع" maxLength={80} required />
            <textarea name="desc" className={input} placeholder="وصف قصير" maxLength={300} rows={3} required />
            <input name="link" className={input} placeholder="لينك المشروع (اختياري) https://..." dir="ltr" />
          </>
        )}
        {(tab === "projects" || tab === "team") && <div>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="text-sm text-white/70"
          />
          <p className="mt-1 text-xs text-white/40">
            {isTeam ? "الصورة بتتقص مربعة وتتصغّر تلقائياً (اختيارية)." : "الصورة بتتصغّر تلقائياً قبل الرفع (اختيارية)."}
          </p>
        </div>}
        <div className="flex items-center gap-4">
          <button className={button} disabled={busy}>{busy ? "جاري الحفظ..." : editing ? "حفظ التعديل" : "إضافة"}</button>
          {editing && (
            <button type="button" onClick={cancelEdit} className="text-sm text-white/60 hover:text-white">إلغاء التعديل</button>
          )}
        </div>
        {msg && <p className={"text-sm " + (msg.startsWith("✓") ? "text-accent" : "text-red-400")}>{msg}</p>}
      </form>

      <h2 className="mb-4 font-semibold">
        {isTeam ? `أعضاء التيم (${team.length})` : isServices ? `الخدمات (${services.length})` : isPackages ? `الباقات (${packages.length})` : `المشاريع الحالية (${projects.length})`}
      </h2>
      {(isTeam ? team : isServices ? services : isPackages ? packages : projects).length === 0 && (
        <p className="text-sm text-white/50">
          لسه مفيش حاجة محفوظة. الموقع بيعرض بيانات تجريبية لحد ما تضيف أول عنصر.
        </p>
      )}
      <ul className="space-y-3">
        {isPackages
          ? packages.map((pk) => (
              <li key={pk.id} className="flex items-center gap-4 rounded-xl border border-white/10 p-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{pk.name}{pk.popular ? " ⭐" : ""}</p>
                  <p className="truncate text-sm text-white/50">
                    {pk.posts} بوست · {pk.reels} ريل / شهر{pk.priceMonthly ? ` · ${pk.priceMonthly}` : ""}
                  </p>
                </div>
                <button onClick={() => startEdit(pk)} className="text-sm text-accent hover:opacity-80">تعديل</button>
                <button onClick={() => remove(pk.id, pk.name)} className="text-sm text-red-400 hover:text-red-300">مسح</button>
              </li>
            ))
          : isServices
          ? services.map((sv) => (
              <li key={sv.id} className="flex items-center gap-4 rounded-xl border border-white/10 p-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{sv.title}</p>
                  <p className="truncate text-sm text-white/50">{sv.desc}</p>
                </div>
                <button onClick={() => editService(sv)} className="text-sm text-accent hover:opacity-80">تعديل</button>
                <button onClick={() => remove(sv.id, sv.title)} className="text-sm text-red-400 hover:text-red-300">مسح</button>
              </li>
            ))
          : isTeam
          ? team.map((m) => (
              <li key={m.id} className="flex items-center gap-4 rounded-xl border border-white/10 p-3">
                {m.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={m.photo} alt="" className="h-14 w-14 rounded-full object-cover" />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-linear-to-br from-primary to-accent font-bold">
                    {m.name.trim().charAt(0)}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{m.name}</p>
                  <p className="truncate text-sm text-white/50">{m.role}</p>
                </div>
                <button onClick={() => remove(m.id, m.name)} className="text-sm text-red-400 hover:text-red-300">مسح</button>
              </li>
            ))
          : projects.map((p) => (
              <li key={p.id} className="flex items-center gap-4 rounded-xl border border-white/10 p-3">
                {p.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.image} alt="" className="h-14 w-20 rounded-lg object-cover" />
                ) : (
                  <div className="h-14 w-20 rounded-lg bg-linear-to-br from-primary to-accent" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{p.title}</p>
                  <p className="truncate text-sm text-white/50">
                    {labelOf(p.category) ? `${labelOf(p.category)} · ` : ""}{p.desc}
                  </p>
                </div>
                <button onClick={() => remove(p.id, p.title)} className="text-sm text-red-400 hover:text-red-300">مسح</button>
              </li>
            ))}
      </ul>
    </main>
  );
}