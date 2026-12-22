import { useEffect, useState } from "react";
import { BookOpen, ChartNoAxesCombined, FileText, Languages, Plus, Settings, Sparkles, UserRound } from "lucide-react";

type Report = {
  id: string;
  client: string;
  reportType: string;
  language: string;
  status: "Draft" | "Ready for review" | "Approved";
  created: string;
};

const initialReports: Report[] = [
  { id: "CS-1003", client: "Demo Client", reportType: "Birth chart overview", language: "English", status: "Ready for review", created: "Today" },
  { id: "CS-1002", client: "Sample Profile", reportType: "Career insights", language: "Hindi", status: "Approved", created: "Yesterday" },
  { id: "CS-1001", client: "Test Profile", reportType: "Annual overview", language: "Gujarati", status: "Draft", created: "21 Dec 2026" }
];

export default function App() {
  const [reports, setReports] = useState(initialReports);
  const [apiStatus, setApiStatus] = useState("Checking");

  useEffect(() => {
    fetch("/api/health").then(r => r.json())
      .then((data: { status: string }) => setApiStatus(data.status === "ok" ? "Connected" : "Unavailable"))
      .catch(() => setApiStatus("Unavailable"));
  }, []);

  function createDemoReport() {
    setReports(items => [{
      id: `CS-${1004 + items.length - initialReports.length}`,
      client: "New demo profile",
      reportType: "Birth chart overview",
      language: "English",
      status: "Draft",
      created: "Just now"
    }, ...items]);
  }

  return <div className="shell">
    <aside className="sidebar">
      <div className="brand"><Sparkles size={21}/><span>Cosmic <b>Shaastra</b></span></div>
      <p className="nav-caption">WORKSPACE</p>
      <nav>
        <a className="active" href="#overview"><ChartNoAxesCombined size={18}/>Overview</a>
        <a href="#profiles"><UserRound size={18}/>Birth profiles</a>
        <a href="#reports"><FileText size={18}/>Reports</a>
        <a href="#method"><BookOpen size={18}/>Methodology</a>
        <a href="#settings"><Settings size={18}/>Settings</a>
      </nav>
      <div className="admin"><div className="admin-avatar">A</div><div><b>Administrator</b><small>Single-admin workspace</small></div></div>
    </aside>
    <main id="overview">
      <header className="topbar">
        <div><small>ADMIN CONSOLE</small><h1>Overview</h1></div>
        <div className="top-actions"><span className="api-state"><i className={apiStatus === "Connected" ? "online" : ""}/>API {apiStatus}</span><span className="avatar">A</span></div>
      </header>
      <section className="hero">
        <div className="hero-copy">
          <small>VEDIC ASTROLOGY · PARASHARI</small>
          <h2>Make every reading<br/>personal and meaningful.</h2>
          <p>Create, review and manage personalized astrology reports from one workspace.</p>
          <button onClick={createDemoReport}><Plus size={16}/>Create demo report</button>
        </div>
        <div className="cosmos" aria-hidden="true"><div className="orbit one"/><div className="orbit two"/><div className="planet">✦</div><span>✧</span></div>
      </section>
      <section className="stats">
        <div><small>Total reports</small><strong>{reports.length}</strong><span>In this demo workspace</span></div>
        <div><small>Ready for review</small><strong>{reports.filter(r => r.status === "Ready for review").length}</strong><span>Awaiting admin approval</span></div>
        <div><small>Approved</small><strong>{reports.filter(r => r.status === "Approved").length}</strong><span>Completed in this demo</span></div>
      </section>
      <section className="reports" id="reports">
        <div className="section-title"><div><small>YOUR WORKSPACE</small><h2>Recent reports</h2></div><button className="reset" onClick={() => setReports(initialReports)}>Reset demo data</button></div>
        <div className="table-wrap"><table><thead><tr><th>REPORT ID</th><th>CLIENT</th><th>REPORT TYPE</th><th>LANGUAGE</th><th>STATUS</th><th>CREATED</th></tr></thead>
          <tbody>{reports.map(r => <tr key={r.id}><td className="report-id">{r.id}</td><td>{r.client}</td><td>{r.reportType}</td><td><span className="lang"><Languages size={14}/>{r.language}</span></td><td><span className={`status ${r.status.toLowerCase().replaceAll(" ", "-")}`}>{r.status}</span></td><td>{r.created}</td></tr>)}</tbody>
        </table></div>
      </section>
      <section className="method" id="method"><div className="method-icon"><BookOpen size={20}/></div><div><small>CALCULATION SETTINGS</small><h3>Parashari · Lahiri / Chitrapaksha</h3><p>Real chart calculations will be connected through a verified provider adapter. Demo data is not a real kundli.</p></div><span className="tag">MVP CONFIG</span></section>
      <footer><span>Cosmic Shaastra · Local MVP</span><span>PDF export integration planned</span></footer>
    </main>
  </div>;
}
