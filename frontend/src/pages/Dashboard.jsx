import { useEffect, useState } from "react";
import { ArrowRight, Bot, FileBarChart, FileText, MessageCircle, Plus, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import Layout from "../components/Layout";
import { useAuth } from "../context/AuthContext";
import { datasetAPI, documentAPI, reportAPI } from "../api/client";

const quickActions = [
  { label: "Upload Dataset", sub: "CSV, Excel files", to: "/datasets", icon: FileBarChart, tone: "text-violet-600 bg-violet-100" },
  { label: "Upload Document", sub: "PDF, DOCX, TXT", to: "/documents", icon: FileText, tone: "text-pink-600 bg-pink-100" },
  { label: "Start AI Chat", sub: "Ask the AI analyst", to: "/chat", icon: MessageCircle, tone: "text-indigo-600 bg-indigo-100" },
  { label: "Generate Report", sub: "Create insights report", to: "/reports", icon: FileText, tone: "text-orange-600 bg-orange-100" },
];

export default function Dashboard() {
  const { user } = useAuth();
  const [datasets, setDatasets] = useState([]); const [documents, setDocuments] = useState([]); const [reports, setReports] = useState([]); const [loading, setLoading] = useState(true);
  useEffect(() => { Promise.all([datasetAPI.list(), documentAPI.list(), reportAPI.list()]).then(([d, doc, r]) => { setDatasets(d.data); setDocuments(doc.data); setReports(r.data); }).finally(() => setLoading(false)); }, []);
  const stats = [
    { label: "Datasets", value: datasets.length, note: "Uploaded files", icon: FileBarChart, color: "from-[#3564ef] to-[#8059ff]" },
    { label: "Documents", value: documents.length, note: "Indexed sources", icon: FileText, color: "from-[#d80ca4] to-[#fb5f61]" },
    { label: "AI Chats", value: "AI", note: "Multi-agent analyst", icon: Bot, color: "from-[#0b9ed5] to-[#28c5c5]" },
    { label: "Reports", value: reports.length, note: "Generated reports", icon: FileText, color: "from-[#f47424] to-[#ffbd27]" },
  ];
  return <Layout><section className="mb-6"><h1 className="text-2xl font-bold tracking-tight text-[#111936]">Welcome back, {user?.full_name?.split(" ")[0] || "there"} <span className="text-base">&#128075;</span></h1><p className="mt-1 text-sm text-slate-500">Here’s what’s happening with your data today.</p></section>
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">{stats.map(({ label, value, note, icon: Icon, color }) => <div key={label} className={`metric-card bg-gradient-to-br ${color}`}><div className="flex items-start justify-between"><div><p className="text-xs font-medium text-white/80">{label}</p><p className="mt-1 text-3xl font-bold">{loading ? "-" : value}</p><p className="mt-2 text-[11px] text-white/80">{note}</p></div><span className="metric-icon grid h-12 w-12 place-items-center rounded-full shadow-sm"><Icon size={21} /></span></div></div>)}</div>
    <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[1fr_1.25fr_1fr]">
      <section className="panel p-4"><h2 className="text-sm font-bold text-[#172040]">Quick Actions</h2><div className="mt-3 space-y-2">{quickActions.map(({ label, sub, to, icon: Icon, tone }) => <Link key={label} to={to} className="flex items-center gap-3 rounded-lg border border-slate-100 px-3 py-2.5 transition hover:border-violet-200 hover:bg-violet-50/40"><span className={`grid h-8 w-8 place-items-center rounded-lg ${tone}`}><Icon size={16} /></span><span className="min-w-0 flex-1"><span className="block text-xs font-semibold text-slate-700">{label}</span><span className="block text-[10px] text-slate-400">{sub}</span></span><ArrowRight size={15} className="text-slate-400" /></Link>)}</div></section>
      <section className="panel p-4"><div className="flex items-center justify-between"><h2 className="text-sm font-bold text-[#172040]">Recent Datasets</h2><Link to="/datasets" className="text-xs font-semibold text-violet-600">View all</Link></div>{datasets.length ? <div className="mt-3 divide-y divide-slate-100">{datasets.slice(0, 5).map((d) => <Link to="/datasets" key={d.id} className="flex items-center gap-3 py-3"><span className="grid h-8 w-8 place-items-center rounded-md bg-emerald-100 text-emerald-600"><FileBarChart size={15} /></span><span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold text-slate-700">{d.filename}</span><span className="text-[10px] text-slate-400">{new Date(d.uploaded_at).toLocaleDateString()}</span></span><span className="text-[10px] text-slate-400">{d.rows.toLocaleString()} rows</span></Link>)}</div> : <Empty text="Upload a dataset to start analyzing." />}</section>
      <section className="panel overflow-hidden p-4"><div className="flex items-center justify-between"><h2 className="text-sm font-bold text-[#172040]">AI Insights Summary</h2><Sparkles size={19} className="text-violet-600" /></div><div className="relative mt-4 h-28 overflow-hidden rounded-lg bg-gradient-to-b from-violet-50 to-white"><svg viewBox="0 0 320 120" className="h-full w-full" aria-label="Insight trend"><path d="M0 94 C30 80, 42 45, 65 62 S102 103, 126 66 S165 42, 190 68 S230 34, 253 55 S281 16, 320 32 V120 H0Z" fill="#7254f6" opacity=".12"/><path d="M0 94 C30 80, 42 45, 65 62 S102 103, 126 66 S165 42, 190 68 S230 34, 253 55 S281 16, 320 32" fill="none" stroke="#6d43ff" strokeWidth="3"/></svg></div><p className="mt-3 text-[10px] text-slate-400">Insights generated from your uploaded data</p><p className="mt-1 text-3xl font-bold text-[#111936]">{reports.length + datasets.length}</p><p className="text-[10px] font-medium text-emerald-600">Workspace activity</p></section>
    </div></Layout>;
}
function Empty({ text }) { return <p className="mt-8 text-center text-xs text-slate-400">{text}</p>; }
