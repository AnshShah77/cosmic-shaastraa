import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  BookOpen, CalendarDays, CheckCircle2, ChevronRight, Clock3, Download,
  FileText, KeyRound, Languages, LogOut, MapPin, Plus, RefreshCw,
  ShieldCheck, Sparkles, Stars, UserRound, X
} from "lucide-react";

type ReportRow = {
  id: string; name: string; place: string; reportType: string;
  language: string; status: "Draft" | "Ready for review" | "Approved"; createdAt: string;
};
type Report = ReportRow & {
  profile: { name: string; dob: string; time: string; place: string; latitude: number; longitude: number; timezone: number; resolvedPlace?: string; timezoneName?: string };
  chart: { rasi: unknown; navamsha: unknown; dasha: unknown; calculation: Record<string, string> };
  interpretation?: Record<string, unknown> | null;
  generationStatus?: string;
};
type TarotInput = { position: number; cardName: string; orientation: "upright" | "reversed" };
type BirthForm = {
  name: string; dob: string; time: string; place: string;
  reportType: string; language: string;
};
const emptyForm: BirthForm = {
  name: "", dob: "", time: "", place: "",
  reportType: "Complete birth chart", language: "English"
};
async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, { credentials: "same-origin", ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data as T;
}
function prettyDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export default function App() {
  const [authenticated, setAuthenticated] = useState(false);
  const [checking, setChecking] = useState(true);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [selected, setSelected] = useState<Report | null>(null);
  const [form, setForm] = useState<BirthForm>(emptyForm);
  const [tarotCards, setTarotCards] = useState<TarotInput[]>(Array.from({length:12},(_,i)=>({position:i+1,cardName:"",orientation:"upright"})));
  const [creating, setCreating] = useState(false);
  const [generatingAi, setGeneratingAi] = useState(false);
  const [loadingReport, setLoadingReport] = useState(false);
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");
  const [navamshaConfigured, setNavamshaConfigured] = useState(false);
  const [storageConfigured, setStorageConfigured] = useState(false);

  async function loadReports() {
    const data = await request<{reports: ReportRow[]}>("/api/reports");
    setReports(data.reports);
  }
  async function loadReport(id: string) {
    setLoadingReport(true); setError("");
    try {
      const data = await request<{report: Report}>(`/api/report?id=${encodeURIComponent(id)}`);
      setSelected(data.report);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not open report."); }
    finally { setLoadingReport(false); }
  }
  useEffect(() => {
    request<{authenticated: boolean}>("/api/auth/me")
      .then(async data => {
        setAuthenticated(data.authenticated);
        if (data.authenticated) {
          const health = await request<{navamshaConfigured: boolean; privateStorageConfigured: boolean}>("/api/health");
          setNavamshaConfigured(health.navamshaConfigured);
          setStorageConfigured(health.privateStorageConfigured);
          await loadReports();
        }
      })
      .catch(() => {})
      .finally(() => setChecking(false));
  }, []);

  async function signIn(event: FormEvent) {
    event.preventDefault(); setLoginError("");
    try {
      await request("/api/auth/login", { method: "POST", body: JSON.stringify({password}) });
      setAuthenticated(true); setPassword("");
      const health = await request<{navamshaConfigured: boolean; privateStorageConfigured: boolean}>("/api/health");
      setNavamshaConfigured(health.navamshaConfigured); setStorageConfigured(health.privateStorageConfigured);
      await loadReports();
    } catch (e) { setLoginError(e instanceof Error ? e.message : "Sign-in failed."); }
  }
  async function signOut() {
    await request("/api/auth/logout", { method: "POST", body: "{}" });
    setAuthenticated(false); setReports([]); setSelected(null);
  }
  async function createReport(event: FormEvent) {
    event.preventDefault(); setCreating(true); setError(""); setToast("");
    try {
      const data = await request<{report: ReportRow}>("/api/reports", { method: "POST", body: JSON.stringify({...form, tarotCards}) });
      setToast("Chart calculated and AI interpretation generated.");
      setForm(emptyForm);
      setTarotCards(Array.from({length:12},(_,i)=>({position:i+1,cardName:"",orientation:"upright"})));
      await loadReports();
      await loadReport(data.report.id);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not generate the report."); }
    finally { setCreating(false); }
  }
  async function generateAiReport() {
    if (!selected) return;
    setGeneratingAi(true); setError(""); setToast("");
    try {
      await request("/api/generate", { method: "POST", body: JSON.stringify({ id: selected.id }) });
      await loadReport(selected.id);
      setToast("Gemini interpretation generated. Review the report before approval.");
    } catch (e) { setError(e instanceof Error ? e.message : "AI report generation failed."); }
    finally { setGeneratingAi(false); }
  }

  async function downloadPdf() {
    if (!selected) return;
    setError(""); setToast("");
    try {
      const response = await fetch(`/api/pdf?id=${encodeURIComponent(selected.id)}`, { credentials: "same-origin" });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.error || `PDF download failed (${response.status})`);
      }
      const blob = await response.blob();
      if (!blob.size || blob.type !== "application/pdf") throw new Error("The server did not return a valid PDF file.");
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${selected.profile.name.replace(/[^a-z0-9-_]/gi, "_")}-astro-tarot-2027.pdf`;
      document.body.appendChild(anchor); anchor.click(); anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 30000);
      setToast("PDF downloaded successfully.");
    } catch (e) { setError(e instanceof Error ? e.message : "PDF download failed."); }
  }

  async function approveReport() {
    if (!selected) return;
    try {
      await request(`/api/report?id=${encodeURIComponent(selected.id)}`, {
        method: "PATCH", body: JSON.stringify({status: "Approved"})
      });
      setToast("Report approved.");
      await loadReports(); await loadReport(selected.id);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not approve report."); }
  }

  const stats = useMemo(() => ({
    total: reports.length,
    review: reports.filter(r => r.status === "Ready for review").length,
    approved: reports.filter(r => r.status === "Approved").length
  }), [reports]);

  if (checking) return <div className="loading-screen"><Sparkles/><span>Preparing your workspace…</span></div>;
  if (!authenticated) return <div className="login-shell">
    <div className="login-art"><div className="brand"><span className="brand-mark"><Stars size={19}/></span>Khyati’s <b>Taroverse</b></div>
      <div className="art-center"><div className="orbital"><span>✦</span></div><p>VEDIC WISDOM, BEAUTIFULLY PRESENTED</p><h1>A more thoughtful<br/>way to read the stars.</h1><small>Private workspace for personalized Astro Tarot 2027 reports.</small></div>
      <div className="login-foot">LAHIRI · CHITRAPAKSHA · PARASHARI</div>
    </div>
    <form className="login-card" onSubmit={signIn}>
      <div className="login-icon"><ShieldCheck size={22}/></div>
      <p className="eyebrow">ADMINISTRATOR ACCESS</p><h2>Welcome back</h2><p className="muted">Sign in to manage birth profiles and reports.</p>
      <label>Admin password</label>
      <div className="password-input"><KeyRound size={17}/><input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter your admin password" required autoComplete="current-password"/></div>
      {loginError && <div className="error-msg">{loginError}</div>}
      <button className="primary full" type="submit">Sign in <ChevronRight size={16}/></button>
      <div className="secure-note"><ShieldCheck size={14}/> Protected with a secure, HTTP-only session</div>
    </form>
  </div>;

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark"><Stars size={19}/></span><span>Khyati’s <b>Taroverse</b></span></div>
      <div className="workspace-label">Khyati’s Taroverse · Admin</div>
      <div className="nav-link active"><BookOpen size={17}/> Reports</div>
      <div className="sidebar-note"><div className="note-icon"><Sparkles size={16}/></div><b>Parashari system</b><span>Lahiri / Chitrapaksha ayanamsha</span></div>
      <div className="sidebar-bottom"><div className="admin-mini"><div className="admin-avatar">A</div><div><b>Administrator</b><span>Single-admin workspace</span></div></div><button className="logout" onClick={signOut}><LogOut size={16}/>Sign out</button></div>
    </aside>
    <main className="main">
      <header className="topbar">
        <div><p className="eyebrow">COSMIC SHAASTRA / ADMIN</p><h1>Reports workspace</h1></div>
        <div className="top-status"><span className={navamshaConfigured ? "dot green" : "dot"}/>{navamshaConfigured ? "Navamsha key configured" : "Navamsha not configured"}<span className="divider-v"/><span className={storageConfigured ? "dot green" : "dot"}/>{storageConfigured ? "Private storage ready" : "Storage unavailable"}</div>
      </header>
      <section className="hero">
        <div><p className="eyebrow gold">ASTROLOGY · TAROT · 2027</p><h2>Your stars and cards.<br/><i>One year, thoughtfully explored.</i></h2><p className="hero-desc">Create a 27-page Astro Tarot 2027 report with verified birth-chart calculations and your exact 12-card Tarot spread.</p></div>
        <div className="hero-mandala"><div className="mandala-ring ring-a"/><div className="mandala-ring ring-b"/><div className="mandala-core">ॐ</div></div>
      </section>
      <section className="stat-row">
        <div className="stat-card"><div className="stat-icon"><FileText size={17}/></div><small>Total reports</small><strong>{stats.total}</strong><span>Saved in private storage</span></div>
        <div className="stat-card"><div className="stat-icon amber"><Clock3 size={17}/></div><small>Ready for review</small><strong>{stats.review}</strong><span>Awaiting your approval</span></div>
        <div className="stat-card"><div className="stat-icon green-bg"><CheckCircle2 size={17}/></div><small>Approved</small><strong>{stats.approved}</strong><span>Finalized reports</span></div>
      </section>
      {(toast || error) && <div className={error ? "notice error-notice" : "notice"}>{error || toast}<button onClick={()=>{setToast("");setError("");}}><X size={15}/></button></div>}
      <div className="content-grid">
        <section className="panel create-panel">
          <div className="panel-head"><div><p className="eyebrow">NEW REPORT</p><h3>Astro Tarot 2027</h3></div><span className="step-chip">27 PAGES</span></div>
          <form onSubmit={createReport} className="birth-form">
            <div className="field full-field"><label>Full name</label><input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Name on the report" required maxLength={100}/></div>
            <div className="field"><label>Date of birth</label><div className="input-icon"><CalendarDays size={15}/><input type="date" value={form.dob} onChange={e=>setForm({...form,dob:e.target.value})} required/></div></div>
            <div className="field"><label>Time of birth (local)</label><div className="input-icon"><Clock3 size={15}/><input type="time" value={form.time} onChange={e=>setForm({...form,time:e.target.value})} required/></div></div>
            <div className="field full-field"><label>Birthplace</label><div className="input-icon"><MapPin size={15}/><input value={form.place} onChange={e=>setForm({...form,place:e.target.value})} placeholder="City, state/region, country" required maxLength={120}/></div></div>
            <div className="field full-field"><label>Report language</label><select value={form.language} onChange={e=>setForm({...form,language:e.target.value})}><option>English</option><option>Hindi</option><option>Gujarati</option></select></div>
            <div className="field full-field"><label>12-card Tarot spread · Enter cards in exact reading order</label><p className="muted">The positions are fixed: annual overview, career, money, love, family, education, wellness, spirituality, major events, important periods, practical guidance and final advice.</p></div>
            {tarotCards.map((card,index)=><div className="field full-field" key={card.position}><label>{String(card.position).padStart(2,"0")}. {["Annual Overview","Career, Business & Success","Money & Finance","Love & Relationships","Family & Home","Education & Learning","Health & Wellness","Spiritual Growth","Major Events","Important Periods","Practical Guidance","Final Advice"][index]}</label><div className="birth-form"><input value={card.cardName} onChange={e=>setTarotCards(prev=>prev.map((item,i)=>i===index?{...item,cardName:e.target.value}:item))} placeholder="Exact Tarot card name" required maxLength={80}/><select value={card.orientation} onChange={e=>setTarotCards(prev=>prev.map((item,i)=>i===index?{...item,orientation:e.target.value as "upright"|"reversed"}:item))}><option value="upright">Upright</option><option value="reversed">Reversed</option></select></div></div>)}
            <div className="coordinate-hint">Coordinates and the birth-time UTC offset are resolved automatically from the birthplace. Location lookup: Open-Meteo / GeoNames.</div>
            <button className="primary full generate-btn" type="submit" disabled={creating}>{creating ? <><span className="spinner"/>Calculating chart & generating 12-card reading…</> : <><Sparkles size={16}/>Generate Astro Tarot 2027 report <ChevronRight size={16}/></>}</button>
            <p className="privacy-note"><ShieldCheck size={13}/> Birth details and reports are stored in private, access-controlled storage.</p>
          </form>
        </section>
        <section className="panel recent-panel">
          <div className="panel-head"><div><p className="eyebrow">YOUR LIBRARY</p><h3>Recent reports</h3></div><button className="icon-btn" onClick={()=>loadReports().catch(e=>setError(e.message))} title="Refresh reports"><RefreshCw size={16}/></button></div>
          {reports.length === 0 ? <div className="empty-state"><div><FileText size={25}/></div><h4>No reports yet</h4><p>Create your first birth report using the form.</p></div> :
            <div className="report-list">{reports.map(row=><button className={selected?.id===row.id ? "report-item selected" : "report-item"} key={row.id} onClick={()=>loadReport(row.id)}>
              <div className="file-icon"><FileText size={18}/></div><div className="report-item-body"><b>{row.name}</b><span>{row.reportType} · {row.place}</span><small>{prettyDate(row.createdAt)}</small></div><span className={"status-pill " + row.status.toLowerCase().replace(/ /g,"-")}>{row.status}</span><ChevronRight size={15} className="row-chevron"/>
            </button>)}</div>}
          {loadingReport && <div className="loading-inline">Opening report…</div>}
          {selected && <div className="detail-card">
            <div className="detail-top"><div><p className="eyebrow">SELECTED REPORT</p><h4>{selected.profile.name}</h4><small>{selected.id} · {selected.language}</small></div><button className="close-detail" onClick={()=>setSelected(null)}><X size={16}/></button></div>
            <div className="detail-meta"><span><CalendarDays size={13}/>{selected.profile.dob}</span><span><MapPin size={13}/>{selected.profile.resolvedPlace || selected.profile.place}</span></div>
            <div className="chart-highlights">
              <div><b>D1</b><span>Rashi chart</span></div><div><b>D9</b><span>Navamsha</span></div><div><b>V</b><span>Vimshottari</span></div>
            </div>
            <div className="detail-actions">{!selected.interpretation && <button className="secondary-btn" onClick={generateAiReport} disabled={generatingAi}><Sparkles size={15}/>{generatingAi ? "Generating with Gemini…" : "Generate AI interpretation"}</button>}<button className="secondary-btn" onClick={downloadPdf}><Download size={15}/>Download PDF</button>
              {selected.status !== "Approved" && <button className="approve-btn" onClick={approveReport}><CheckCircle2 size={15}/>Approve</button>}
            </div>
            <details className="raw-data"><summary>View calculated chart data</summary><h5>D1 · Rashi</h5><pre>{JSON.stringify(selected.chart.rasi,null,2)}</pre><h5>D9 · Navamsha</h5><pre>{JSON.stringify(selected.chart.navamsha,null,2)}</pre><h5>Vimshottari Dasha</h5><pre>{JSON.stringify(selected.chart.dasha,null,2)}</pre></details>
          </div>}
        </section>
      </div>
      <footer className="app-footer"><span>Khyati’s Taroverse · Private admin workspace</span><span><Languages size={13}/> English · Hindi · Gujarati preference</span></footer>
    </main>
  </div>;
}