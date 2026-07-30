import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Layout from "../components/Layout";
import { useAuth } from "../context/AuthContext";
import { datasetAPI, documentAPI, reportAPI } from "../api/client";

export default function Dashboard() {
  const { user } = useAuth();
  const [datasets, setDatasets] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([datasetAPI.list(), documentAPI.list(), reportAPI.list()])
      .then(([d, doc, r]) => {
        setDatasets(d.data);
        setDocuments(doc.data);
        setReports(r.data);
      })
      .finally(() => setLoading(false));
  }, []);

  const stats = [
    { label: "Datasets", value: datasets.length, icon: "📊", to: "/datasets" },
    { label: "Documents", value: documents.length, icon: "📄", to: "/documents" },
    { label: "Reports Generated", value: reports.length, icon: "🧾", to: "/reports" },
  ];

  return (
    <Layout>
      <h1 className="text-2xl font-bold text-slate-900">Welcome back, {user?.full_name?.split(" ")[0]} 👋</h1>
      <p className="text-slate-500 mt-1">Here's an overview of your workspace.</p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
        {stats.map((s) => (
          <Link to={s.to} key={s.label} className="card hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">{s.label}</p>
                <p className="text-3xl font-bold text-brand-900 mt-1">{loading ? "…" : s.value}</p>
              </div>
              <span className="text-3xl">{s.icon}</span>
            </div>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
        <div className="card">
          <h2 className="font-semibold text-slate-800 mb-3">Quick actions</h2>
          <div className="flex flex-col gap-2">
            <Link to="/datasets" className="btn-secondary text-left">📊 Upload a dataset (CSV/Excel)</Link>
            <Link to="/documents" className="btn-secondary text-left">📄 Upload a PDF document</Link>
            <Link to="/chat" className="btn-secondary text-left">💬 Ask the AI analyst a question</Link>
            <Link to="/reports" className="btn-secondary text-left">🧾 Generate a report</Link>
          </div>
        </div>

        <div className="card">
          <h2 className="font-semibold text-slate-800 mb-3">Recent datasets</h2>
          {datasets.length === 0 && !loading && (
            <p className="text-sm text-slate-400">No datasets uploaded yet.</p>
          )}
          <ul className="divide-y divide-slate-100">
            {datasets.slice(0, 5).map((d) => (
              <li key={d.id} className="py-2 flex items-center justify-between text-sm">
                <span className="truncate">{d.filename}</span>
                <span className="text-slate-400">{d.rows} rows</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Layout>
  );
}
